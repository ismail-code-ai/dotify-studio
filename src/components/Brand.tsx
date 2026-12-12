export function Brand() {
  return (
    <a className="brand" href="/" aria-label="DOTIFY STUDIO home">
      <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
        {Array.from({ length: 25 }, (_, i) => {
          const x = i % 5,
            y = Math.floor(i / 5)
          return x === 4 && (y === 0 || y === 4) ? null : (
            <circle
              key={i}
              cx={4 + x * 6}
              cy={4 + y * 6}
              r={Math.max(0.65, 2.95 - 0.63 * Math.abs(x - 1) - 0.23 * Math.abs(y - 2))}
              fill="currentColor"
            />
          )
        })}
      </svg>
      <b>DOTIFY</b>
      <span>Studio</span>
    </a>
  )
}
