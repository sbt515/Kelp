import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { GardenSummary, Inspector } from './Inspector'
import { Palette } from './Palette'
import {
  addEdge,
  cellInShape,
  cellKey,
  changeRoundSize,
  copyPlacements,
  fillGridRow,
  fillPlantingRow,
  flagsFor,
  inBounds,
  moveOnGrid,
  neighborHits,
  occupiedCells,
  pastePlacements,
  placeInPocket,
  placeOnGrid,
  placeOnRow,
  removeEdge,
  removeIds,
  removeTouching,
  setLengthIn,
  setRowCount,
  setTowerSize,
  spanOf,
  summarize,
} from '../lib/garden'
import type { ClipboardItem } from '../lib/garden'
import { bedSizeText, cls, edgeDirection, inkFor, lengthText } from '../lib/format'
import { useKelp } from '../state/store'
import type { Garden, Placement } from '../types'

export function GardenEditor({ gardenId }: { gardenId: string }) {
  const kelp = useKelp()
  const garden = kelp.state.gardens.find((item) => item.id === gardenId)
  useEffect(() => {
    if (!garden) kelp.setView({ name: 'yard' })
  }, [garden, kelp])
  if (!garden) return null
  if (garden.shape === 'rows') return <RowEditor garden={garden} />
  if (garden.shape === 'tower') return <TowerEditor garden={garden} />
  return <GridEditor garden={garden} />
}

function useBrush() {
  const { pendingPlantId, takePendingPlant } = useKelp()
  const [armed, setArmed] = useState<string | null>(null)
  useEffect(() => {
    if (!pendingPlantId) return
    setArmed(pendingPlantId)
    takePendingPlant()
  }, [pendingPlantId])
  return [armed, setArmed] as const
}

function EditorBar({
  garden,
  armedName,
  onStop,
  children,
}: {
  garden: Garden
  armedName?: string
  onStop: () => void
  children?: ReactNode
}) {
  const { dispatch, setView, state, plantMap } = useKelp()
  const summary = summarize(garden, plantMap)
  return (
    <header className="editor-bar">
      <button type="button" className="btn ghost" onClick={() => setView({ name: 'yard' })}>
        Yard
      </button>
      <input
        className="name-input"
        value={garden.name}
        aria-label="Bed name"
        onChange={(event) => dispatch({ type: 'patch-garden', id: garden.id, patch: { name: event.target.value } })}
      />
      <span className="muted hide-sm">{bedSizeText(garden, state.settings.unit)}</span>
      <span className={summary.conflicts ? 'pill bad' : 'pill good'}>
        {summary.conflicts ? `${summary.conflicts} conflict${summary.conflicts === 1 ? '' : 's'}` : 'Companions ok'}
      </span>
      {armedName && (
        <button type="button" className="pill arm" onClick={onStop}>
          Planting {armedName}
        </button>
      )}
      <div className="bar-spacer" />
      {children}
      <button
        type="button"
        className="btn ghost"
        onClick={() => dispatch({ type: 'set-facing', gardenId: garden.id, facing: ((garden.facing + 90) % 360) as Garden['facing'] })}
      >
        Turn · {edgeDirection('top', garden.facing)}
      </button>
      <select
        aria-label="Bed surface"
        value={garden.surface}
        onChange={(event) =>
          dispatch({ type: 'patch-garden', id: garden.id, patch: { surface: event.target.value as Garden['surface'] } })
        }
      >
        <option value="soil">Soil</option>
        <option value="compost">Compost</option>
        <option value="mulch">Mulch</option>
        <option value="sand">Sand</option>
      </select>
      <button
        type="button"
        className="btn ghost"
        onClick={() => {
          if (garden.placements.length === 0) return
          if (window.confirm(`Clear every plant in ${garden.name}?`)) {
            dispatch({ type: 'set-placements', gardenId: garden.id, placements: [] })
          }
        }}
      >
        Compost all
      </button>
    </header>
  )
}

function Side({ garden, selected, onRemove, onIntercrop }: { garden: Garden; selected: Placement[]; onRemove: (id: string) => void; onIntercrop?: () => void }) {
  return (
    <aside className="side">
      <GardenSummary garden={garden} />
      <Inspector garden={garden} placements={selected} onRemove={onRemove} onIntercrop={onIntercrop} />
    </aside>
  )
}

function GridEditor({ garden }: { garden: Garden }) {
  const { dispatch, plantMap, toast, state } = useKelp()
  const [armed, setArmed] = useBrush()
  const [intercrop, setIntercrop] = useState(false)
  const [selected, setSelected] = useState<string[]>([])
  const [clipboard, setClipboard] = useState<ClipboardItem[] | null>(null)
  const [pasteAt, setPasteAt] = useState({ row: 0, col: 0 })
  const [zoom, setZoom] = useState(1)
  const [growFrom, setGrowFrom] = useState<'start' | 'end'>('end')
  const canvasRef = useRef<HTMLDivElement>(null)
  const live = useRef(garden.placements)
  const painting = useRef(false)
  const seen = useRef(new Set<string>())
  live.current = garden.placements
  const cell = Math.round(76 * zoom)
  const hits = neighborHits(garden, plantMap)

  const selectedPlacements = garden.placements.filter((placement) =>
    occupiedCells(placement, garden, plantMap).some((item) => selected.includes(cellKey(item.row, item.col))),
  )

  function paintAt(row: number, col: number, plantId: string) {
    const plant = plantMap.get(plantId)
    if (!plant || !cellInShape(garden, row, col)) return
    const key = `${row}:${col}`
    if (seen.current.has(key)) return
    seen.current.add(key)
    const mode = intercrop ? 'intercrop' : 'paint'
    const result = placeOnGrid({ ...garden, placements: live.current }, plantMap, plant, row, col, mode)
    if (result.ok) {
      live.current = result.placements
      dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
      if (intercrop) setIntercrop(false)
      setPasteAt({ row, col })
      return
    }
    if (seen.current.size <= 1) {
      toast(result.reason)
      setSelected([cellKey(row, col)])
      setPasteAt({ row, col })
    }
  }

  function selectKeys(keys: string[], shift: boolean, anchor: { row: number; col: number }) {
    setPasteAt(anchor)
    setSelected((current) => {
      if (!shift) return keys
      const next = new Set(current)
      const allOn = keys.every((key) => next.has(key))
      keys.forEach((key) => (allOn ? next.delete(key) : next.add(key)))
      return [...next]
    })
  }

  function compost() {
    if (selected.length === 0) return
    dispatch({
      type: 'set-placements',
      gardenId: garden.id,
      placements: removeTouching(garden, plantMap, new Set(selected)),
    })
  }

  function copy() {
    const items = copyPlacements(garden, plantMap, new Set(selected))
    if (items.length === 0) {
      toast('Select a planted square first.')
      return
    }
    setClipboard(items)
    toast(`Copied ${items.length} planting${items.length === 1 ? '' : 's'}`)
  }

  function paste() {
    if (!clipboard) {
      toast('Copy a square first.')
      return
    }
    const result = pastePlacements(garden, plantMap, clipboard, pasteAt.row, pasteAt.col)
    if (!result.ok) toast(result.reason)
    else dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (event.key === 'Escape') {
        setArmed(null)
        setIntercrop(false)
      }
      if (event.key === 'Delete' || event.key === 'Backspace') compost()
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'c') {
        event.preventDefault()
        copy()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'v') {
        event.preventDefault()
        paste()
      }
    }
    window.addEventListener('keydown', onKey)
    const up = () => {
      painting.current = false
    }
    window.addEventListener('pointerup', up)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerup', up)
    }
  })

  function resize(axis: 'cols' | 'rows', delta: number) {
    if (garden.shape === 'round') {
      const result = changeRoundSize(garden, plantMap, delta)
      if (!result.ok) toast(result.reason)
      else dispatch({ type: 'patch-garden', id: garden.id, patch: { cols: result.garden.cols, rows: result.garden.rows, placements: result.garden.placements } })
      return
    }
    const edge = axis === 'rows' ? (growFrom === 'start' ? 'top' : 'bottom') : growFrom === 'start' ? 'left' : 'right'
    if (delta > 0) {
      if (garden.cols >= 40 || garden.rows >= 40) return
      const next = addEdge(garden, edge)
      dispatch({ type: 'patch-garden', id: garden.id, patch: { cols: next.cols, rows: next.rows, placements: next.placements } })
      return
    }
    const result = removeEdge(garden, plantMap, edge)
    if (!result.ok) toast(result.reason)
    else dispatch({ type: 'patch-garden', id: garden.id, patch: { cols: result.garden.cols, rows: result.garden.rows, placements: result.garden.placements } })
  }

  const armedPlant = armed ? plantMap.get(armed) : undefined
  const groups = groupTiles(garden, plantMap)

  return (
    <div className="editor">
      <EditorBar garden={garden} armedName={armedPlant?.name} onStop={() => { setArmed(null); setIntercrop(false) }}>
        <button type="button" className="btn ghost" disabled={!armed} onClick={() => {
          if (!armedPlant) return
          const result = fillGridRow(garden, plantMap, armedPlant, pasteAt.row)
          if (!result.ok) toast(result.reason)
          else dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
        }}>
          Fill row
        </button>
        <button type="button" className="btn ghost" onClick={copy}>Copy</button>
        <button type="button" className="btn ghost" disabled={!clipboard} onClick={paste}>Paste</button>
        <button type="button" className="btn ghost" onClick={compost}>Clear</button>
        <details className="pop">
          <summary>Size</summary>
          <div className="pop-body">
            {garden.shape !== 'round' && (
              <label className="field">
                <span>Add or remove from</span>
                <select value={growFrom} onChange={(event) => setGrowFrom(event.target.value as 'start' | 'end')}>
                  <option value="end">south and east</option>
                  <option value="start">north and west</option>
                </select>
              </label>
            )}
            <div className="stepper">
              <span>{garden.shape === 'round' ? 'Diameter' : 'Width'}</span>
              <button type="button" onClick={() => resize('cols', -1)}>-</button>
              <strong>{lengthText(garden.cols, state.settings.unit)}</strong>
              <button type="button" onClick={() => resize('cols', 1)}>+</button>
            </div>
            {garden.shape !== 'round' && (
              <div className="stepper">
                <span>Length</span>
                <button type="button" onClick={() => resize('rows', -1)}>-</button>
                <strong>{lengthText(garden.rows, state.settings.unit)}</strong>
                <button type="button" onClick={() => resize('rows', 1)}>+</button>
              </div>
            )}
            <div className="stepper">
              <span>Zoom</span>
              <button type="button" onClick={() => setZoom((value) => Math.max(0.7, value - 0.1))}>-</button>
              <strong>{Math.round(zoom * 100)}%</strong>
              <button type="button" onClick={() => setZoom((value) => Math.min(1.6, value + 0.1))}>+</button>
            </div>
          </div>
        </details>
      </EditorBar>
      <div className="editor-body">
        <Palette armedId={armed} onArm={setArmed} />
        <div className="canvas-scroll">
          <div className={cls('bed-scene', `surface-${garden.surface}`)}>
            <span className="compass top">{edgeDirection('top', garden.facing)}</span>
            <span className="compass right">{edgeDirection('right', garden.facing)}</span>
            <span className="compass bottom">{edgeDirection('bottom', garden.facing)}</span>
            <span className="compass left">{edgeDirection('left', garden.facing)}</span>
            <div className={cls('bed-frame', garden.shape === 'round' && 'round', garden.shape === 'oval' && 'oval')}>
              <div className="grid-wrap" style={{ gridTemplateColumns: `32px ${garden.cols * cell}px`, gridTemplateRows: `28px ${garden.rows * cell}px` }}>
                <div />
                <div className="col-heads">
                  {Array.from({ length: garden.cols }, (_, col) => (
                    <button
                      key={col}
                      type="button"
                      style={{ width: cell }}
                      onClick={(event) => {
                        const keys = Array.from({ length: garden.rows }, (_, row) => cellKey(row, col)).filter((_, row) => cellInShape(garden, row, col))
                        selectKeys(keys, event.shiftKey, { row: pasteAt.row, col })
                      }}
                    >
                      {col + 1}
                    </button>
                  ))}
                </div>
                <div className="row-heads">
                  {Array.from({ length: garden.rows }, (_, row) => (
                    <button
                      key={row}
                      type="button"
                      style={{ height: cell }}
                      onClick={(event) => {
                        const keys = Array.from({ length: garden.cols }, (_, col) => cellKey(row, col)).filter((_, col) => cellInShape(garden, row, col))
                        selectKeys(keys, event.shiftKey, { row, col: 0 })
                      }}
                    >
                      {row + 1}
                    </button>
                  ))}
                </div>
                <div
                  className="grid"
                  ref={canvasRef}
                  style={{ width: garden.cols * cell, height: garden.rows * cell }}
                  onPointerDown={() => {
                    painting.current = true
                  }}
                >
                  {Array.from({ length: garden.rows * garden.cols }, (_, index) => {
                    const row = Math.floor(index / garden.cols)
                    const col = index % garden.cols
                    const inside = cellInShape(garden, row, col)
                    const key = cellKey(row, col)
                    return (
                      <button
                        key={key}
                        type="button"
                        className={cls('soil', !inside && 'out', selected.includes(key) && 'on')}
                        style={{ left: col * cell, top: row * cell, width: cell, height: cell }}
                        disabled={!inside}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                          event.preventDefault()
                          const id = event.dataTransfer.getData('text/plain')
                          if (!id) return
                          setArmed(id)
                          seen.current = new Set()
                          paintAt(row, col, id)
                        }}
                        onPointerDown={(event) => {
                          if (!inside) return
                          if (armed) {
                            seen.current = new Set()
                            paintAt(row, col, armed)
                            return
                          }
                          selectKeys([key], event.shiftKey, { row, col })
                        }}
                        onPointerEnter={() => {
                          if (painting.current && armed && inside) paintAt(row, col, armed)
                        }}
                      />
                    )
                  })}
                  {groups.map((group) => {
                    const first = group[0]
                    const plant = plantMap.get(first.plantId)
                    const span = group.length === 1 ? spanOf(plant) : 1
                    const bad = group.some((placement) => flagsFor(placement.id, hits).antagonists.length > 0)
                    const good = !bad && group.some((placement) => flagsFor(placement.id, hits).companions.length > 0)
                    const on = group.some((placement) =>
                      occupiedCells(placement, garden, plantMap).some((item) => selected.includes(cellKey(item.row, item.col))),
                    )
                    return (
                      <button
                        key={group.map((placement) => placement.id).join('-')}
                        type="button"
                        className={cls('tile', bad && 'bad', good && 'good', on && 'on', group.length > 1 && 'split')}
                        style={{
                          left: first.col * cell,
                          top: first.row * cell,
                          width: span * cell,
                          height: span * cell,
                          background: group.length === 1 ? plant?.color ?? '#888' : undefined,
                          color: group.length === 1 ? inkFor(plant?.color ?? '#888888') : undefined,
                        }}
                        onPointerDown={(event) => {
                          event.stopPropagation()
                          if (!armed) return
                          seen.current = new Set()
                          paintAt(first.row, first.col, armed)
                        }}
                        onClick={(event) => {
                          event.stopPropagation()
                          const anchor = group[0]
                          const keys = group.flatMap((placement) =>
                            occupiedCells(placement, garden, plantMap).map((item) => cellKey(item.row, item.col)),
                          )
                          selectKeys([...new Set(keys)], event.shiftKey, { row: anchor.row, col: anchor.col })
                        }}
                        onPointerDownCapture={(event) => startMove(event, group[0])}
                      >
                        {group.map((placement) => {
                          const crop = plantMap.get(placement.plantId)
                          return (
                            <span key={placement.id} className="tile-crop" style={group.length > 1 ? { background: crop?.color ?? '#888', color: inkFor(crop?.color ?? '#888') } : undefined}>
                              <span className="tile-emoji">{crop?.emoji ?? '🌱'}</span>
                              <span className="tile-name">{crop?.name ?? 'Removed'}</span>
                              {placement.quantity > 1 && <span className="tile-qty">×{placement.quantity}</span>}
                            </span>
                          )
                        })}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>
          <p className="legend">Green corner: a helpful neighbor. Red outline: a combative one. Drag a plant from the list, or click it and paint squares.</p>
        </div>
        <Side
          garden={garden}
          selected={selectedPlacements}
          onRemove={(id) => dispatch({ type: 'set-placements', gardenId: garden.id, placements: removeIds(garden, new Set([id])) })}
          onIntercrop={
            selectedPlacements.length > 0 && selectedPlacements.every((placement) => spanOf(plantMap.get(placement.plantId)) === 1)
              ? () => {
                  setIntercrop(true)
                  toast('Pick a second crop. It will share the selected square.')
                }
              : undefined
          }
        />
      </div>
    </div>
  )

  function startMove(event: ReactPointerEvent, placement: Placement) {
    if (armed || event.button !== 0) return
    const origin = { x: event.clientX, y: event.clientY, id: placement.id }
    const target = event.currentTarget as HTMLElement
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) > 8) target.dataset.dragging = 'yes'
    }
    const up = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      const dragged = target.dataset.dragging === 'yes'
      delete target.dataset.dragging
      if (!dragged || !canvasRef.current) return
      const rect = canvasRef.current.getBoundingClientRect()
      const col = Math.floor((ev.clientX - rect.left) / cell)
      const row = Math.floor((ev.clientY - rect.top) / cell)
      if (!inBounds(garden, row, col) || (row === placement.row && col === placement.col)) return
      const result = moveOnGrid({ ...garden, placements: live.current }, plantMap, origin.id, row, col)
      if (!result.ok) toast(result.reason)
      else {
        live.current = result.placements
        dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
        setSelected([cellKey(row, col)])
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
}

function groupTiles(garden: Garden, plantMap: Map<string, { span: number }>): Placement[][] {
  const large: Placement[][] = []
  const small = new Map<string, Placement[]>()
  for (const placement of garden.placements) {
    const span = Math.max(1, plantMap.get(placement.plantId)?.span ?? 1)
    if (span > 1) large.push([placement])
    else {
      const key = cellKey(placement.row, placement.col)
      small.set(key, [...(small.get(key) ?? []), placement])
    }
  }
  return [...large, ...small.values()]
}

function RowEditor({ garden }: { garden: Garden }) {
  const { dispatch, plantMap, toast, state } = useKelp()
  const [armed, setArmed] = useBrush()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = garden.placements.filter((placement) => placement.id === selectedId)
  const armedPlant = armed ? plantMap.get(armed) : undefined

  return (
    <div className="editor">
      <EditorBar garden={garden} armedName={armedPlant?.name} onStop={() => setArmed(null)}>
        <div className="stepper tight">
          <span>Rows</span>
          <button type="button" onClick={() => apply(setRowCount(garden, garden.rows - 1))}>-</button>
          <strong>{garden.rows}</strong>
          <button type="button" onClick={() => apply(setRowCount(garden, garden.rows + 1))}>+</button>
        </div>
        <div className="stepper tight">
          <span>Length</span>
          <button type="button" onClick={() => apply(setLengthIn(garden, garden.lengthIn - 12))}>-</button>
          <strong>{lengthText(garden.lengthIn / 12, state.settings.unit)}</strong>
          <button type="button" onClick={() => apply(setLengthIn(garden, garden.lengthIn + 12))}>+</button>
        </div>
      </EditorBar>
      <div className="editor-body">
        <Palette armedId={armed} onArm={setArmed} />
        <div className="canvas-scroll">
          <div className="row-list">
            {Array.from({ length: garden.rows }, (_, row) => (
              <section key={row} className="plant-row">
                <header>
                  <strong>Row {row + 1}</strong>
                  <button
                    type="button"
                    className="btn slim"
                    disabled={!armedPlant}
                    onClick={() => {
                      if (!armedPlant) return
                      const result = fillPlantingRow(garden, armedPlant, row)
                      if (!result.ok) toast(result.reason)
                      else dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
                    }}
                  >
                    Fill at spacing
                  </button>
                  <button
                    type="button"
                    className="btn ghost slim"
                    onClick={() =>
                      dispatch({
                        type: 'set-placements',
                        gardenId: garden.id,
                        placements: garden.placements.filter((placement) => placement.row !== row),
                      })
                    }
                  >
                    Clear
                  </button>
                </header>
                <div
                  className="track"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => dropOnRow(event, row)}
                  onClick={(event) => {
                    if (!armedPlant) return
                    const rect = event.currentTarget.getBoundingClientRect()
                    const offset = ((event.clientX - rect.left) / rect.width) * garden.lengthIn
                    const result = placeOnRow(garden, armedPlant, row, offset)
                    if (!result.ok) toast(result.reason)
                    else dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
                  }}
                >
                  {garden.placements
                    .filter((placement) => placement.row === row)
                    .map((placement) => {
                      const plant = plantMap.get(placement.plantId)
                      return (
                        <button
                          key={placement.id}
                          type="button"
                          className={cls('row-plant', selectedId === placement.id && 'on')}
                          style={{ left: `${((placement.offsetIn ?? 0) / garden.lengthIn) * 100}%`, background: plant?.color ?? '#888', color: inkFor(plant?.color ?? '#888') }}
                          onClick={(event) => {
                            event.stopPropagation()
                            setSelectedId(placement.id)
                          }}
                        >
                          <span>{plant?.emoji ?? '🌱'}</span>
                          {plant?.name ?? 'Removed'}
                        </button>
                      )
                    })}
                </div>
              </section>
            ))}
          </div>
          <p className="legend">Fill a row at each crop's spacing, or click the line to drop a single plant. Spacing is the distance down the row, not a square-foot count.</p>
        </div>
        <Side
          garden={garden}
          selected={selected}
          onRemove={(id) => {
            dispatch({ type: 'set-placements', gardenId: garden.id, placements: removeIds(garden, new Set([id])) })
            setSelectedId(null)
          }}
        />
      </div>
    </div>
  )

  function apply(result: { ok: true; garden: Garden } | { ok: false; reason: string }) {
    if (!result.ok) toast(result.reason)
    else dispatch({ type: 'patch-garden', id: garden.id, patch: { rows: result.garden.rows, lengthIn: result.garden.lengthIn, placements: result.garden.placements } })
  }

  function dropOnRow(event: React.DragEvent, row: number) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    const plant = plantMap.get(id)
    if (!plant) return
    setArmed(id)
    const rect = event.currentTarget.getBoundingClientRect()
    const offset = ((event.clientX - rect.left) / rect.width) * garden.lengthIn
    const result = placeOnRow(garden, plant, row, offset)
    if (!result.ok) toast(result.reason)
    else dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
  }
}

function TowerEditor({ garden }: { garden: Garden }) {
  const { dispatch, plantMap, toast } = useKelp()
  const [armed, setArmed] = useBrush()
  const [intercrop, setIntercrop] = useState(false)
  const [selectedKey, setSelectedKey] = useState<string | null>(null)
  const armedPlant = armed ? plantMap.get(armed) : undefined
  const selected = garden.placements.filter((placement) => cellKey(placement.row, placement.col) === selectedKey)

  function plantPocket(level: number, pocket: number, plantId: string) {
    const plant = plantMap.get(plantId)
    if (!plant) return
    const result = placeInPocket(garden, plant, level, pocket, intercrop ? 'intercrop' : 'paint')
    if (!result.ok) toast(result.reason)
    else {
      dispatch({ type: 'set-placements', gardenId: garden.id, placements: result.placements })
      setIntercrop(false)
      setSelectedKey(cellKey(level, pocket))
    }
  }

  return (
    <div className="editor">
      <EditorBar garden={garden} armedName={armedPlant?.name} onStop={() => { setArmed(null); setIntercrop(false) }}>
        <div className="stepper tight">
          <span>Levels</span>
          <button type="button" onClick={() => apply(setTowerSize(garden, garden.rows - 1, garden.cols))}>-</button>
          <strong>{garden.rows}</strong>
          <button type="button" onClick={() => apply(setTowerSize(garden, garden.rows + 1, garden.cols))}>+</button>
        </div>
        <div className="stepper tight">
          <span>Pockets</span>
          <button type="button" onClick={() => apply(setTowerSize(garden, garden.rows, garden.cols - 1))}>-</button>
          <strong>{garden.cols}</strong>
          <button type="button" onClick={() => apply(setTowerSize(garden, garden.rows, garden.cols + 1))}>+</button>
        </div>
      </EditorBar>
      <div className="editor-body">
        <Palette armedId={armed} onArm={setArmed} />
        <div className="canvas-scroll">
          <div className="tower">
            {Array.from({ length: garden.rows }, (_, index) => {
              const level = garden.rows - 1 - index
              return (
                <section key={level} className="tower-level">
                  <h3>Level {level + 1}</h3>
                  <div className="pockets">
                    {Array.from({ length: garden.cols }, (_, pocket) => {
                      const here = garden.placements.filter((placement) => placement.row === level && placement.col === pocket)
                      const key = cellKey(level, pocket)
                      return (
                        <button
                          key={pocket}
                          type="button"
                          className={cls('pocket', selectedKey === key && 'on', here.length === 0 && 'empty')}
                          onDragOver={(event) => event.preventDefault()}
                          onDrop={(event) => {
                            event.preventDefault()
                            const id = event.dataTransfer.getData('text/plain')
                            if (!id) return
                            setArmed(id)
                            plantPocket(level, pocket, id)
                          }}
                          onClick={() => {
                            if (armed) plantPocket(level, pocket, armed)
                            else setSelectedKey(key)
                          }}
                        >
                          {here.length === 0 && <span>Pocket {pocket + 1}</span>}
                          {here.map((placement) => {
                            const plant = plantMap.get(placement.plantId)
                            return (
                              <span key={placement.id} className="pocket-plant" style={{ background: plant?.color ?? '#888' }}>
                                {plant?.emoji ?? '🌱'} {plant?.name ?? 'Removed'}
                                {placement.quantity > 1 ? ` ×${placement.quantity}` : ''}
                              </span>
                            )
                          })}
                        </button>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
          <p className="legend">Companion flags on a tower only look at plants on the same level.</p>
        </div>
        <Side
          garden={garden}
          selected={selected}
          onRemove={(id) => dispatch({ type: 'set-placements', gardenId: garden.id, placements: removeIds(garden, new Set([id])) })}
          onIntercrop={() => {
            setIntercrop(true)
            toast('Pick another crop for this pocket.')
          }}
        />
      </div>
    </div>
  )

  function apply(result: { ok: true; garden: Garden } | { ok: false; reason: string }) {
    if (!result.ok) toast(result.reason)
    else dispatch({ type: 'patch-garden', id: garden.id, patch: { rows: result.garden.rows, cols: result.garden.cols } })
  }
}
