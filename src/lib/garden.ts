import type { Facing, Garden, Placement, Plant, Status, Yard } from '../types'
import { uid } from './format'

export interface Cell {
  row: number
  col: number
}

export interface ClipboardItem {
  plantId: string
  varietyId?: string
  row: number
  col: number
  quantity: number
  note: string
  status: Status
}

export type EditResult = { ok: true; placements: Placement[] } | { ok: false; reason: string }
export type GardenResult = { ok: true; garden: Garden } | { ok: false; reason: string }

export interface NeighborHit {
  placementId: string
  otherId: string
  kind: 'companion' | 'antagonist'
}

export interface SummaryLine {
  plantId: string
  varietyId?: string
  plants: number
  squares: number
}

export interface Summary {
  area: number
  plantedSquares: number
  emptySquares: number
  lines: SummaryLine[]
  conflicts: number
}

export function cellKey(row: number, col: number): string {
  return `${row}:${col}`
}

export function isGrid(garden: Garden): boolean {
  return garden.shape === 'rectangle' || garden.shape === 'round' || garden.shape === 'oval'
}

export function footprint(row: number, col: number, span: number): Cell[] {
  const cells: Cell[] = []
  const size = Math.max(1, span)
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) cells.push({ row: row + r, col: col + c })
  }
  return cells
}

export function inBounds(garden: Garden, row: number, col: number): boolean {
  return row >= 0 && col >= 0 && row < garden.rows && col < garden.cols
}

export function cellInShape(garden: Garden, row: number, col: number): boolean {
  if (!inBounds(garden, row, col)) return false
  if (garden.shape !== 'round' && garden.shape !== 'oval') return true
  const x = ((col + 0.5) / garden.cols) * 2 - 1
  const y = ((row + 0.5) / garden.rows) * 2 - 1
  return x * x + y * y <= 1
}

export function plantableCells(garden: Garden): Cell[] {
  const cells: Cell[] = []
  for (let row = 0; row < garden.rows; row++) {
    for (let col = 0; col < garden.cols; col++) {
      if (cellInShape(garden, row, col)) cells.push({ row, col })
    }
  }
  return cells
}

export function spanOf(plant: Plant | undefined): number {
  return Math.max(1, plant?.span ?? 1)
}

export function occupiedCells(placement: Placement, garden: Garden, plants: Map<string, Plant>): Cell[] {
  if (!isGrid(garden)) return [{ row: placement.row, col: placement.col }]
  return footprint(placement.row, placement.col, spanOf(plants.get(placement.plantId)))
}

export function relationship(a: Plant, b: Plant): 'companion' | 'antagonist' | 'neutral' {
  if (a.id === b.id) return 'neutral'
  if (a.antagonists.includes(b.id) || b.antagonists.includes(a.id)) return 'antagonist'
  if (a.companions.includes(b.id) || b.companions.includes(a.id)) return 'companion'
  return 'neutral'
}

function cellsOverlap(a: Cell[], b: Cell[]): boolean {
  return a.some((cell) => b.some((other) => cell.row === other.row && cell.col === other.col))
}

function areNeighbors(garden: Garden, a: Placement, b: Placement, plants: Map<string, Plant>): boolean {
  if (garden.shape === 'tower') {
    if (a.row !== b.row) return false
    const distance = Math.abs(a.col - b.col)
    return Math.min(distance, garden.cols - distance) <= 1
  }
  if (garden.shape === 'rows') {
    const left = a.offsetIn ?? 0
    const right = b.offsetIn ?? 0
    if (a.row === b.row) return Math.abs(left - right) <= 18
    if (Math.abs(a.row - b.row) === 1) return Math.abs(left - right) <= 24
    return false
  }
  const aCells = occupiedCells(a, garden, plants)
  const bCells = occupiedCells(b, garden, plants)
  for (const cell of aCells) {
    for (const other of bCells) {
      if (Math.abs(cell.row - other.row) <= 1 && Math.abs(cell.col - other.col) <= 1) return true
    }
  }
  return false
}

export function neighborHits(garden: Garden, plants: Map<string, Plant>): NeighborHit[] {
  const hits: NeighborHit[] = []
  const list = garden.placements
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]
      const b = list[j]
      if (!areNeighbors(garden, a, b, plants)) continue
      const plantA = plants.get(a.plantId)
      const plantB = plants.get(b.plantId)
      if (!plantA || !plantB) continue
      const kind = relationship(plantA, plantB)
      if (kind === 'neutral') continue
      hits.push({ placementId: a.id, otherId: b.id, kind })
      hits.push({ placementId: b.id, otherId: a.id, kind })
    }
  }
  return hits
}

export function flagsFor(placementId: string, hits: NeighborHit[]): { companions: string[]; antagonists: string[] } {
  const companions: string[] = []
  const antagonists: string[] = []
  for (const hit of hits) {
    if (hit.placementId !== placementId) continue
    if (hit.kind === 'antagonist') antagonists.push(hit.otherId)
    else companions.push(hit.otherId)
  }
  return { companions, antagonists }
}

function createPlacement(input: {
  plantId: string
  varietyId?: string
  row: number
  col: number
  offsetIn?: number
  quantity: number
  note?: string
  status?: Status
}): Placement {
  return {
    id: uid(),
    plantId: input.plantId,
    varietyId: input.varietyId,
    row: input.row,
    col: input.col,
    offsetIn: input.offsetIn,
    quantity: input.quantity,
    note: input.note ?? '',
    status: input.status ?? 'planned',
  }
}

export function placeOnGrid(
  garden: Garden,
  plants: Map<string, Plant>,
  plant: Plant,
  row: number,
  col: number,
  mode: 'paint' | 'intercrop' | 'fill',
  varietyId?: string,
): EditResult {
  const span = spanOf(plant)
  const cells = footprint(row, col, span)
  if (cells.some((cell) => !cellInShape(garden, cell.row, cell.col))) {
    return { ok: false, reason: 'That plant needs a square that stays inside the bed.' }
  }
  const blocking = garden.placements.filter((placement) =>
    cellsOverlap(cells, occupiedCells(placement, garden, plants)),
  )
  if (blocking.length === 0) {
    return {
      ok: true,
      placements: [
        ...garden.placements,
        createPlacement({
          plantId: plant.id,
          varietyId,
          row,
          col,
          quantity: span > 1 ? 1 : plant.perSquare,
        }),
      ],
    }
  }
  if (mode === 'fill') return { ok: false, reason: 'Occupied' }
  const blockedByLarge = span > 1 || blocking.some((placement) => spanOf(plants.get(placement.plantId)) > 1)
  if (blockedByLarge) return { ok: false, reason: 'A plant is already using that space.' }
  if (mode !== 'intercrop') return { ok: false, reason: 'This square is already planted.' }
  if (blocking.length >= 4) return { ok: false, reason: 'This square already has four crops.' }
  return {
    ok: true,
    placements: [
      ...garden.placements,
      createPlacement({ plantId: plant.id, varietyId, row, col, quantity: 1 }),
    ],
  }
}

export function fillGridRow(
  garden: Garden,
  plants: Map<string, Plant>,
  plant: Plant,
  row: number,
  varietyId?: string,
): EditResult {
  let placements = garden.placements
  let added = 0
  for (let col = 0; col < garden.cols; ) {
    const next = placeOnGrid({ ...garden, placements }, plants, plant, row, col, 'fill', varietyId)
    if (next.ok) {
      placements = next.placements
      added += 1
      col += spanOf(plant)
    } else {
      col += 1
    }
  }
  if (added === 0) return { ok: false, reason: 'This row has no open squares for that plant.' }
  return { ok: true, placements }
}

export function placeOnRow(
  garden: Garden,
  plant: Plant,
  row: number,
  offsetIn: number,
  varietyId?: string,
): EditResult {
  if (row < 0 || row >= garden.rows) return { ok: false, reason: 'That row is outside the bed.' }
  const clamped = Math.max(0, Math.min(garden.lengthIn, Math.round(offsetIn)))
  const clash = garden.placements.some(
    (placement) => placement.row === row && Math.abs((placement.offsetIn ?? 0) - clamped) < 6,
  )
  if (clash) return { ok: false, reason: 'Another plant is already there.' }
  return {
    ok: true,
    placements: [
      ...garden.placements,
      createPlacement({ plantId: plant.id, varietyId, row, col: 0, offsetIn: clamped, quantity: 1 }),
    ],
  }
}

export function fillPlantingRow(garden: Garden, plant: Plant, row: number, varietyId?: string): EditResult {
  if (garden.placements.some((placement) => placement.row === row)) {
    return { ok: false, reason: 'Clear this row first.' }
  }
  const spacing = Math.max(2, plant.rowSpacingIn)
  const count = Math.max(1, Math.floor(garden.lengthIn / spacing))
  const used = count * spacing
  const start = (garden.lengthIn - used) / 2 + spacing / 2
  const placements = [...garden.placements]
  for (let index = 0; index < count; index++) {
    placements.push(
      createPlacement({
        plantId: plant.id,
        varietyId,
        row,
        col: 0,
        offsetIn: Math.round(start + index * spacing),
        quantity: 1,
      }),
    )
  }
  return { ok: true, placements }
}

export function placeInPocket(
  garden: Garden,
  plant: Plant,
  level: number,
  pocket: number,
  mode: 'paint' | 'intercrop',
  varietyId?: string,
): EditResult {
  if (level < 0 || pocket < 0 || level >= garden.rows || pocket >= garden.cols) {
    return { ok: false, reason: 'That pocket is outside the tower.' }
  }
  const blocking = garden.placements.filter((placement) => placement.row === level && placement.col === pocket)
  if (blocking.length === 0) {
    return {
      ok: true,
      placements: [
        ...garden.placements,
        createPlacement({
          plantId: plant.id,
          varietyId,
          row: level,
          col: pocket,
          quantity: plant.span > 1 ? 1 : Math.min(plant.perSquare, 4),
        }),
      ],
    }
  }
  if (mode !== 'intercrop') return { ok: false, reason: 'This pocket is already planted.' }
  if (blocking.length >= 3) return { ok: false, reason: 'This pocket already has three crops.' }
  return {
    ok: true,
    placements: [
      ...garden.placements,
      createPlacement({ plantId: plant.id, varietyId, row: level, col: pocket, quantity: 1 }),
    ],
  }
}

export function removeTouching(garden: Garden, plants: Map<string, Plant>, keys: Set<string>): Placement[] {
  return garden.placements.filter(
    (placement) => !occupiedCells(placement, garden, plants).some((cell) => keys.has(cellKey(cell.row, cell.col))),
  )
}

export function removeIds(garden: Garden, ids: Set<string>): Placement[] {
  return garden.placements.filter((placement) => !ids.has(placement.id))
}

export function copyPlacements(garden: Garden, plants: Map<string, Plant>, keys: Set<string>): ClipboardItem[] {
  const picked = garden.placements.filter((placement) =>
    occupiedCells(placement, garden, plants).some((cell) => keys.has(cellKey(cell.row, cell.col))),
  )
  if (picked.length === 0) return []
  const minRow = Math.min(...picked.map((placement) => placement.row))
  const minCol = Math.min(...picked.map((placement) => placement.col))
  return picked.map((placement) => ({
    plantId: placement.plantId,
    varietyId: placement.varietyId,
    row: placement.row - minRow,
    col: placement.col - minCol,
    quantity: placement.quantity,
    note: placement.note,
    status: placement.status,
  }))
}

export function pastePlacements(
  garden: Garden,
  plants: Map<string, Plant>,
  items: ClipboardItem[],
  atRow: number,
  atCol: number,
): EditResult {
  if (items.length === 0) return { ok: false, reason: 'Copy a square first.' }
  const drafted = items.map((item) => ({ ...item, row: item.row + atRow, col: item.col + atCol }))
  for (const item of drafted) {
    const cells = footprint(item.row, item.col, spanOf(plants.get(item.plantId)))
    if (cells.some((cell) => !cellInShape(garden, cell.row, cell.col))) {
      return { ok: false, reason: 'The paste does not fit inside the bed.' }
    }
  }
  const cover = new Set<string>()
  for (const item of drafted) {
    for (const cell of footprint(item.row, item.col, spanOf(plants.get(item.plantId)))) {
      cover.add(cellKey(cell.row, cell.col))
    }
  }
  const kept = garden.placements.filter(
    (placement) => !occupiedCells(placement, garden, plants).some((cell) => cover.has(cellKey(cell.row, cell.col))),
  )
  const added = drafted.map((item) =>
    createPlacement({
      plantId: item.plantId,
      varietyId: item.varietyId,
      row: item.row,
      col: item.col,
      quantity: item.quantity,
      note: item.note,
      status: item.status,
    }),
  )
  return { ok: true, placements: [...kept, ...added] }
}

export function moveOnGrid(
  garden: Garden,
  plants: Map<string, Plant>,
  placementId: string,
  row: number,
  col: number,
): EditResult {
  const current = garden.placements.find((placement) => placement.id === placementId)
  const plant = current ? plants.get(current.plantId) : undefined
  if (!current || !plant) return { ok: false, reason: 'That plant is gone.' }
  const reduced: Garden = { ...garden, placements: garden.placements.filter((placement) => placement.id !== current.id) }
  const placed = placeOnGrid(reduced, plants, plant, row, col, 'paint', current.varietyId)
  if (!placed.ok) return placed
  const created = placed.placements[placed.placements.length - 1]
  return {
    ok: true,
    placements: placed.placements.map((placement) =>
      placement.id === created.id ? { ...current, row, col } : placement,
    ),
  }
}

function placementsFit(garden: Garden, plants: Map<string, Plant>): boolean {
  return garden.placements.every((placement) =>
    occupiedCells(placement, garden, plants).every((cell) => cellInShape(garden, cell.row, cell.col)),
  )
}

export function addEdge(garden: Garden, edge: 'top' | 'bottom' | 'left' | 'right'): Garden {
  const vertical = edge === 'top' || edge === 'bottom'
  return {
    ...garden,
    rows: garden.rows + (vertical ? 1 : 0),
    cols: garden.cols + (vertical ? 0 : 1),
    placements: garden.placements.map((placement) => ({
      ...placement,
      row: placement.row + (edge === 'top' ? 1 : 0),
      col: placement.col + (edge === 'left' ? 1 : 0),
    })),
  }
}

export function removeEdge(
  garden: Garden,
  plants: Map<string, Plant>,
  edge: 'top' | 'bottom' | 'left' | 'right',
): GardenResult {
  const vertical = edge === 'top' || edge === 'bottom'
  if (vertical && garden.rows <= 1) return { ok: false, reason: 'A bed needs at least one row.' }
  if (!vertical && garden.cols <= 1) return { ok: false, reason: 'A bed needs at least one column.' }
  const index = edge === 'bottom' ? garden.rows - 1 : edge === 'right' ? garden.cols - 1 : 0
  const blocked = garden.placements.some((placement) =>
    occupiedCells(placement, garden, plants).some((cell) => (vertical ? cell.row === index : cell.col === index)),
  )
  if (blocked) return { ok: false, reason: 'Clear the plants on that edge first.' }
  const next: Garden = {
    ...garden,
    rows: garden.rows - (vertical ? 1 : 0),
    cols: garden.cols - (vertical ? 0 : 1),
    placements: garden.placements.map((placement) => ({
      ...placement,
      row: placement.row + (edge === 'top' ? -1 : 0),
      col: placement.col + (edge === 'left' ? -1 : 0),
    })),
  }
  if (!placementsFit(next, plants)) {
    return { ok: false, reason: 'A plant would land outside the bed. Move it inward first.' }
  }
  return { ok: true, garden: next }
}

export function changeRoundSize(garden: Garden, plants: Map<string, Plant>, delta: number): GardenResult {
  if (delta > 0) {
    return { ok: true, garden: { ...garden, cols: garden.cols + 1, rows: garden.rows + 1 } }
  }
  if (garden.cols <= 2) return { ok: false, reason: 'That is as small as a round bed can be.' }
  const right = removeEdge(garden, plants, 'right')
  if (!right.ok) return right
  return removeEdge(right.garden, plants, 'bottom')
}

export function setRowCount(garden: Garden, rows: number): GardenResult {
  if (rows < 1 || rows > 24) return { ok: false, reason: 'Use between 1 and 24 rows.' }
  if (garden.placements.some((placement) => placement.row >= rows)) {
    return { ok: false, reason: 'Clear the extra rows first.' }
  }
  return { ok: true, garden: { ...garden, rows } }
}

export function setLengthIn(garden: Garden, lengthIn: number): GardenResult {
  if (lengthIn < 12 || lengthIn > 1200) return { ok: false, reason: 'That length is outside what Kelp can draw.' }
  if (garden.placements.some((placement) => (placement.offsetIn ?? 0) > lengthIn)) {
    return { ok: false, reason: 'A plant sits past that length. Move it first.' }
  }
  return { ok: true, garden: { ...garden, lengthIn } }
}

export function setTowerSize(garden: Garden, levels: number, pockets: number): GardenResult {
  if (levels < 1 || pockets < 3) return { ok: false, reason: 'A tower needs at least one level and three pockets.' }
  if (garden.placements.some((placement) => placement.row >= levels || placement.col >= pockets)) {
    return { ok: false, reason: 'Clear pockets that would disappear first.' }
  }
  return { ok: true, garden: { ...garden, rows: levels, cols: pockets } }
}

export function summarize(garden: Garden, plants: Map<string, Plant>): Summary {
  const hits = neighborHits(garden, plants)
  const conflicts = hits.filter((hit) => hit.kind === 'antagonist').length / 2
  const lines = new Map<string, SummaryLine>()
  for (const placement of garden.placements) {
    const key = `${placement.plantId}|${placement.varietyId ?? ''}`
    const span = isGrid(garden) ? spanOf(plants.get(placement.plantId)) : 1
    const line = lines.get(key) ?? { plantId: placement.plantId, varietyId: placement.varietyId, plants: 0, squares: 0 }
    line.plants += placement.quantity
    line.squares += span * span
    lines.set(key, line)
  }
  if (garden.shape === 'rows') {
    return { area: garden.rows, plantedSquares: new Set(garden.placements.map((p) => p.row)).size, emptySquares: 0, lines: [...lines.values()], conflicts }
  }
  if (garden.shape === 'tower') {
    const area = garden.rows * garden.cols
    const used = new Set(garden.placements.map((placement) => cellKey(placement.row, placement.col)))
    return { area, plantedSquares: used.size, emptySquares: area - used.size, lines: [...lines.values()], conflicts }
  }
  const cells = plantableCells(garden)
  const used = new Set<string>()
  for (const placement of garden.placements) {
    for (const cell of occupiedCells(placement, garden, plants)) used.add(cellKey(cell.row, cell.col))
  }
  return {
    area: cells.length,
    plantedSquares: used.size,
    emptySquares: cells.length - used.size,
    lines: [...lines.values()],
    conflicts,
  }
}

export function visualCell(row: number, col: number, cols: number, rows: number, facing: Facing): { x: number; y: number } {
  if (facing === 90) return { x: row, y: col }
  if (facing === 180) return { x: cols - 1 - col, y: rows - 1 - row }
  if (facing === 270) return { x: rows - 1 - row, y: cols - 1 - col }
  return { x: col, y: row }
}

export function visualGrid(garden: Garden): { cols: number; rows: number } {
  if (garden.shape === 'rows' || garden.shape === 'tower') return { cols: 1, rows: 1 }
  if (garden.facing === 90 || garden.facing === 270) return { cols: garden.rows, rows: garden.cols }
  return { cols: garden.cols, rows: garden.rows }
}

export function separateBed(yard: Yard, gardens: Garden[], gardenId: string): Yard {
  const garden = gardens.find((entry) => entry.id === gardenId)
  const item = yard.items.find((entry) => entry.gardenId === gardenId)
  if (!garden || !item) return yard
  const size = bedFeet(garden)
  const others = yard.items.flatMap((entry) => {
    if (entry.gardenId === gardenId) return []
    const other = gardens.find((candidate) => candidate.id === entry.gardenId)
    if (!other) return []
    const footprint = bedFeet(other)
    return [{ x: entry.x, y: entry.y, w: footprint.w, h: footprint.h }]
  })
  const hits = others.some(
    (box) => item.x < box.x + box.w && item.x + size.w > box.x && item.y < box.y + box.h && item.y + size.h > box.y,
  )
  if (!hits) return yard
  const spot = findYardSpot(yard.widthFt, yard.heightFt, others, size.w, size.h)
  return {
    ...yard,
    widthFt: spot.widthFt,
    heightFt: spot.heightFt,
    items: yard.items.map((entry) =>
      entry.gardenId === gardenId ? { ...entry, x: spot.x, y: spot.y, rotation: garden.facing } : entry,
    ),
  }
}

export function fitYard(yard: Yard, gardens: Garden[]): Yard {
  let width = Math.max(yard.widthFt, 12)
  let height = Math.max(yard.heightFt, 8)
  const items = yard.items.map((item) => {
    const garden = gardens.find((entry) => entry.id === item.gardenId)
    if (!garden) return item
    const size = bedFeet(garden)
    width = Math.max(width, item.x + size.w + 1)
    height = Math.max(height, item.y + size.h + 1)
    return { ...item, rotation: garden.facing }
  })
  return { widthFt: Math.ceil(width), heightFt: Math.ceil(height), items }
}

export function bedFeet(garden: Garden): { w: number; h: number } {
  if (garden.shape === 'rows') return { w: Math.max(2, garden.lengthIn / 12), h: Math.max(2, garden.rows * 1.5) }
  if (garden.shape === 'tower') return { w: 3, h: 3 }
  const turned = garden.facing === 90 || garden.facing === 270
  return turned ? { w: garden.rows, h: garden.cols } : { w: garden.cols, h: garden.rows }
}

export function nextFacing(facing: Facing): Facing {
  return ((facing + 90) % 360) as Facing
}

export function findYardSpot(
  yardWidth: number,
  yardHeight: number,
  existing: { x: number; y: number; w: number; h: number }[],
  w: number,
  h: number,
): { x: number; y: number; widthFt: number; heightFt: number } {
  let width = Math.max(yardWidth, w + 2)
  let height = Math.max(yardHeight, h + 2)
  for (let y = 1; y <= height - h; y++) {
    for (let x = 1; x <= width - w; x++) {
      const blocked = existing.some(
        (box) => x < box.x + box.w + 0.5 && x + w > box.x - 0.5 && y < box.y + box.h + 0.5 && y + h > box.y - 0.5,
      )
      if (!blocked) return { x, y, widthFt: width, heightFt: height }
    }
  }
  return { x: 1, y: height + 1, widthFt: Math.max(width, w + 2), heightFt: height + h + 2 }
}
