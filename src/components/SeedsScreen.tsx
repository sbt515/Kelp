import { useMemo, useState } from 'react'
import { cls, uid } from '../lib/format'
import { useKelp } from '../state/store'
import type { Fullness } from '../types'

type SortKey = 'plant' | 'year' | 'brand' | 'fullness'

const FULLNESS: Fullness[] = ['full', 'half', 'low', 'empty']

export function SeedsScreen() {
  const { state, plants, dispatch } = useKelp()
  const [sort, setSort] = useState<SortKey>('plant')
  const [plantId, setPlantId] = useState(plants[0]?.id ?? 'tomato')
  const [varietyName, setVarietyName] = useState('')
  const [brand, setBrand] = useState('')
  const [year, setYear] = useState(new Date().getFullYear())
  const [fullness, setFullness] = useState<Fullness>('full')
  const [notes, setNotes] = useState('')

  const rows = useMemo(() => {
    const decorated = state.seeds.map((seed) => ({
      seed,
      plantName: plants.find((plant) => plant.id === seed.plantId)?.name ?? 'Removed plant',
    }))
    decorated.sort((a, b) => {
      if (sort === 'year') return b.seed.year - a.seed.year || a.plantName.localeCompare(b.plantName)
      if (sort === 'brand') return a.seed.brand.localeCompare(b.seed.brand) || a.plantName.localeCompare(b.plantName)
      if (sort === 'fullness') return FULLNESS.indexOf(a.seed.fullness) - FULLNESS.indexOf(b.seed.fullness)
      return a.plantName.localeCompare(b.plantName) || a.seed.varietyName.localeCompare(b.seed.varietyName)
    })
    return decorated
  }, [state.seeds, plants, sort])

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{state.seeds.length} packets</p>
          <h1>Seed box</h1>
        </div>
        <label className="field inline">
          <span>Sort</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
            <option value="plant">Plant</option>
            <option value="year">Year</option>
            <option value="brand">Brand</option>
            <option value="fullness">How full</option>
          </select>
        </label>
      </header>
      <form
        className="seed-form"
        onSubmit={(event) => {
          event.preventDefault()
          dispatch({
            type: 'add-seed',
            seed: {
              id: uid(),
              plantId,
              varietyName: varietyName.trim(),
              brand: brand.trim(),
              year,
              fullness,
              notes: notes.trim(),
            },
          })
          setVarietyName('')
          setBrand('')
          setNotes('')
        }}
      >
        <label className="field">
          <span>Plant</span>
          <select value={plantId} onChange={(event) => setPlantId(event.target.value)}>
            {plants.map((plant) => (
              <option key={plant.id} value={plant.id}>{plant.name}</option>
            ))}
          </select>
        </label>
        <label className="field"><span>Variety</span><input value={varietyName} onChange={(event) => setVarietyName(event.target.value)} /></label>
        <label className="field"><span>Brand</span><input value={brand} onChange={(event) => setBrand(event.target.value)} /></label>
        <label className="field"><span>Year</span><input type="number" value={year} onChange={(event) => setYear(Number(event.target.value))} /></label>
        <label className="field">
          <span>Packet</span>
          <select value={fullness} onChange={(event) => setFullness(event.target.value as Fullness)}>
            {FULLNESS.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label className="field"><span>Notes</span><input value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
        <button type="submit" className="btn primary">Add packet</button>
      </form>
      {rows.length === 0 && <p className="muted">Your seed box is empty. Add a packet you actually have.</p>}
      <div className="seed-table">
        {rows.map(({ seed, plantName }) => (
          <article key={seed.id} className={cls('seed-row', seed.fullness === 'low' && 'warn', seed.fullness === 'empty' && 'bad')}>
            <div>
              <strong>{plantName}</strong>
              <span>{seed.varietyName || 'Variety not named'}</span>
            </div>
            <span>{seed.brand || 'No brand'}</span>
            <span>{seed.year}</span>
            <span className={`meter ${seed.fullness}`}>{seed.fullness}</span>
            <span className="seed-notes">{seed.notes}</span>
            <button type="button" className="btn ghost slim" onClick={() => dispatch({ type: 'delete-seed', id: seed.id })}>Remove</button>
          </article>
        ))}
      </div>
    </div>
  )
}
