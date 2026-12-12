const alphabet: Record<string, string[]> = {
  D: ['1110', '1001', '1001', '1001', '1110'],
  O: ['0110', '1001', '1001', '1001', '0110'],
  T: ['11111', '00100', '00100', '00100', '00100'],
  I: ['1', '1', '1', '1', '1'],
  F: ['1111', '1000', '1110', '1000', '1000'],
  Y: ['10001', '01010', '00100', '00100', '00100'],
}

let column = 0
const dots = [...'DOTIFY'].flatMap(letter => {
  const rows = alphabet[letter]!
  const start = column
  column += rows[0]!.length + 1
  return rows.flatMap((row, y) => [...row].flatMap((dot, x) => dot === '1' ? [{ x: start + x, y }] : []))
})

export function Brand() {
  return (
    <a className="brand" href="/" aria-label="DOTIFY STUDIO home">
      <svg width="82" height="17" viewBox="0 0 82 17" aria-hidden="true">
        {dots.map(({ x, y }) => (
          <circle key={x + ':' + y} cx={2 + x * 2.9} cy={2 + y * 3.2} r="1.15"
            fill={x === 2 && y === 0 ? 'var(--accent)' : 'currentColor'} />
        ))}
      </svg>
      <span>STUDIO</span>
    </a>
  )
}
