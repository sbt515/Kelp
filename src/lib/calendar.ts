import type { Plant, Settings } from '../types'

export type WindowKind = 'indoor' | 'transplant' | 'direct' | 'fall' | 'harvest'

export interface WindowRange {
  kind: WindowKind
  start: Date
  end: Date
  label: string
}

export function parseMonthDay(year: number, monthDay: string): Date {
  const [month, day] = monthDay.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  next.setDate(next.getDate() + days)
  return next
}

export function isoDate(date: Date): string {
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function formatPretty(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function formatRange(start: Date, end: Date): string {
  const same = start.getMonth() === end.getMonth() && start.getDate() === end.getDate()
  if (same) return formatPretty(start)
  return `${formatPretty(start)} – ${formatPretty(end)}`
}

function weekWindow(anchor: Date, weeks: [number, number]): [Date, Date] {
  const start = addDays(anchor, weeks[0] * 7)
  const end = addDays(anchor, weeks[1] * 7)
  return start <= end ? [start, end] : [end, start]
}

export function plantWindows(plant: Plant, year: number, settings: Pick<Settings, 'lastFrost' | 'firstFrost'>): WindowRange[] {
  const last = parseMonthDay(year, settings.lastFrost)
  const first = parseMonthDay(year, settings.firstFrost)
  const windows: WindowRange[] = []

  if (plant.indoor) {
    const [start, end] = weekWindow(last, plant.indoor)
    windows.push({ kind: 'indoor', start, end, label: 'Start indoors' })
  }
  if (plant.transplant) {
    const [start, end] = weekWindow(last, plant.transplant)
    windows.push({ kind: 'transplant', start, end, label: 'Transplant' })
  }
  if (plant.direct) {
    const [start, end] = weekWindow(last, plant.direct)
    windows.push({ kind: 'direct', start, end, label: 'Direct sow' })
  }
  if (plant.fallWeeksBefore) {
    const early = addDays(first, -plant.fallWeeksBefore[0] * 7)
    const late = addDays(first, -plant.fallWeeksBefore[1] * 7)
    const [start, end] = early <= late ? [early, late] : [late, early]
    windows.push({ kind: 'fall', start, end, label: 'Fall sow' })
    const harvestStart = addDays(start, plant.days)
    windows.push({
      kind: 'harvest',
      start: harvestStart,
      end: addDays(harvestStart, plant.harvestWeeks * 7),
      label: 'Fall harvest',
    })
  }

  const outdoor =
    plant.daysFrom === 'transplant' && plant.transplant
      ? weekWindow(last, plant.transplant)[0]
      : plant.direct
        ? weekWindow(last, plant.direct)[0]
        : plant.transplant
          ? weekWindow(last, plant.transplant)[0]
          : undefined

  if (outdoor) {
    const start = addDays(outdoor, plant.days)
    windows.push({
      kind: 'harvest',
      start,
      end: addDays(start, plant.harvestWeeks * 7),
      label: 'Harvest',
    })
  }

  return windows
}

export function overlaps(start: Date, end: Date, otherStart: Date, otherEnd: Date): boolean {
  return start <= otherEnd && otherStart <= end
}

export function monthBounds(year: number, monthIndex: number): [Date, Date] {
  return [new Date(year, monthIndex, 1), new Date(year, monthIndex + 1, 0)]
}

export function placementHarvest(plant: Plant, plantedOn: string): { start: Date; end: Date } | null {
  const [year, month, day] = plantedOn.split('-').map(Number)
  if (!year || !month || !day) return null
  const start = addDays(new Date(year, month - 1, day), plant.days)
  return { start, end: addDays(start, Math.max(1, plant.harvestWeeks) * 7) }
}

export function yearFraction(date: Date, year: number): number {
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year + 1, 0, 1).getTime()
  return (date.getTime() - start) / (end - start)
}
