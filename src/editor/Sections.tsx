const planar = {
  Style: 'Particle appearance',
  Color: 'Color',
  Geometry: 'Particle appearance',
  Adjust: 'Tone',
  Background: 'Color',
}
const spatial = {
  Model: 'Geometry',
  Particles: 'Particles',
  Material: 'Appearance',
  Lighting: 'Lighting',
  Camera: 'Camera',
  Background: 'Colors',
}
export function Sections({ space = false }: { space?: boolean }) {
  return (
    <nav className="jump7" aria-label="Inspector sections">
      {Object.entries(space ? spatial : planar).map(([label, key]) => (
        <button
          key={label}
          onClick={(e) => {
            const group = e.currentTarget
              .closest('aside')
              ?.querySelector<HTMLDetailsElement>('details[data-section="' + key + '"]')
            if (!group) return
            group.open = true
            const target =
              label === 'Background' ? group.querySelectorAll<HTMLInputElement>('input[type=color]') : null
            const item =
              target?.item(target.length - 1) ??
              (label === 'Geometry'
                ? group.querySelector<HTMLElement>('input[type=number]')
                : group.querySelector('summary'))
            item?.focus({ preventScroll: true })
            item?.scrollIntoView({ block: 'center' })
          }}
        >
          {label}
        </button>
      ))}
    </nav>
  )
}
