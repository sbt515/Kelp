import { useEffect, useRef, useState } from 'react'
import { Dialog } from './ui'
import { bedFeet, cellInShape, cellKey, findYardSpot, occupiedCells, visualCell, visualGrid } from '../lib/garden'
import { bedSizeText, lengthText, uid } from '../lib/format'
import { useKelp } from '../state/store'
import type { Garden, GardenShape, Surface } from '../types'

export function YardScreen() {
  const { state, dispatch, setView, plantMap } = useKelp()
  const [creating, setCreating] = useState(false)
  const frame = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ w: 800, h: 560 })
  const drag = useRef<{ id: string; x: number; y: number; ox: number; oy: number; moved: boolean } | null>(null)

  useEffect(() => {
    const element = frame.current
    if (!element) return
    const observer = new ResizeObserver(() => setBox({ w: element.clientWidth, h: element.clientHeight }))
    observer.observe(element)
    setBox({ w: element.clientWidth, h: element.clientHeight })
    return () => observer.disconnect()
  }, [])

  const pad = 28
  const scale = Math.max(8, Math.min((box.w - pad * 2) / state.yard.widthFt, (box.h - pad * 2) / state.yard.heightFt))

  const minWidth = state.yard.items.reduce((max, item) => {
    const garden = state.gardens.find((entry) => entry.id === item.gardenId)
    return garden ? Math.max(max, item.x + bedFeet(garden).w + 1) : max
  }, 12)
  const minHeight = state.yard.items.reduce((max, item) => {
    const garden = state.gardens.find((entry) => entry.id === item.gardenId)
    return garden ? Math.max(max, item.y + bedFeet(garden).h + 1) : max
  }, 8)

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Yard</p>
          <h1>Beds</h1>
        </div>
        <div className="head-actions">
          <div className="stepper tight">
            <span>Yard</span>
            <button type="button" onClick={() => dispatch({ type: 'resize-yard', widthFt: Math.max(minWidth, state.yard.widthFt - 2), heightFt: state.yard.heightFt })}>-</button>
            <strong>{lengthText(state.yard.widthFt, state.settings.unit)} wide</strong>
            <button type="button" onClick={() => dispatch({ type: 'resize-yard', widthFt: state.yard.widthFt + 2, heightFt: state.yard.heightFt })}>+</button>
          </div>
          <div className="stepper tight">
            <button type="button" onClick={() => dispatch({ type: 'resize-yard', widthFt: state.yard.widthFt, heightFt: Math.max(minHeight, state.yard.heightFt - 2) })}>-</button>
            <strong>{lengthText(state.yard.heightFt, state.settings.unit)} deep</strong>
            <button type="button" onClick={() => dispatch({ type: 'resize-yard', widthFt: state.yard.widthFt, heightFt: state.yard.heightFt + 2 })}>+</button>
          </div>
          <button type="button" className="btn primary" onClick={() => setCreating(true)}>
            New bed
          </button>
        </div>
      </header>
      <div className="yard-layout">
        <div className="bed-list">
          {state.gardens.length === 0 && <p className="muted">No beds yet. Start with a raised bed, a row garden, or a tower.</p>}
          {state.gardens.map((garden) => (
            <article key={garden.id} className="bed-card">
              <button type="button" className="bed-open" onClick={() => setView({ name: 'garden', gardenId: garden.id })}>
                <strong>{garden.name}</strong>
                <span>{shapeLabel(garden.shape)} · {bedSizeText(garden, state.settings.unit)}</span>
                <span>{garden.placements.length} plantings</span>
              </button>
              <div className="bed-actions">
                <button type="button" onClick={() => duplicate(garden)}>Duplicate</button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete ${garden.name}?`)) dispatch({ type: 'delete-garden', id: garden.id })
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className="lawn" ref={frame}>
          <div className="compass-rose">N</div>
          {state.yard.items.map((item) => {
            const garden = state.gardens.find((entry) => entry.id === item.gardenId)
            if (!garden) return null
            const size = bedFeet(garden)
            const grid = visualGrid(garden)
            return (
              <button
                key={item.gardenId}
                type="button"
                className={`plot shape-${garden.shape}`}
                style={{ left: pad + item.x * scale, top: pad + item.y * scale, width: size.w * scale, height: size.h * scale }}
                onPointerDown={(event) => {
                  drag.current = { id: garden.id, x: event.clientX, y: event.clientY, ox: item.x, oy: item.y, moved: false }
                  event.currentTarget.setPointerCapture(event.pointerId)
                }}
                onPointerMove={(event) => {
                  const current = drag.current
                  if (!current || current.id !== garden.id) return
                  const dx = (event.clientX - current.x) / scale
                  const dy = (event.clientY - current.y) / scale
                  if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 4) current.moved = true
                  const sizeNow = bedFeet(garden)
                  const x = clamp(Math.round((current.ox + dx) * 2) / 2, 0, Math.max(0, state.yard.widthFt - sizeNow.w))
                  const y = clamp(Math.round((current.oy + dy) * 2) / 2, 0, Math.max(0, state.yard.heightFt - sizeNow.h))
                  dispatch({ type: 'move-bed', gardenId: garden.id, x, y })
                }}
                onPointerUp={() => {
                  const current = drag.current
                  drag.current = null
                  if (current && !current.moved) setView({ name: 'garden', gardenId: garden.id })
                }}
              >
                <span className="plot-name">{garden.name}</span>
                {garden.shape !== 'rows' && garden.shape !== 'tower' && (
                  <span className="mini" style={{ gridTemplateColumns: `repeat(${grid.cols}, 1fr)`, gridTemplateRows: `repeat(${grid.rows}, 1fr)` }}>
                    {Array.from({ length: grid.cols * grid.rows }, (_, index) => {
                      const x = index % grid.cols
                      const y = Math.floor(index / grid.cols)
                      const local = localCell(x, y, garden)
                      const inside = local ? cellInShape(garden, local.row, local.col) : false
                      const placement = local
                        ? garden.placements.find((entry) =>
                            occupiedCells(entry, garden, plantMap).some((cell) => cell.row === local.row && cell.col === local.col),
                          )
                        : undefined
                      const plant = placement ? plantMap.get(placement.plantId) : undefined
                      return <i key={cellKey(y, x)} style={{ background: !inside ? 'transparent' : plant?.color ?? 'rgba(255,255,255,0.28)' }} />
                    })}
                  </span>
                )}
                {garden.shape === 'rows' && <span className="plot-meta">{garden.rows} rows</span>}
                {garden.shape === 'tower' && <span className="plot-meta">Tower</span>}
              </button>
            )
          })}
        </div>
      </div>
      {creating && <BedDialog onClose={() => setCreating(false)} />}
    </div>
  )

  function duplicate(garden: Garden) {
    const copy: Garden = {
      ...garden,
      id: uid(),
      name: `${garden.name} copy`,
      createdAt: new Date().toISOString(),
      placements: garden.placements.map((placement) => ({ ...placement, id: uid() })),
    }
    const size = bedFeet(copy)
    const boxes = state.yard.items.flatMap((item) => {
      const existing = state.gardens.find((entry) => entry.id === item.gardenId)
      if (!existing) return []
      const footprint = bedFeet(existing)
      return [{ x: item.x, y: item.y, w: footprint.w, h: footprint.h }]
    })
    const spot = findYardSpot(state.yard.widthFt, state.yard.heightFt, boxes, size.w, size.h)
    dispatch({
      type: 'add-garden',
      garden: copy,
      item: { gardenId: copy.id, x: spot.x, y: spot.y, rotation: copy.facing },
      yardSize: { widthFt: spot.widthFt, heightFt: spot.heightFt },
    })
  }
}

function localCell(x: number, y: number, garden: Garden): { row: number; col: number } | null {
  for (let row = 0; row < garden.rows; row++) {
    for (let col = 0; col < garden.cols; col++) {
      const visual = visualCell(row, col, garden.cols, garden.rows, garden.facing)
      if (visual.x === x && visual.y === y) return { row, col }
    }
  }
  return null
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function shapeLabel(shape: GardenShape): string {
  if (shape === 'rectangle') return 'Rectangle'
  if (shape === 'round') return 'Round'
  if (shape === 'oval') return 'Oval'
  if (shape === 'rows') return 'Rows'
  return 'Tower'
}

function BedDialog({ onClose }: { onClose: () => void }) {
  const { state, dispatch, setView } = useKelp()
  const [name, setName] = useState('New bed')
  const [shape, setShape] = useState<GardenShape>('rectangle')
  const [width, setWidth] = useState(4)
  const [length, setLength] = useState(8)
  const [surface, setSurface] = useState<Surface>('soil')
  const unit = state.settings.unit

  function create() {
    const cols = shape === 'rows' ? 1 : shape === 'tower' ? Math.max(3, Math.round(width)) : Math.max(1, Math.round(unit === 'm' ? width / 0.3048 : width))
    const rows = shape === 'tower' ? Math.max(1, Math.round(length)) : shape === 'round' ? cols : Math.max(1, Math.round(unit === 'm' ? length / 0.3048 : length))
    const lengthIn = shape === 'rows' ? Math.max(24, Math.round((unit === 'm' ? length / 0.3048 : length) * 12)) : cols * 12
    const garden: Garden = {
      id: uid(),
      name: name.trim() || 'Bed',
      shape,
      cols: shape === 'rows' ? 1 : Math.min(40, cols),
      rows: shape === 'rows' ? Math.max(1, Math.min(24, Math.round(width))) : Math.min(40, rows),
      lengthIn,
      surface,
      facing: 0,
      notes: '',
      placements: [],
      createdAt: new Date().toISOString(),
    }
    if (shape === 'round') garden.rows = garden.cols
    const size = bedFeet(garden)
    const boxes = state.yard.items.flatMap((item) => {
      const existing = state.gardens.find((entry) => entry.id === item.gardenId)
      if (!existing) return []
      const footprint = bedFeet(existing)
      return [{ x: item.x, y: item.y, w: footprint.w, h: footprint.h }]
    })
    const spot = findYardSpot(state.yard.widthFt, state.yard.heightFt, boxes, size.w, size.h)
    dispatch({
      type: 'add-garden',
      garden,
      item: { gardenId: garden.id, x: spot.x, y: spot.y, rotation: 0 },
      yardSize: { widthFt: spot.widthFt, heightFt: spot.heightFt },
    })
    setView({ name: 'garden', gardenId: garden.id })
    onClose()
  }

  const widthLabel = shape === 'rows' ? 'Number of rows' : shape === 'tower' ? 'Pockets per level' : shape === 'round' ? `Diameter (${unit})` : `Width (${unit})`
  const lengthLabel = shape === 'rows' ? `Row length (${unit})` : shape === 'tower' ? 'Levels' : `Length (${unit})`

  return (
    <Dialog title="New bed" onClose={onClose}>
      <label className="field">
        <span>Name</span>
        <input value={name} onChange={(event) => setName(event.target.value)} autoFocus />
      </label>
      <div className="shape-pick">
        {(['rectangle', 'round', 'oval', 'rows', 'tower'] as GardenShape[]).map((option) => (
          <button key={option} type="button" className={shape === option ? 'on' : ''} onClick={() => setShape(option)}>
            {shapeLabel(option)}
          </button>
        ))}
      </div>
      <div className="split">
        <label className="field">
          <span>{widthLabel}</span>
          <input type="number" min={1} value={width} onChange={(event) => setWidth(Number(event.target.value))} />
        </label>
        {shape !== 'round' && (
          <label className="field">
            <span>{lengthLabel}</span>
            <input type="number" min={1} value={length} onChange={(event) => setLength(Number(event.target.value))} />
          </label>
        )}
      </div>
      <label className="field">
        <span>Surface</span>
        <select value={surface} onChange={(event) => setSurface(event.target.value as Surface)}>
          <option value="soil">Garden soil</option>
          <option value="compost">Compost</option>
          <option value="mulch">Mulch</option>
          <option value="sand">Sandy mix</option>
        </select>
      </label>
      <p className="muted">Square beds use 1 ft squares, about 30 cm. A plant that needs more room occupies a block of squares.</p>
      <div className="modal-actions">
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={create}>Create bed</button>
      </div>
    </Dialog>
  )
}
