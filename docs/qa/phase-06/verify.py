"""Run with Python 3, Pillow and ffprobe in the QA checkout."""
import csv
from io import BytesIO
import json
from pathlib import Path
import struct
from subprocess import check_output
from xml.etree import ElementTree
from zipfile import ZipFile

from PIL import Image

base = Path(__file__).resolve().parent
for ext in ["png", "jpeg", "webp", "gif"]:
    with Image.open(base / ("sample." + ext)) as image:
        assert image.size == (512, 512)
        assert image.format == ext.upper()
        if ext == "png":
            assert image.getchannel("A").getextrema()[0] == 0
        if ext == "gif":
            assert image.n_frames == 12
            frames = set()
            duration = 0
            for i in range(image.n_frames):
                image.seek(i)
                frames.add(image.convert("RGB").tobytes())
                duration += image.info["duration"]
            assert duration == 1000 and len(frames) == 12
        print(ext, image.size, image.getbbox())
svg = ElementTree.parse(base / "sample.svg")
assert len(svg.findall("{http://www.w3.org/2000/svg}path")) == 4000
assert all(e.tag.split("}")[-1] in ("svg", "path") for e in svg.iter())
for ext, codec in [("webm", "vp8"), ("mp4", "h264")]:
    data = json.loads(check_output([
        "ffprobe", "-v", "error", "-of", "json", "-count_frames", "-show_entries",
        "stream=codec_name,width,height,nb_read_frames:format=duration", base / ("sample." + ext)
    ]))
    assert data["streams"] == [dict(codec_name=codec, width=512, height=512, nb_read_frames="24")]
    assert float(data["format"]["duration"]) == 1
    print(data)
with ZipFile(base / "sequence.zip") as archive:
    assert archive.testzip() is None
    manifest = json.loads(archive.read("manifest.json"))
    assert manifest["frames"] == 24 and manifest["duration"] == 1
    for i in range(1, 25):
        with Image.open(BytesIO(archive.read(f"frame-{i:06d}.png"))) as img:
            assert img.size == (512, 512)
            img.load()
with (base / "sample.csv").open() as stream:
    table = list(csv.DictReader(stream))
objects = json.loads((base / "sample.json").read_text())
xyz = (base / "sample.xyz").read_text().splitlines()
ply = (base / "sample.ply").read_text().split("end_header\n")[1].splitlines()
glb = (base / "sample.glb").read_bytes()
magic, version, length, json_size = struct.unpack_from("<4sIII", glb)
assert (magic, version, length) == (b"glTF", 2, len(glb))
header = json.loads(glb[20:20+json_size])
assert header["meshes"][0]["primitives"][0]["mode"] == 0
assert len(objects) == len(table) == len(xyz) == len(ply) == header["accessors"][0]["count"] == 4000
for i, item in enumerate(objects):
    assert int(table[i]["id"]) == item["id"] == i
    assert list(map(float, xyz[i].split()[:3])) == item["xyz"] == list(map(float, ply[i].split()[:3]))
    raw = struct.unpack_from("<3f", glb, 28 + json_size + i * 12)
    assert max(abs(x-y) for x, y in zip(raw, item["xyz"])) < .000051
for path in base.glob("*.zip"):
    with ZipFile(path) as archive:
        assert archive.testzip() is None
        assert all(not name.startswith("/") and ".." not in name for name in archive.namelist())
        if path.stem != "sequence":
            assert {"README.md", "LICENSES.txt", "src/particles.js", "package.json"} <= set(archive.namelist())
print("Verified samples")
