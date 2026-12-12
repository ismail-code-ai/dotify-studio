import { useState } from 'react'
import { CaseSensitive, Shapes as ShapeIcon } from 'lucide-react'
import { hasArabic, studioFonts, type StudioFont } from '../engines/studioFonts'
import {
  lineLimit,
  polygonSides,
  shapes,
  spiralShapes,
  strokeShapes,
  textLimit,
  waveShapes,
  validateText,
  type GeneratedSource,
  type Shape,
  type ShapeSource,
  type TextSource,
} from '../engines/studioSources'
import { creativePresets } from '../presets/creative'
import type { Settings } from '../engines/image'
import './creative.css'

type Preset = (typeof creativePresets)[number]

export function CreativeStyles({
  kind,
  selected,
  onPick,
}: {
  kind: GeneratedSource['kind']
  selected: string
  onPick: (preset: Preset) => void
}) {
  return (
    <div className="image-styles creative-styles">
      <p className="panel-label">{kind === 'text' ? 'Typography presets' : 'Shape presets'}</p>
      <div className="preset-tiles">
        {creativePresets
          .filter((preset) => preset.source.kind === kind)
          .map((preset) => (
            <button key={preset.id} aria-pressed={selected === preset.id} onClick={() => onPick(preset)}>
              <img alt="" loading="lazy" src={`/studies/creative/${preset.id}.webp`} />
              <span>{preset.name}</span>
            </button>
          ))}
      </div>
    </div>
  )
}

function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState<string>()
  return (
    <label className="creative-number">
      {label}
      <input
        type="number"
        inputMode={step < 1 ? 'decimal' : 'numeric'}
        value={draft ?? value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          setDraft(e.target.value)
          const next = e.target.valueAsNumber
          if (Number.isFinite(next) && next >= min && next <= max) onChange(next)
        }}
        onBlur={() => setDraft(undefined)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: readonly (string | { value: string; name: string })[]
  onChange: (value: string) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((item) =>
          typeof item === 'string' ? (
            <option key={item}>{item}</option>
          ) : (
            <option key={item.value} value={item.value}>
              {item.name}
            </option>
          ),
        )}
      </select>
    </label>
  )
}

export function CreativeControls({
  source,
  onChange,
}: {
  source: GeneratedSource
  onChange: (next: GeneratedSource, key?: string) => void
}) {
  return source.kind === 'text' ? (
    <TextControls source={source} onChange={onChange} />
  ) : (
    <ShapeControls source={source} onChange={onChange} />
  )
}

type Controls<T> = { source: T; onChange: (source: GeneratedSource, key?: string) => void }
const paint = [
  { value: 'fill', name: 'Fill' },
  { value: 'outline', name: 'Outline' },
]

function TextControls({ source, onChange }: Controls<TextSource>) {
  const font = studioFonts.find((option) => option.name === source.font)!
  const update = (patch: Partial<TextSource>, group?: string) => onChange({ ...source, ...patch }, group)
  let error = ''
  try {
    validateText(source.text)
  } catch (err) {
    error = (err as Error).message
  }
  function field(
    key: 'size' | 'spacing' | 'lineHeight' | 'stroke' | 'x' | 'y' | 'padding' | 'rotation',
    label: string,
    min: number,
    max: number,
    step = 1,
  ) {
    return (
      <NumberField
        label={label}
        value={source[key]}
        min={min}
        max={max}
        step={step}
        onChange={(value) => update({ [key]: Math.min(max, Math.max(min, value)) }, key)}
      />
    )
  }
  return (
    <details open className="inspector-group creative-controls">
      <summary>
        <CaseSensitive size={16} aria-hidden="true" /> Text composition
      </summary>
      <label>
        Custom text
        <textarea
          rows={3}
          value={source.text}
          dir={source.direction}
          maxLength={textLimit * 2}
          aria-describedby="studio-text-hint"
          aria-invalid={!!error}
          onChange={(e) => update({ text: e.target.value }, 'text')}
        />
      </label>
      <p id="studio-text-hint" className="field-note">
        {error ||
          (!source.text.trim()
            ? 'Type a word or line to render particles.'
            : `${Array.from(source.text).length} / ${textLimit} characters · up to ${lineLimit} lines`)}
      </p>
      <Select
        label="Font family"
        value={source.font}
        options={studioFonts.map((item) => item.name)}
        onChange={(value) => {
          const next = studioFonts.find((item) => item.name === value)!
          update({
            font: next.name as StudioFont,
            weight: next.weights.reduce<number>(
              (best, current) =>
                Math.abs(current - source.weight) < Math.abs(best - source.weight) ? current : best,
              next.weights[0],
            ),
          })
        }}
      />
      <div className="creative-fields">
        <Select
          label="Font weight"
          value={String(source.weight)}
          options={font.weights.map(String)}
          onChange={(value) => update({ weight: +value })}
        />
        {field('size', 'Font size', 12, 340)}
        <Select
          label="Text direction"
          value={source.direction}
          options={[
            { value: 'auto', name: 'Automatic' },
            { value: 'ltr', name: 'Left to right' },
            { value: 'rtl', name: 'Right to left' },
          ]}
          onChange={(value) => update({ direction: value as TextSource['direction'] })}
        />
        <Select
          label="Text alignment"
          value={source.align}
          options={[
            { value: 'start', name: 'Start' },
            { value: 'center', name: 'Center' },
            { value: 'end', name: 'End' },
          ]}
          onChange={(value) => update({ align: value as TextSource['align'] })}
        />
        {field('lineHeight', 'Line height', 0.7, 2.5, 0.05)}
        {field('spacing', 'Letter spacing', -5, 40)}
      </div>
      {hasArabic(source.text) && (
        <p className="field-note">Arabic lines keep native letter spacing for connected letters.</p>
      )}
      <details className="creative-more">
        <summary>Placement and stroke</summary>
        <div className="creative-fields">
          {field('rotation', 'Text rotation', -180, 180)}
          {field('padding', 'Canvas padding', 0, 220)}
          {field('x', 'Horizontal position', -420, 420)}
          {field('y', 'Vertical position', -280, 280)}
          <Select
            label="Text treatment"
            value={source.paint}
            options={paint}
            onChange={(value) => update({ paint: value as TextSource['paint'] })}
          />
          {source.paint === 'outline' && field('stroke', 'Outline thickness', 1, 72)}
        </div>
      </details>
    </details>
  )
}

function ShapeControls({ source, onChange }: Controls<ShapeSource>) {
  const update = (patch: Partial<ShapeSource>, group?: string) => onChange({ ...source, ...patch }, group)
  function field(
    key:
      | 'width'
      | 'height'
      | 'radius'
      | 'sides'
      | 'points'
      | 'inner'
      | 'stroke'
      | 'amplitude'
      | 'frequency'
      | 'turns'
      | 'scale'
      | 'x'
      | 'y'
      | 'rotation',
    label: string,
    min: number,
    max: number,
  ) {
    return (
      <NumberField
        label={label}
        value={source[key]}
        min={min}
        max={max}
        onChange={(input) => {
          const n = Math.min(max, Math.max(min, Math.round(input)))
          const patch: Partial<ShapeSource> = { [key]: n }
          if (source.locked && (key === 'width' || key === 'height')) {
            const other = key === 'width' ? 'height' : 'width'
            patch[other] = Math.min(900, Math.max(10, Math.round((source[other] * n) / source[key])))
          }
          update(patch, key)
        }}
      />
    )
  }
  const { shape } = source
  const stroked = strokeShapes.includes(shape)
  return (
    <details open className="inspector-group creative-controls">
      <summary>
        <ShapeIcon size={16} aria-hidden="true" /> Shape geometry
      </summary>
      <label>
        Shape source
        <select
          value={shape}
          onChange={(e) => {
            const next = e.target.value as Shape
            update({
              shape: next,
              sides: polygonSides[next] ?? source.sides,
              ...(next === 'Square' ? { height: source.width, locked: true } : {}),
            })
          }}
        >
          {Object.entries(shapes).map(([group, items]) => (
            <optgroup key={group} label={group}>
              {items.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <div className="creative-fields">
        {field('width', 'Shape width', 10, 900)}
        {field('height', 'Shape height', 10, 900)}
      </div>
      <label className="color-row">
        Lock aspect ratio{' '}
        <input
          type="checkbox"
          checked={source.locked}
          onChange={(e) => update({ locked: e.target.checked })}
        />
      </label>
      <div className="creative-fields">
        {field('scale', 'Shape scale (%)', 10, 170)}
        {field('rotation', 'Shape rotation', -180, 180)}
        {(shape === 'Square' || shape === 'Rectangle') && field('radius', 'Corner radius', 0, 300)}
        {!!polygonSides[shape] && field('sides', 'Number of sides', 3, 24)}
        {shape === 'Star' && field('points', 'Star points', 3, 20)}
        {shape === 'Flower' && field('points', 'Petals', 3, 20)}
        {(shape === 'Star' || shape === 'Ring') && field('inner', 'Inner radius (%)', 8, 94)}
        {waveShapes.includes(shape) && field('frequency', 'Wave frequency', 1, 14)}
        {waveShapes.includes(shape) && field('amplitude', 'Wave amplitude (%)', 2, 100)}
        {spiralShapes.includes(shape) && field('turns', 'Spiral turns', 1, 14)}
        {!stroked && (
          <Select
            label="Shape treatment"
            value={source.paint}
            options={paint}
            onChange={(value) => update({ paint: value as ShapeSource['paint'] })}
          />
        )}
        {(stroked || source.paint === 'outline') && field('stroke', 'Stroke thickness', 1, 80)}
      </div>
      <details className="creative-more">
        <summary>Position</summary>
        <div className="creative-fields">
          {field('x', 'Horizontal position', -430, 430)}
          {field('y', 'Vertical position', -320, 320)}
        </div>
      </details>
    </details>
  )
}

export function LogoControls({
  settings,
  onChange,
}: {
  settings: Settings
  onChange: (patch: Partial<Settings>, key?: string) => void
}) {
  return (
    <details open className="inspector-group creative-controls">
      <summary>Logo treatment</summary>
      <Select
        label="Logo conversion"
        value={settings.logo ?? 'Silhouette'}
        options={['Silhouette', 'Outline', 'Filled', 'Original color']}
        onChange={(value) => onChange({ logo: value as Settings['logo'] })}
      />
      <label className="prep-range">
        Edge preservation <output>{settings.edgePreservation ?? 65}%</output>
        <input
          type="range"
          min={0}
          max={100}
          aria-label="Edge preservation"
          value={settings.edgePreservation ?? 65}
          onChange={(e) => onChange({ edgePreservation: e.target.valueAsNumber }, 'logo-edges')}
        />
      </label>
      <p className="field-note">Transparent margins are fitted and centered on import.</p>
    </details>
  )
}
