import { useMemo, useState } from 'react'
import { useKelp } from '../state/store'
import { cls } from '../lib/format'
import type { Category } from '../types'

const GROUPS: { id: Category; label: string }[] = [
  { id: 'vegetable', label: 'Vegetables' },
  { id: 'herb', label: 'Herbs' },
  { id: 'fruit', label: 'Fruit' },
  { id: 'flower', label: 'Flowers' },
]

export function Palette({ armedId, onArm }: { armedId: string | null; onArm: (id: string | null) => void }) {
  const { plants, state } = useKelp()
  const [query, setQuery] = useState('')
  const favorites = useMemo(
    () => plants.filter((plant) => state.favoritePlantIds.includes(plant.id)),
    [plants, state.favoritePlantIds],
  )
  const needle = query.trim().toLowerCase()
  const match = (name: string, extra: string[]) => {
    if (!needle) return true
    const hay = [name, ...extra].join(' ').toLowerCase()
    return needle.split(/\s+/).every((part) => hay.includes(part))
  }

  const renderPlant = (plantId: string) => {
    const plant = plants.find((item) => item.id === plantId)
    if (!plant || !match(plant.name, [plant.category])) return null
    return (
      <button
        key={plant.id}
        type="button"
        className={cls('swatch', armedId === plant.id && 'armed')}
        draggable
        onDragStart={(event) => {
          event.dataTransfer.setData('text/plain', plant.id)
          event.dataTransfer.effectAllowed = 'copy'
          onArm(plant.id)
        }}
        onClick={() => onArm(armedId === plant.id ? null : plant.id)}
      >
        <span className="swatch-face" style={{ background: plant.color }}>
          {plant.emoji}
        </span>
        <span>
          <strong>{plant.name}</strong>
          <small>{plant.span > 1 ? `${plant.span}×${plant.span} ft` : `${plant.perSquare} / sq`}</small>
        </span>
      </button>
    )
  }

  return (
    <aside className="palette">
      <label className="search">
        <span className="sr">Search plants</span>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search plants" />
      </label>
      {armedId && (
        <button type="button" className="btn ghost slim" onClick={() => onArm(null)}>
          Stop planting
        </button>
      )}
      <div className="palette-scroll">
        {favorites.length > 0 && (
          <section>
            <h3>Favorites</h3>
            {favorites.map((plant) => renderPlant(plant.id))}
          </section>
        )}
        {GROUPS.map((group) => (
          <section key={group.id}>
            <h3>{group.label}</h3>
            {plants.filter((plant) => plant.category === group.id).map((plant) => renderPlant(plant.id))}
          </section>
        ))}
      </div>
    </aside>
  )
}
