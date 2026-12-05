export type Category = 'vegetable' | 'herb' | 'fruit' | 'flower'
export type Sun = 'full' | 'partial' | 'shade'
export type Water = 'low' | 'moderate' | 'regular'
export type Season = 'cool' | 'warm' | 'all'
export type Frost = 'hardy' | 'half-hardy' | 'tender'
export type GardenShape = 'rectangle' | 'round' | 'oval' | 'rows' | 'tower'
export type Surface = 'soil' | 'compost' | 'mulch' | 'sand'
export type Status = 'planned' | 'sown' | 'growing' | 'harvesting' | 'finished'
export type Unit = 'ft' | 'm'
export type Facing = 0 | 90 | 180 | 270
export type Fullness = 'full' | 'half' | 'low' | 'empty'

export interface Variety {
  id: string
  name: string
  days?: number
  tags: string[]
  blurb: string
}

export interface Plant {
  id: string
  name: string
  emoji: string
  category: Category
  color: string
  summary: string
  sun: Sun
  water: Water
  perSquare: number
  span: number
  rowSpacingIn: number
  days: number
  daysFrom: 'sow' | 'transplant'
  germDays: string
  germTempF: [number, number]
  depthIn: number
  heightFt: [number, number]
  season: Season
  frost: Frost
  /** Weeks relative to last spring frost. Negative means before. */
  indoor?: [number, number]
  transplant?: [number, number]
  direct?: [number, number]
  /** Weeks before first fall frost, earliest to latest. */
  fallWeeksBefore?: [number, number]
  harvestWeeks: number
  companions: string[]
  antagonists: string[]
  pests: string[]
  diseases: string[]
  beneficials: string[]
  care: string
  varieties: Variety[]
  custom?: boolean
}

export interface Placement {
  id: string
  plantId: string
  varietyId?: string
  row: number
  col: number
  offsetIn?: number
  quantity: number
  note: string
  plantedOn?: string
  status: Status
}

export interface Garden {
  id: string
  name: string
  shape: GardenShape
  cols: number
  rows: number
  lengthIn: number
  surface: Surface
  facing: Facing
  notes: string
  placements: Placement[]
  createdAt: string
}

export interface YardItem {
  gardenId: string
  x: number
  y: number
  rotation: Facing
}

export interface Yard {
  widthFt: number
  heightFt: number
  items: YardItem[]
}

export interface SeedPacket {
  id: string
  plantId: string
  varietyName: string
  brand: string
  year: number
  fullness: Fullness
  notes: string
}

export interface Task {
  id: string
  title: string
  notes: string
  due?: string
  gardenId?: string
  plantId?: string
  done: boolean
  createdAt: string
}

export interface Note {
  id: string
  title: string
  body: string
  date: string
  gardenId?: string
  plantId?: string
}

export interface Settings {
  unit: Unit
  zone: string
  locationLabel: string
  lastFrost: string
  firstFrost: string
  locationSet: boolean
}

export interface AppState {
  version: 1
  gardens: Garden[]
  yard: Yard
  customPlants: Plant[]
  extraVarieties: Record<string, Variety[]>
  favoritePlantIds: string[]
  seeds: SeedPacket[]
  tasks: Task[]
  notes: Note[]
  settings: Settings
}

export type View =
  | { name: 'yard' }
  | { name: 'garden'; gardenId: string }
  | { name: 'plants' }
  | { name: 'plant'; plantId: string }
  | { name: 'calendar' }
  | { name: 'seeds' }
  | { name: 'tasks' }
