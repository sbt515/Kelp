import { useMemo, useState } from 'react'
import { formatPretty, formatRange, isoDate, monthBounds, overlaps, placementHarvest, plantWindows, yearFraction } from '../lib/calendar'
import { cls, todayISO, uid } from '../lib/format'
import { useKelp } from '../state/store'
import type { Plant } from '../types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function CalendarScreen() {
  const { state, plants, plantMap, dispatch, toast } = useKelp()
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth())
  const [showAll, setShowAll] = useState(false)
  const plantedIds = useMemo(() => new Set(state.gardens.flatMap((garden) => garden.placements.map((placement) => placement.plantId))), [state.gardens])
  const shown = plants.filter((plant) => showAll || plantedIds.size === 0 || plantedIds.has(plant.id)).sort((a, b) => a.name.localeCompare(b.name))
  const [monthStart, monthEnd] = monthBounds(year, month)

  const agenda = shown.flatMap((plant) =>
    plantWindows(plant, year, state.settings)
      .filter((window) => overlaps(window.start, window.end, monthStart, monthEnd))
      .map((window) => ({ plant, window })),
  )

  const harvests = state.gardens.flatMap((garden) =>
    garden.placements.flatMap((placement) => {
      if (!placement.plantedOn || placement.status === 'finished') return []
      const plant = plantMap.get(placement.plantId)
      if (!plant) return []
      const range = placementHarvest(plant, placement.plantedOn)
      if (!range || !overlaps(range.start, range.end, monthStart, monthEnd)) return []
      return [{ plant, gardenName: garden.name, range, placementId: placement.id }]
    }),
  )

  const upcoming = useMemo(() => {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    const items: { plant: Plant; label: string; start: Date; end: Date }[] = []
    for (const plant of shown) {
      for (const offset of [0, 1]) {
        for (const window of plantWindows(plant, year + offset, state.settings)) {
          if (window.end >= start) items.push({ plant, label: window.label, start: window.start, end: window.end })
        }
      }
    }
    return items.sort((a, b) => a.start.getTime() - b.start.getTime()).slice(0, 8)
  }, [shown, year, state.settings])

  function addTask(title: string, due: Date, plantId: string) {
    const dueIso = isoDate(due < new Date() ? new Date() : due)
    dispatch({
      type: 'add-task',
      task: {
        id: uid(),
        title,
        notes: '',
        due: dueIso,
        plantId,
        done: false,
        createdAt: new Date().toISOString(),
      },
    })
    toast('Added to Tasks')
  }

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">Last frost {state.settings.lastFrost} · first frost {state.settings.firstFrost}</p>
          <h1>Calendar</h1>
        </div>
        <div className="head-actions">
          <button type="button" className="btn" onClick={() => setYear((value) => value - 1)}>{year - 1}</button>
          <strong>{year}</strong>
          <button type="button" className="btn" onClick={() => setYear((value) => value + 1)}>{year + 1}</button>
          <button type="button" className={cls('chip', showAll && 'on')} onClick={() => setShowAll((value) => !value)}>
            {showAll ? 'Whole library' : 'Plants in my beds'}
          </button>
        </div>
      </header>
      <p className="muted banner-note">These are typical windows around your frost dates, not a forecast. A cold spring or a hot spell should move them.</p>
      <div className="month-row">
        {MONTHS.map((label, index) => (
          <button key={label} type="button" className={cls(index === month && 'on')} onClick={() => setMonth(index)}>
            {label}
          </button>
        ))}
      </div>
      <div className="cal-layout">
        <div className="timeline">
          <div className="lane head">
            <span />
            <span className="year-bar">
              {MONTHS.map((label) => <i key={label}>{label}</i>)}
            </span>
          </div>
          {shown.map((plant) => (
            <div className="lane" key={plant.id}>
              <span className="lane-name">{plant.emoji} {plant.name}</span>
              <span className="year-bar">
                {plantWindows(plant, year, state.settings).map((window) => {
                  const left = clamp(yearFraction(window.start, year) * 100, 0, 100)
                  const right = clamp(yearFraction(window.end, year) * 100, 0, 100)
                  if (right <= 0 || left >= 100) return null
                  return (
                    <i
                      key={`${window.kind}-${window.label}-${window.start.toISOString()}`}
                      className={`bar ${window.kind}`}
                      style={{ left: `${left}%`, width: `${Math.max(0.8, right - left)}%` }}
                      title={`${window.label}: ${formatRange(window.start, window.end)}`}
                    />
                  )
                })}
              </span>
            </div>
          ))}
          <div className="legend bars">
            <span><i className="bar indoor" /> Start indoors</span>
            <span><i className="bar transplant" /> Transplant</span>
            <span><i className="bar direct" /> Direct sow</span>
            <span><i className="bar fall" /> Fall sow</span>
            <span><i className="bar harvest" /> Harvest</span>
          </div>
        </div>
        <aside className="agenda">
          <h2>{MONTHS[month]} {year}</h2>
          {agenda.length === 0 && harvests.length === 0 && <p className="muted">Nothing opens this month for the plants you're showing.</p>}
          {agenda.map(({ plant, window }) => (
            <article key={`${plant.id}-${window.label}-${window.start.toISOString()}`}>
              <header>
                <strong>{window.label}</strong>
                <span>{plant.emoji} {plant.name}</span>
              </header>
              <p>{formatRange(window.start, window.end)}</p>
              <button type="button" className="btn slim" onClick={() => addTask(`${window.label}: ${plant.name}`, window.start, plant.id)}>
                Add task
              </button>
            </article>
          ))}
          {harvests.map((item) => (
            <article key={item.placementId}>
              <header>
                <strong>Harvest</strong>
                <span>{item.plant.emoji} {item.plant.name}</span>
              </header>
              <p>{formatRange(item.range.start, item.range.end)} · {item.gardenName}, from the date you recorded.</p>
              <button type="button" className="btn slim" onClick={() => addTask(`Harvest ${item.plant.name}`, item.range.start, item.plant.id)}>
                Add task
              </button>
            </article>
          ))}
          <h2>Coming up</h2>
          {upcoming.length === 0 && <p className="muted">No later windows in this view.</p>}
          <ul className="upcoming">
            {upcoming.map((item) => (
              <li key={`${item.plant.id}-${item.label}-${item.start.toISOString()}`}>
                <span>{formatPretty(item.start)}</span>
                {item.label}: {item.plant.name}
              </li>
            ))}
          </ul>
          <p className="muted tiny">Today is {todayISO()}.</p>
        </aside>
      </div>
    </div>
  )
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
