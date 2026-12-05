import { useMemo, useState } from 'react'
import { CATEGORIES, varietyCount } from '../data/plants'
import { Dialog } from './ui'
import { formatRange, plantWindows } from '../lib/calendar'
import { capitalize, cls, depthText, heightText, slug, spacingText, tempRange, uid } from '../lib/format'
import { relationship } from '../lib/garden'
import { useKelp } from '../state/store'
import type { Category, Frost, Plant, Season, Sun, Variety, Water } from '../types'

export function PlantsScreen() {
  const kelp = useKelp()
  if (kelp.view.name === 'plant') {
    const plant = kelp.plantMap.get(kelp.view.plantId)
    if (!plant) return <div className="page"><p>That plant is no longer in the library.</p></div>
    return <PlantDetail plant={plant} />
  }
  return <PlantLibrary />
}

function PlantLibrary() {
  const { plants, state, setView } = useKelp()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category | 'all'>('all')
  const [season, setSeason] = useState<Season | 'any'>('any')
  const [sun, setSun] = useState<Sun | 'all'>('all')
  const [frost, setFrost] = useState<Frost | 'all'>('all')
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [seededOnly, setSeededOnly] = useState(false)
  const [creating, setCreating] = useState(false)
  const seedIds = new Set(state.seeds.map((seed) => seed.plantId))

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return plants.filter((plant) => {
      if (category !== 'all' && plant.category !== category) return false
      if (season !== 'any' && plant.season !== season) return false
      if (sun !== 'all' && plant.sun !== sun) return false
      if (frost !== 'all' && plant.frost !== frost) return false
      if (favoritesOnly && !state.favoritePlantIds.includes(plant.id)) return false
      if (seededOnly && !seedIds.has(plant.id)) return false
      if (!needle) return true
      const varieties = [...plant.varieties, ...(state.extraVarieties[plant.id] ?? [])]
      const hay = [plant.name, plant.summary, plant.care, ...plant.pests, ...varieties.map((variety) => variety.name)].join(' ').toLowerCase()
      return needle.split(/\s+/).every((part) => hay.includes(part))
    })
  }, [plants, query, category, season, sun, frost, favoritesOnly, seededOnly, state.favoritePlantIds, state.extraVarieties, state.seeds])

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{plants.length} plants · {varietyCount(plants) + Object.values(state.extraVarieties).reduce((sum, list) => sum + list.length, 0)} varieties</p>
          <h1>Library</h1>
        </div>
        <button type="button" className="btn primary" onClick={() => setCreating(true)}>Custom plant</button>
      </header>
      <div className="filters">
        <input className="search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, variety, or pest" />
        {CATEGORIES.map((item) => (
          <button key={item.id} type="button" className={cls('chip', category === item.id && 'on')} onClick={() => setCategory(item.id)}>
            {item.label}
          </button>
        ))}
        <select value={season} onChange={(event) => setSeason(event.target.value as Season | 'any')}>
          <option value="any">Any season</option>
          <option value="cool">Cool</option>
          <option value="warm">Warm</option>
          <option value="all">All season</option>
        </select>
        <select value={sun} onChange={(event) => setSun(event.target.value as Sun | 'all')}>
          <option value="all">Any sun</option>
          <option value="full">Full sun</option>
          <option value="partial">Partial</option>
          <option value="shade">Shade</option>
        </select>
        <select value={frost} onChange={(event) => setFrost(event.target.value as Frost | 'all')}>
          <option value="all">Any frost tolerance</option>
          <option value="hardy">Hardy</option>
          <option value="half-hardy">Half-hardy</option>
          <option value="tender">Tender</option>
        </select>
        <button type="button" className={cls('chip', favoritesOnly && 'on')} onClick={() => setFavoritesOnly((value) => !value)}>Favorites</button>
        <button type="button" className={cls('chip', seededOnly && 'on')} onClick={() => setSeededOnly((value) => !value)}>In seed box</button>
      </div>
      {filtered.length === 0 && <p className="muted">No plants match those filters.</p>}
      <div className="plant-grid">
        {filtered.map((plant) => (
          <button key={plant.id} type="button" className="plant-card" onClick={() => setView({ name: 'plant', plantId: plant.id })}>
            <span className="plant-swatch" style={{ background: plant.color }}>{plant.emoji}</span>
            <span>
              <strong>{plant.name}</strong>
              <small>{capitalize(plant.category)} · {spacingText(plant)} · {plant.days} days</small>
            </span>
            {state.favoritePlantIds.includes(plant.id) && <span className="star" aria-label="Favorite">★</span>}
          </button>
        ))}
      </div>
      {creating && <PlantForm plant={null} onClose={() => setCreating(false)} />}
    </div>
  )
}

function PlantDetail({ plant }: { plant: Plant }) {
  const { state, dispatch, setView, plants, varietiesOf, armAndOpen } = useKelp()
  const [addingVariety, setAddingVariety] = useState(false)
  const [editing, setEditing] = useState(false)
  const [addingSeed, setAddingSeed] = useState(false)
  const varieties = varietiesOf(plant.id)
  const groups = groupByTag(varieties)
  const year = new Date().getFullYear()
  const windows = plantWindows(plant, year, state.settings)
  const related = (kind: 'companion' | 'antagonist') =>
    plants.filter((other) => relationship(plant, other) === kind).sort((a, b) => a.name.localeCompare(b.name))
  const packets = state.seeds.filter((seed) => seed.plantId === plant.id)
  const favorite = state.favoritePlantIds.includes(plant.id)

  return (
    <div className="page detail-page">
      <header className="page-head">
        <div className="identity">
          <button type="button" className="btn ghost" onClick={() => setView({ name: 'plants' })}>Library</button>
          <span className="plant-swatch lg" style={{ background: plant.color }}>{plant.emoji}</span>
          <div>
            <p className="kicker">{capitalize(plant.category)}{plant.custom ? ' · custom' : ''}</p>
            <h1>{plant.name}</h1>
            <p className="lede">{plant.summary}</p>
          </div>
        </div>
        <div className="head-actions">
          <button type="button" className="btn" onClick={() => dispatch({ type: 'toggle-favorite', plantId: plant.id })}>
            {favorite ? '★ Favorited' : '☆ Favorite'}
          </button>
          <button type="button" className="btn" onClick={() => setAddingSeed(true)}>Add to seed box</button>
          <button type="button" className="btn primary" onClick={() => armAndOpen(plant.id)}>Place in a bed</button>
        </div>
      </header>
      <div className="detail-grid">
        <div>
          <dl className="stats">
            <div><dt>Sun</dt><dd>{plant.sun}</dd></div>
            <div><dt>Water</dt><dd>{plant.water}</dd></div>
            <div><dt>Spacing</dt><dd>{spacingText(plant)}</dd></div>
            <div><dt>Row spacing</dt><dd>{plant.rowSpacingIn} in</dd></div>
            <div><dt>Days</dt><dd>{plant.days} from {plant.daysFrom}</dd></div>
            <div><dt>Season</dt><dd>{plant.season}</dd></div>
            <div><dt>Frost</dt><dd>{plant.frost}</dd></div>
            <div><dt>Height</dt><dd>{heightText(plant.heightFt, state.settings.unit)}</dd></div>
            <div><dt>Sow depth</dt><dd>{depthText(plant.depthIn, state.settings.unit)}</dd></div>
            <div><dt>Germinates</dt><dd>{plant.germDays} days · {tempRange(plant.germTempF, state.settings.unit)}</dd></div>
          </dl>
          <section>
            <h2>Care</h2>
            <p>{plant.care}</p>
          </section>
          <section>
            <h2>This year's windows</h2>
            <p className="muted">Based on your frost dates. Days to maturity follow the usual seed-packet count: from transplant if you start it inside, otherwise from sowing.</p>
            {windows.length === 0 && <p className="muted">No standard window is set. Add one by editing a custom plant, or use the dates on your packet.</p>}
            <ul className="window-list">
              {windows.map((item) => (
                <li key={`${item.kind}-${item.label}-${item.start.toISOString()}`}>
                  <span className={`dot ${item.kind}`} />
                  <strong>{item.label}</strong>
                  <span>{formatRange(item.start, item.end)}</span>
                </li>
              ))}
            </ul>
          </section>
          <div className="triple">
            <section>
              <h2>Pests</h2>
              <ul>{plant.pests.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
            <section>
              <h2>Diseases</h2>
              <ul>{plant.diseases.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
            <section>
              <h2>Beneficials</h2>
              <ul>{plant.beneficials.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          </div>
        </div>
        <div>
          <section>
            <h2>Companions</h2>
            <p className="muted">Traditional pairings gardeners use. Results still depend on weather, spacing, and soil.</p>
            <div className="link-row">
              {related('companion').map((other) => (
                <button key={other.id} type="button" onClick={() => setView({ name: 'plant', plantId: other.id })}>{other.emoji} {other.name}</button>
              ))}
              {related('companion').length === 0 && <p className="muted">None listed.</p>}
            </div>
          </section>
          <section>
            <h2>Combative plants</h2>
            <div className="link-row">
              {related('antagonist').map((other) => (
                <button key={other.id} type="button" className="bad" onClick={() => setView({ name: 'plant', plantId: other.id })}>{other.emoji} {other.name}</button>
              ))}
              {related('antagonist').length === 0 && <p className="muted">None listed.</p>}
            </div>
          </section>
          {packets.length > 0 && (
            <section>
              <h2>In your seed box</h2>
              <ul>
                {packets.map((packet) => (
                  <li key={packet.id}>{packet.varietyName || plant.name} · {packet.year} · {packet.fullness}</li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <div className="section-head">
              <h2>Varieties</h2>
              <button type="button" className="btn slim" onClick={() => setAddingVariety(true)}>Add variety</button>
            </div>
            {groups.map((group) => (
              <details key={group.tag} open>
                <summary>{capitalize(group.tag)}</summary>
                <ul className="variety-list">
                  {group.items.map((variety) => {
                    const extra = (state.extraVarieties[plant.id] ?? []).some((item) => item.id === variety.id)
                    const customVariety = Boolean(plant.custom)
                    return (
                      <li key={variety.id}>
                        <div>
                          <strong>{variety.name}</strong>
                          {variety.days ? <small> · {variety.days} days</small> : null}
                          <p>{variety.blurb}</p>
                        </div>
                        {(extra || customVariety) && (
                          <button type="button" className="btn ghost slim" onClick={() => dispatch({ type: 'delete-variety', plantId: plant.id, varietyId: variety.id })}>
                            Remove
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </details>
            ))}
          </section>
          {plant.custom && (
            <div className="head-actions">
              <button type="button" className="btn" onClick={() => setEditing(true)}>Edit plant</button>
              <button
                type="button"
                className="btn danger"
                onClick={() => {
                  if (window.confirm(`Delete ${plant.name}? Beds that use it will show a removed plant.`)) {
                    dispatch({ type: 'delete-plant', id: plant.id })
                    setView({ name: 'plants' })
                  }
                }}
              >
                Delete plant
              </button>
            </div>
          )}
        </div>
      </div>
      {addingVariety && <VarietyForm plant={plant} onClose={() => setAddingVariety(false)} />}
      {editing && <PlantForm plant={plant} onClose={() => setEditing(false)} />}
      {addingSeed && <SeedQuick plant={plant} onClose={() => setAddingSeed(false)} />}
    </div>
  )
}

function groupByTag(varieties: Variety[]): { tag: string; items: Variety[] }[] {
  const groups = new Map<string, Variety[]>()
  for (const variety of varieties) {
    const tag = variety.tags[0] || 'general'
    groups.set(tag, [...(groups.get(tag) ?? []), variety])
  }
  return [...groups.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([tag, items]) => ({ tag, items: items.sort((a, b) => a.name.localeCompare(b.name)) }))
}

function VarietyForm({ plant, onClose }: { plant: Plant; onClose: () => void }) {
  const { dispatch } = useKelp()
  const [name, setName] = useState('')
  const [days, setDays] = useState('')
  const [tags, setTags] = useState('')
  const [blurb, setBlurb] = useState('')

  return (
    <Dialog title={`Variety of ${plant.name}`} onClose={onClose}>
      <label className="field"><span>Name</span><input value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label className="field"><span>Days to maturity</span><input value={days} onChange={(event) => setDays(event.target.value)} placeholder="Optional" /></label>
      <label className="field"><span>Tags</span><input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="heirloom, cherry" /></label>
      <label className="field"><span>Note</span><textarea rows={3} value={blurb} onChange={(event) => setBlurb(event.target.value)} /></label>
      <div className="modal-actions">
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            if (!name.trim()) return
            dispatch({
              type: 'add-variety',
              plantId: plant.id,
              variety: {
                id: `${plant.id}:${slug(name)}-${uid().slice(0, 4)}`,
                name: name.trim(),
                days: Number(days) || undefined,
                tags: tags.split(',').map((tag) => tag.trim()).filter(Boolean),
                blurb: blurb.trim() || 'Added by you.',
              },
            })
            onClose()
          }}
        >
          Save variety
        </button>
      </div>
    </Dialog>
  )
}

function SeedQuick({ plant, onClose }: { plant: Plant; onClose: () => void }) {
  const { dispatch, varietiesOf } = useKelp()
  const [varietyName, setVarietyName] = useState(varietiesOf(plant.id)[0]?.name ?? '')
  const [brand, setBrand] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())
  const [fullness, setFullness] = useState<'full' | 'half' | 'low' | 'empty'>('full')

  return (
    <Dialog title="Add seeds" onClose={onClose}>
      <label className="field">
        <span>Variety</span>
        <input value={varietyName} onChange={(event) => setVarietyName(event.target.value)} list="variety-names" />
        <datalist id="variety-names">
          {varietiesOf(plant.id).map((variety) => <option key={variety.id} value={variety.name} />)}
        </datalist>
      </label>
      <label className="field"><span>Brand or source</span><input value={brand} onChange={(event) => setBrand(event.target.value)} /></label>
      <div className="split">
        <label className="field"><span>Year</span><input type="number" value={year} onChange={(event) => setYear(Number(event.target.value))} /></label>
        <label className="field">
          <span>Packet</span>
          <select value={fullness} onChange={(event) => setFullness(event.target.value as typeof fullness)}>
            <option value="full">Full</option>
            <option value="half">Half</option>
            <option value="low">Low</option>
            <option value="empty">Empty</option>
          </select>
        </label>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            dispatch({
              type: 'add-seed',
              seed: { id: uid(), plantId: plant.id, varietyName: varietyName.trim(), brand: brand.trim(), year, fullness, notes: '' },
            })
            onClose()
          }}
        >
          Save packet
        </button>
      </div>
    </Dialog>
  )
}

function PlantForm({ plant, onClose }: { plant: Plant | null; onClose: () => void }) {
  const { dispatch, plants } = useKelp()
  const [name, setName] = useState(plant?.name ?? '')
  const [emoji, setEmoji] = useState(plant?.emoji ?? '🌱')
  const [category, setCategory] = useState<Category>(plant?.category ?? 'vegetable')
  const [color, setColor] = useState(plant?.color ?? '#2f6b4f')
  const [summary, setSummary] = useState(plant?.summary ?? '')
  const [care, setCare] = useState(plant?.care ?? '')
  const [perSquare, setPerSquare] = useState(plant?.perSquare ?? 1)
  const [span, setSpan] = useState(plant?.span ?? 1)
  const [days, setDays] = useState(plant?.days ?? 60)
  const [sun, setSun] = useState<Sun>(plant?.sun ?? 'full')
  const [water, setWater] = useState<Water>(plant?.water ?? 'regular')
  const [season, setSeason] = useState<Season>(plant?.season ?? 'warm')
  const [frost, setFrost] = useState<Frost>(plant?.frost ?? 'tender')
  const [companions, setCompanions] = useState<string[]>(plant?.companions ?? [])
  const [antagonists, setAntagonists] = useState<string[]>(plant?.antagonists ?? [])

  function toggle(list: string[], id: string, set: (next: string[]) => void) {
    set(list.includes(id) ? list.filter((item) => item !== id) : [...list, id])
  }

  function save() {
    if (!name.trim()) return
    const next: Plant = {
      id: plant?.id ?? `custom-${uid()}`,
      name: name.trim(),
      emoji: emoji.trim() || '🌱',
      category,
      color,
      summary: summary.trim() || 'A custom plant.',
      sun,
      water,
      perSquare: span > 1 ? 1 : Math.max(1, perSquare),
      span: Math.max(1, span),
      rowSpacingIn: span > 1 ? span * 12 : Math.max(2, Math.round(12 / Math.sqrt(Math.max(1, perSquare)))),
      days: Math.max(1, days),
      daysFrom: 'sow',
      germDays: plant?.germDays ?? '7–14',
      germTempF: plant?.germTempF ?? [60, 75],
      depthIn: plant?.depthIn ?? 0.5,
      heightFt: plant?.heightFt ?? [1, 2],
      season,
      frost,
      harvestWeeks: plant?.harvestWeeks ?? 4,
      companions: companions.filter((id) => !antagonists.includes(id)),
      antagonists,
      pests: plant?.pests ?? [],
      diseases: plant?.diseases ?? [],
      beneficials: plant?.beneficials ?? [],
      care: care.trim() || 'Add your own notes for how you grow this.',
      varieties: plant?.varieties ?? [],
      custom: true,
      indoor: plant?.indoor,
      transplant: plant?.transplant,
      direct: plant?.direct,
      fallWeeksBefore: plant?.fallWeeksBefore,
    }
    dispatch(plant ? { type: 'update-plant', plant: next } : { type: 'add-plant', plant: next })
    onClose()
  }

  const choices = plants.filter((item) => item.id !== plant?.id)

  return (
    <Dialog title={plant ? 'Edit plant' : 'Custom plant'} onClose={onClose} wide>
      <div className="split">
        <label className="field"><span>Name</span><input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="field"><span>Emoji</span><input value={emoji} onChange={(event) => setEmoji(event.target.value)} /></label>
      </div>
      <div className="split">
        <label className="field">
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value as Category)}>
            <option value="vegetable">Vegetable</option>
            <option value="herb">Herb</option>
            <option value="fruit">Fruit</option>
            <option value="flower">Flower</option>
          </select>
        </label>
        <label className="field"><span>Color</span><input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label>
      </div>
      <div className="split">
        <label className="field"><span>Per square</span><input type="number" min={1} value={perSquare} onChange={(event) => setPerSquare(Number(event.target.value))} /></label>
        <label className="field"><span>Block size (ft)</span><input type="number" min={1} max={4} value={span} onChange={(event) => setSpan(Number(event.target.value))} /></label>
        <label className="field"><span>Days</span><input type="number" min={1} value={days} onChange={(event) => setDays(Number(event.target.value))} /></label>
      </div>
      <div className="split">
        <label className="field">
          <span>Sun</span>
          <select value={sun} onChange={(event) => setSun(event.target.value as Sun)}>
            <option value="full">Full</option>
            <option value="partial">Partial</option>
            <option value="shade">Shade</option>
          </select>
        </label>
        <label className="field">
          <span>Water</span>
          <select value={water} onChange={(event) => setWater(event.target.value as Water)}>
            <option value="low">Low</option>
            <option value="moderate">Moderate</option>
            <option value="regular">Regular</option>
          </select>
        </label>
        <label className="field">
          <span>Season</span>
          <select value={season} onChange={(event) => setSeason(event.target.value as Season)}>
            <option value="cool">Cool</option>
            <option value="warm">Warm</option>
            <option value="all">All season</option>
          </select>
        </label>
        <label className="field">
          <span>Frost</span>
          <select value={frost} onChange={(event) => setFrost(event.target.value as Frost)}>
            <option value="hardy">Hardy</option>
            <option value="half-hardy">Half-hardy</option>
            <option value="tender">Tender</option>
          </select>
        </label>
      </div>
      <label className="field"><span>Summary</span><textarea rows={2} value={summary} onChange={(event) => setSummary(event.target.value)} /></label>
      <label className="field"><span>Care</span><textarea rows={3} value={care} onChange={(event) => setCare(event.target.value)} /></label>
      <div className="split">
        <fieldset>
          <legend>Companions</legend>
          <div className="check-list">
            {choices.map((item) => (
              <label key={item.id}><input type="checkbox" checked={companions.includes(item.id)} onChange={() => toggle(companions, item.id, setCompanions)} /> {item.name}</label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Combative</legend>
          <div className="check-list">
            {choices.map((item) => (
              <label key={item.id}><input type="checkbox" checked={antagonists.includes(item.id)} onChange={() => toggle(antagonists, item.id, setAntagonists)} /> {item.name}</label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={save}>Save plant</button>
      </div>
    </Dialog>
  )
}
