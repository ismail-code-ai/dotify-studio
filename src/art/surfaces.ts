export const forms = [
  'Particle Sphere',
  'Particle Torus',
  'Twisted Cube',
  'Particle Pyramid',
  'Möbius Ribbon',
  'Shattered Sphere',
  'Wireframe Orb',
  'Infinite Knot',
  'Liquid Wave',
  'Particle Flower',
  'Flowing Ribbon',
  'Organic Blob',
  'Dither Landscape',
  'Breathing Surface',
  'Particle Cloud',
  'Fluid Tunnel',
  'Particle Vortex',
  'Gravity Field',
  'Orbital System',
  'Magnetic Field',
  'Particle Explosion',
  'Morphing Geometry',
  'Digital Rain',
  'Particle Reconstruction',
]
export const backgrounds = [
  'Living Dither',
  'Halftone Waves',
  'Liquid Light',
  'Interactive Grid',
  'Chromatic Flow',
  'Glass Refraction',
  'Particle Noise',
  'Magnetic Distortion',
  'Orbital Glow',
  'Digital Fabric',
  'Reactive Spotlight',
  'Procedural Gradient Field',
]
const { sin: s, cos: c, sqrt, abs, pow, PI } = Math
const tau = PI * 2
export function surface(id: number, u: number, v: number, t: number, h: number) {
  const a = u * tau,
    b = v * tau,
    x = u * 2 - 1,
    y = v * 2 - 1,
    r = sqrt(1 - y * y),
    w = s(t),
    g = c(t)
  const shell = (k: number) => [r * c(a) * k, y * k, r * s(a) * k]
  switch (id) {
    case 0:
      return shell(0.92 + 0.025 * s(a * 9 + y * 5 + t))
    case 1: {
      const d = 0.7 + 0.32 * c(b)
      return [d * c(a), d * s(a), 0.32 * s(b)]
    }
    case 2: {
      const k = y * (0.7 + 0.5 * w),
        d = 0.64 / Math.max(abs(c(a)), abs(s(a)))
      return [d * c(a + k), y * 0.8, d * s(a + k)]
    }
    case 3: {
      const d = (v * 0.84) / Math.max(abs(c(a)), abs(s(a)))
      return [d * c(a), v * 1.6 - 0.9, d * s(a)]
    }
    case 4: {
      const d = 0.72 + 0.41 * y * c(a / 2 + t * 0.25)
      return [d * c(a), d * s(a), y * 0.52 * s(a / 2 + t * 0.25)]
    }
    case 5:
      return shell(0.66 + (0.25 + 0.16 * w) * abs(s(Math.floor(a * 3) * 4 + Math.floor(y * 6))))
    case 6: {
      const lat = (Math.round(v * 15) * PI) / 15
      return [s(lat) * c(a), c(lat), s(lat) * s(a)]
    }
    case 7: {
      const radius = 0.29 + 0.04 * c(3 * a + t),
        d = 0.63 + 0.29 * c(3 * a + t * 0.26) + radius * c(b + a * 5)
      return [d * c(2 * a), d * s(2 * a), 0.38 * s(3 * a + t * 0.26) + radius * s(b + a * 5)]
    }
    case 8:
      return [x, 0.25 * s(6 * x + 3 * y + t) + 0.1 * c(7 * y + t), y]
    case 9: {
      const d = v * (0.72 + 0.29 * s(7 * a + t))
      return [d * c(a), d * s(a), 0.36 * c(3 * v) + 0.18 * s(7 * a) * v]
    }
    case 10:
      return [x, 0.48 * s(4 * x + t) + 0.26 * y * c(6 * x + t), 0.36 * y * s(6 * x + t)]
    case 11:
      return shell(0.78 + 0.16 * s(a * 3 + y * 5 + t) + 0.06 * c(11 * y - t))
    case 12:
      return [x, 0.54 * Math.exp(-3 * (x * x + y * y)) * c(8 * x + t) + 0.12 * s(8 * y - t), y]
    case 13:
      return [x, y, 0.38 * s(7 * Math.hypot(x, y) - t)]
    case 14:
      return [x * 0.9 + 0.18 * c(b + t), y * 0.42 + 0.22 * s(a + t), h - 0.5]
    case 15:
      return [(0.57 + 0.12 * s(8 * y + t)) * c(a), (0.57 + 0.12 * s(8 * y + t)) * s(a), 2 * y]
    case 16:
      return [v * c(a + 9 * v + t), v * s(a + 9 * v + t), 0.8 - 1.6 * v]
    case 17:
      return [x, 0.32 * s(4 * x + t) - 0.51 / (1 + 12 * (x * x + y * y)), y]
    case 18: {
      const band = Math.floor(5 * v)
      return band === 0
        ? shell(0.29)
        : [0.26 * band * c(a), 0.26 * band * s(a) * c(b), 0.26 * band * s(a) * s(b)]
    }
    case 19:
      return [(0.47 + 0.41 * c(a)) * c(b), s(a) * 0.87, (0.47 + 0.41 * c(a)) * s(b)]
    case 20:
      return shell(0.1 + h * (0.7 + 0.65 * w))
    case 21: {
      const p = shell(0.95),
        k = 0.72 / Math.max(...p.map(abs))
      return p.map((z) => z * (1 + (k - 1) * (0.5 + 0.5 * g)))
    }
    case 22:
      return [
        Math.round(x * 22) / 22,
        ((v * 2 + ((t * (0.4 + abs(s(Math.floor(x * 22))))) % 2)) % 2) - 1,
        s(Math.floor(22 * x)) * 0.5,
      ]
    default: {
      const k = pow(h, 3) * (0.55 + 0.55 * w)
      return [x * 0.84 + k * s(8 * a), 0.28 * c(a * 2 + t) + y * 0.3 + k * c(b * 4), k]
    }
  }
}
export function field(id: number, x: number, y: number, t: number, mx: number, my: number) {
  const d = Math.hypot(x - mx, y - my),
    l = Math.hypot(x, y)
  switch (id) {
    case 0:
      return s(4 * x + 3 * y + t + 2 * c(3 * y + t)) * 0.5 + 0.5
    case 1:
      return 0.5 + 0.5 * s(12 * y + 2 * c(6 * x + t))
    case 2:
      return pow(0.5 + 0.5 * c(6 * x + 4 * s(y * 3 + t)), 4)
    case 3:
      return Math.max(0, 1 - d) * (0.6 + 0.4 * c(32 * d - t))
    case 4:
      return 0.5 + 0.5 * s(8 * x + t) * s(9 * y - t)
    case 5:
      return abs(s(4 / (l + 0.1) + t))
    case 6:
      return abs(s(512 * x + 498 * y + t) * c(51 * y))
    case 7:
      return 0.5 + 0.5 * s(x * 12 + d * 8 + t)
    case 8:
      return Math.exp(-64 * (l - 0.68 - 0.1 * s(t)) ** 2)
    case 9:
      return abs(s(12 * x + y + t) * c(13 * y + x - t))
    case 10:
      return Math.exp(-3 * d * d)
    default:
      return 0.5 + 0.5 * s(2 * x + t) * c(2 * y - t)
  }
}
