import { flagsFor, neighborHits, summarize } from '../lib/garden'
import { areaText, bedSizeText, capitalize, spacingText, todayISO, uid } from '../lib/format'
import { useKelp } from '../state/store'
import type { Garden, Placement, Status } from '../types'

const STATUSES: { id: Status; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'sown', label: 'Sown' },
  { id: 'growing', label: 'Growing' },
  { id: 'harvesting', label: 'Harvesting' },
  { id: 'finished', label: 'Finished' },
]

export function GardenSummary({ garden }: { garden: Garden }) {
  const { plantMap, varietiesOf, dispatch, state } = useKelp()
  const summary = summarize(garden, plantMap)
  const hits = neighborHits(garden, plantMap).filter((hit) => hit.kind === 'antagonist')
  const pairs = new Set<string>()
  for (const hit of hits) {
    const a = garden.placements.find((item) => item.id === hit.placementId)
    const b = garden.placements.find((item) => item.id === hit.otherId)
    if (!a || !b) continue
    const names = [plantMap.get(a.plantId)?.name ?? 'Plant', plantMap.get(b.plantId)?.name ?? 'Plant'].sort()
    pairs.add(names.join(' · '))
  }
  const areaLabel =
    garden.shape === 'rows'
      ? `${summary.plantedSquares} of ${summary.area} rows planted`
      : garden.shape === 'tower'
        ? `${summary.plantedSquares} of ${summary.area} pockets planted`
        : `${areaText(summary.plantedSquares, state.settings.unit)} planted · ${summary.emptySquares} open`

  return (
    <section className="summary">
      <div className="summary-top">
        <div>
          <p className="kicker">{bedSizeText(garden, state.settings.unit)}</p>
          <h3>{garden.shape === 'tower' ? 'Pockets' : garden.shape === 'rows' ? 'Rows' : 'Squares'}</h3>
        </div>
        <span className={summary.conflicts ? 'pill bad' : 'pill good'}>
          {summary.conflicts ? `${summary.conflicts} conflict${summary.conflicts === 1 ? '' : 's'}` : 'No conflicts'}
        </span>
      </div>
      <p className="muted">{areaLabel}</p>
      {summary.lines.length === 0 ? (
        <p className="muted">Nothing planted yet. Pick a crop on the left and click a square.</p>
      ) : (
        <ul className="summary-list">
          {summary.lines
            .map((line) => {
              const plant = plantMap.get(line.plantId)
              const variety = varietiesOf(line.plantId).find((item) => item.id === line.varietyId)
              return { line, plant, variety }
            })
            .sort((a, b) => (a.plant?.name ?? '').localeCompare(b.plant?.name ?? ''))
            .map(({ line, plant, variety }) => (
              <li key={`${line.plantId}-${line.varietyId ?? ''}`}>
                <span>{plant?.emoji ?? '🌱'}</span>
                <span>
                  {plant?.name ?? 'Removed plant'}
                  {variety ? ` · ${variety.name}` : ''}
                </span>
                <strong>
                  {line.plants} {line.plants === 1 ? 'plant' : 'plants'}
                </strong>
              </li>
            ))}
        </ul>
      )}
      {pairs.size > 0 && (
        <div className="callout bad">
          <strong>Keep these apart</strong>
          <ul>
            {[...pairs].map((pair) => (
              <li key={pair}>{pair}</li>
            ))}
          </ul>
        </div>
      )}
      <label className="field">
        <span>Bed notes</span>
        <textarea
          rows={3}
          value={garden.notes}
          onChange={(event) => dispatch({ type: 'patch-garden', id: garden.id, patch: { notes: event.target.value } })}
          placeholder="What worked, what to change next season"
        />
      </label>
    </section>
  )
}

export function Inspector({
  garden,
  placements,
  onRemove,
  onIntercrop,
}: {
  garden: Garden
  placements: Placement[]
  onRemove: (id: string) => void
  onIntercrop?: () => void
}) {
  const { plantMap, varietiesOf, dispatch, toast } = useKelp()
  if (placements.length === 0) return null
  const hits = neighborHits(garden, plantMap)

  return (
    <section className="inspector">
      <div className="inspector-head">
        <h3>{placements.length === 1 ? 'Planting' : `${placements.length} plantings`}</h3>
        {onIntercrop && (
          <button type="button" className="btn slim" onClick={onIntercrop}>
            Intercrop
          </button>
        )}
      </div>
      {placements.map((placement) => {
        const plant = plantMap.get(placement.plantId)
        const flags = flagsFor(placement.id, hits)
        const help = uniqueNames(flags.companions, garden, plantMap)
        const hurt = uniqueNames(flags.antagonists, garden, plantMap)
        const varieties = plant ? varietiesOf(plant.id) : []
        return (
          <article key={placement.id} className="planting">
            <header>
              <span className="swatch-face" style={{ background: plant?.color ?? '#888' }}>
                {plant?.emoji ?? '🌱'}
              </span>
              <div>
                <strong>{plant?.name ?? 'Removed plant'}</strong>
                <small>{plant ? spacingText(plant) : ''}</small>
              </div>
              <button type="button" className="btn ghost slim" onClick={() => onRemove(placement.id)}>
                Remove
              </button>
            </header>
            {plant && (
              <label className="field">
                <span>Variety</span>
                <select
                  value={placement.varietyId ?? ''}
                  onChange={(event) =>
                    dispatch({
                      type: 'patch-placement',
                      gardenId: garden.id,
                      placementId: placement.id,
                      patch: { varietyId: event.target.value || undefined },
                    })
                  }
                >
                  <option value="">Unspecified</option>
                  {varieties.map((variety) => (
                    <option key={variety.id} value={variety.id}>
                      {variety.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="split">
              <label className="field">
                <span>Quantity</span>
                <input
                  type="number"
                  min={1}
                  max={plant ? Math.max(plant.perSquare, 16) : 64}
                  value={placement.quantity}
                  onChange={(event) =>
                    dispatch({
                      type: 'patch-placement',
                      gardenId: garden.id,
                      placementId: placement.id,
                      patch: { quantity: Math.max(1, Number(event.target.value) || 1) },
                    })
                  }
                />
              </label>
              <label className="field">
                <span>Status</span>
                <select
                  value={placement.status}
                  onChange={(event) =>
                    dispatch({
                      type: 'patch-placement',
                      gardenId: garden.id,
                      placementId: placement.id,
                      patch: { status: event.target.value as Status },
                    })
                  }
                >
                  {STATUSES.map((status) => (
                    <option key={status.id} value={status.id}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span>Sown or planted</span>
              <input
                type="date"
                value={placement.plantedOn ?? ''}
                onChange={(event) =>
                  dispatch({
                    type: 'patch-placement',
                    gardenId: garden.id,
                    placementId: placement.id,
                    patch: { plantedOn: event.target.value || undefined },
                  })
                }
              />
            </label>
            <label className="field">
              <span>Note</span>
              <textarea
                rows={2}
                value={placement.note}
                onChange={(event) =>
                  dispatch({
                    type: 'patch-placement',
                    gardenId: garden.id,
                    placementId: placement.id,
                    patch: { note: event.target.value },
                  })
                }
                placeholder="Variety source, pest notes, what to repeat"
              />
            </label>
            <button
              type="button"
              className="btn ghost slim"
              onClick={() => {
                dispatch({
                  type: 'add-task',
                  task: {
                    id: uid(),
                    title: placement.note.trim().slice(0, 80) || `Check ${plant?.name ?? 'planting'}`,
                    notes: placement.note,
                    due: todayISO(),
                    gardenId: garden.id,
                    plantId: placement.plantId,
                    done: false,
                    createdAt: new Date().toISOString(),
                  },
                })
                toast('Opened in Tasks')
              }}
            >
              Open note in Tasks
            </button>
            {help.length > 0 && <p className="hint good">Helpful neighbors: {help.join(', ')}</p>}
            {hurt.length > 0 && <p className="hint bad">Combative neighbors: {hurt.join(', ')}</p>}
            {plant && plant.span > 1 && garden.shape === 'tower' && (
              <p className="hint">This plant usually wants more room than one pocket.</p>
            )}
          </article>
        )
      })}
    </section>
  )
}

function uniqueNames(ids: string[], garden: Garden, plantMap: Map<string, { name: string }>): string[] {
  const names = new Set<string>()
  for (const id of ids) {
    const placement = garden.placements.find((item) => item.id === id)
    const name = placement ? plantMap.get(placement.plantId)?.name : undefined
    if (name) names.add(name)
  }
  return [...names]
}

export function statusLabel(status: Status): string {
  return capitalize(status)
}
