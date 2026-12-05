import type { Facing, Garden, Plant, Unit } from '../types'

export function cls(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

export function uid(): string {
  return crypto.randomUUID()
}

export function inkFor(hex: string): string {
  const n = Number.parseInt(hex.replace('#', ''), 16)
  if (Number.isNaN(n)) return '#1b2822'
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  const y = (r * 299 + g * 587 + b * 114) / 1000
  return y > 160 ? '#1b2822' : '#fffaf3'
}

export function toFeet(value: number, unit: Unit): number {
  return unit === 'm' ? value / 0.3048 : value
}

export function fromFeet(feet: number, unit: Unit): number {
  return unit === 'm' ? feet * 0.3048 : feet
}

export function lengthText(feet: number, unit: Unit): string {
  if (unit === 'm') {
    const meters = feet * 0.3048
    const digits = meters >= 10 ? 1 : 2
    return `${trimNum(meters, digits)} m`
  }
  return `${trimNum(feet, Number.isInteger(feet) ? 0 : 1)} ft`
}

export function areaText(squareFeet: number, unit: Unit): string {
  if (unit === 'm') return `${trimNum(squareFeet * 0.092903, squareFeet * 0.092903 >= 10 ? 1 : 2)} m²`
  return `${trimNum(squareFeet, Number.isInteger(squareFeet) ? 0 : 1)} sq ft`
}

function trimNum(value: number, digits: number): string {
  return value.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')
}

export function spacingText(plant: Plant): string {
  if (plant.span > 1) return `${plant.span}×${plant.span} ft`
  if (plant.perSquare === 1) return '1 per square'
  return `${plant.perSquare} per square`
}

export function depthText(inches: number, unit: Unit): string {
  if (unit === 'm') {
    const cm = inches * 2.54
    return cm < 1 ? `${cm.toFixed(1)} cm` : `${Math.round(cm)} cm`
  }
  if (inches === 0.25) return '1/4 in'
  if (inches === 0.5) return '1/2 in'
  if (inches === 0.75) return '3/4 in'
  return `${trimNum(inches, 1)} in`
}

export function heightText(range: [number, number], unit: Unit): string {
  const one = (feet: number) => lengthText(feet, unit)
  if (range[0] === range[1]) return one(range[0])
  return `${one(range[0])} – ${one(range[1])}`
}

export function tempText(fahrenheit: number, unit: Unit): string {
  if (unit === 'm') return `${Math.round(((fahrenheit - 32) * 5) / 9)}°C`
  return `${fahrenheit}°F`
}

export function tempRange(range: [number, number], unit: Unit): string {
  return `${tempText(range[0], unit)}–${tempText(range[1], unit)}`
}

export function bedSizeText(garden: Garden, unit: Unit): string {
  if (garden.shape === 'rows') {
    return `${garden.rows} rows · ${lengthText(garden.lengthIn / 12, unit)}`
  }
  if (garden.shape === 'tower') return `${garden.rows} levels · ${garden.cols} pockets`
  if (garden.shape === 'round') return `${lengthText(garden.cols, unit)} across`
  return `${lengthText(garden.cols, unit)} × ${lengthText(garden.rows, unit)}`
}

export function edgeDirection(edge: 'top' | 'right' | 'bottom' | 'left', facing: Facing): string {
  const base = { top: 0, right: 1, bottom: 2, left: 3 }[edge]
  return ['N', 'E', 'S', 'W'][(base + facing / 90) % 4]
}

export function capitalize(value: string): string {
  if (!value) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function todayISO(): string {
  const now = new Date()
  const m = `${now.getMonth() + 1}`.padStart(2, '0')
  const d = `${now.getDate()}`.padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}

export function shiftISO(days: number): string {
  const now = new Date()
  now.setDate(now.getDate() + days)
  const m = `${now.getMonth() + 1}`.padStart(2, '0')
  const d = `${now.getDate()}`.padStart(2, '0')
  return `${now.getFullYear()}-${m}-${d}`
}
