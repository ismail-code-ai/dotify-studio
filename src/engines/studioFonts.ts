export const studioFonts = [
  { name: 'Space Grotesk', weights: [300, 400, 500, 600, 700] },
  { name: 'Inter', weights: [300, 400, 500, 600, 700, 800, 900] },
  { name: 'IBM Plex Mono', weights: [400] },
  { name: 'Bebas Neue', slug: 'bebas-neue', weights: [400], fixed: true },
  { name: 'Playfair Display', slug: 'playfair-display', weights: [400, 500, 600, 700, 800, 900] },
  { name: 'Orbitron', slug: 'orbitron', weights: [400, 500, 600, 700, 800, 900] },
  { name: 'Cairo', slug: 'cairo', weights: [300, 400, 500, 600, 700, 800, 900], arabic: true },
  { name: 'Tajawal', slug: 'tajawal', weights: [400, 700], fixed: true, arabic: true },
  {
    name: 'IBM Plex Sans Arabic',
    slug: 'ibm-plex-sans-arabic',
    weights: [400, 700],
    fixed: true,
    arabic: true,
  },
  {
    name: 'Noto Sans Arabic',
    slug: 'noto-sans-arabic',
    weights: [300, 400, 500, 600, 700, 800, 900],
    arabic: true,
  },
] as const

export type StudioFont = (typeof studioFonts)[number]['name']
export const hasArabic = (text: string) => /\p{Script=Arabic}/u.test(text)
const arabicRange = 'U+0600-06FF,U+0750-077F,U+0870-089F,U+08A0-08FF,U+200C-200F,U+FB50-FDFF,U+FE70-FEFF'
const latinRange = 'U+0000-024F,U+0300-036F,U+2000-206F,U+20A0-20CF,U+2100-214F,U+2190-21FF'
const faces = new Map<string, Promise<FontFace>>()

export async function loadStudioFont(name: StudioFont, weight: number, text: string) {
  const font = studioFonts.find((item) => item.name === name)!
  const arabic = hasArabic(text)
  async function load(family: StudioFont, subset: 'arabic' | 'latin', selectedWeight: number) {
    const record = studioFonts.find((item) => item.name === family)!
    if (!('slug' in record)) {
      await document.fonts.load(`${selectedWeight} 48px "${family}"`, 'DOTIFY É')
      return
    }
    const fixed = 'fixed' in record
    const suffix = fixed ? selectedWeight : 'wght'
    const path = `/fonts/studio/${record.slug}-${subset}-${suffix}-normal.woff2`
    if (!faces.has(path)) {
      const descriptor = {
        weight: fixed ? String(selectedWeight) : `${record.weights[0]} ${record.weights.at(-1)}`,
        unicodeRange: subset === 'latin' ? latinRange : arabicRange,
      }
      const face = new FontFace(family, `url(${path}) format("woff2")`, descriptor)
      faces.set(
        path,
        face
          .load()
          .then((loaded) => {
            document.fonts.add(loaded)
            return loaded
          })
          .catch((error: unknown) => {
            faces.delete(path)
            throw error
          }),
      )
    }
    await faces.get(path)
  }
  const jobs = [load(name, 'latin', weight)]
  if (arabic) jobs.push(load('arabic' in font ? name : 'Noto Sans Arabic', 'arabic', weight))
  await Promise.all(jobs)
}
