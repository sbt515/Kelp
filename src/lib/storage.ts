import { CATALOG } from '../data/plants'
import type { AppState, Garden, Placement, Settings } from '../types'
import { shiftISO, todayISO, uid } from './format'

const KEY = 'kelp.v1'

export function defaultSettings(): Settings {
  return {
    unit: 'ft',
    zone: '6',
    locationLabel: '',
    lastFrost: '04-15',
    firstFrost: '10-15',
    locationSet: false,
  }
}

function varietyId(plantId: string, name: string): string | undefined {
  return CATALOG.find((plant) => plant.id === plantId)?.varieties.find((variety) => variety.name === name)?.id
}

function place(input: Omit<Placement, 'id' | 'note' | 'status'> & { note?: string; status?: Placement['status'] }): Placement {
  return {
    id: uid(),
    note: '',
    status: 'planned',
    ...input,
  }
}

export function initialState(): AppState {
  const kitchen: Garden = {
    id: 'demo-kitchen',
    name: 'Kitchen bed',
    shape: 'rectangle',
    cols: 4,
    rows: 8,
    lengthIn: 96,
    surface: 'soil',
    facing: 0,
    notes: 'A 4×8 ft square-foot bed. Tomatoes sit with basil. The zucchini takes a 2×2 block.',
    createdAt: new Date().toISOString(),
    placements: [
      place({ plantId: 'tomato', varietyId: varietyId('tomato', 'Sungold'), row: 0, col: 0, quantity: 1, status: 'growing', plantedOn: shiftISO(-110) }),
      place({ plantId: 'basil', varietyId: varietyId('basil', 'Genovese'), row: 0, col: 1, quantity: 4, status: 'growing' }),
      place({ plantId: 'tomato', varietyId: varietyId('tomato', 'San Marzano'), row: 0, col: 2, quantity: 1, status: 'growing' }),
      place({ plantId: 'basil', row: 0, col: 3, quantity: 4, status: 'growing' }),
      place({ plantId: 'onion', row: 1, col: 0, quantity: 16, status: 'growing' }),
      place({ plantId: 'onion', row: 1, col: 1, quantity: 16, status: 'growing' }),
      place({ plantId: 'carrot', varietyId: varietyId('carrot', 'Nantes'), row: 1, col: 2, quantity: 16, status: 'growing' }),
      place({ plantId: 'carrot', row: 1, col: 3, quantity: 16, status: 'growing' }),
      place({ plantId: 'lettuce', varietyId: varietyId('lettuce', 'Buttercrunch'), row: 2, col: 0, quantity: 4, status: 'harvesting', plantedOn: shiftISO(-40) }),
      place({ plantId: 'lettuce', row: 2, col: 1, quantity: 4, status: 'growing' }),
      place({ plantId: 'lettuce', row: 2, col: 2, quantity: 4, status: 'growing' }),
      place({ plantId: 'lettuce', row: 2, col: 3, quantity: 4, status: 'growing' }),
      place({ plantId: 'pepper', varietyId: varietyId('pepper', 'California Wonder'), row: 3, col: 0, quantity: 1, status: 'growing' }),
      place({ plantId: 'pepper', row: 3, col: 1, quantity: 1, status: 'growing' }),
      place({ plantId: 'marigold', row: 3, col: 2, quantity: 4, status: 'growing' }),
      place({ plantId: 'marigold', row: 3, col: 3, quantity: 4, status: 'growing' }),
      place({ plantId: 'zucchini', varietyId: varietyId('zucchini', 'Black Beauty'), row: 4, col: 0, quantity: 1, status: 'finished' }),
      place({ plantId: 'bush-bean', varietyId: varietyId('bush-bean', 'Provider'), row: 4, col: 2, quantity: 9, status: 'harvesting' }),
      place({ plantId: 'bush-bean', row: 4, col: 3, quantity: 9, status: 'harvesting' }),
      place({ plantId: 'nasturtium', row: 5, col: 2, quantity: 1, status: 'growing' }),
      place({ plantId: 'spinach', row: 5, col: 3, quantity: 9, status: 'growing', plantedOn: shiftISO(-28) }),
      place({ plantId: 'radish', varietyId: varietyId('radish', 'Cherry Belle'), row: 6, col: 0, quantity: 16, status: 'harvesting', plantedOn: shiftISO(-30) }),
      place({ plantId: 'beet', row: 6, col: 1, quantity: 9, status: 'growing' }),
      place({ plantId: 'spinach', row: 6, col: 2, quantity: 9, status: 'sown' }),
      place({ plantId: 'beet', row: 6, col: 3, quantity: 9, status: 'sown' }),
      place({ plantId: 'pea', row: 7, col: 0, quantity: 8, status: 'finished' }),
      place({ plantId: 'pea', row: 7, col: 1, quantity: 8, status: 'finished' }),
      place({ plantId: 'parsley', row: 7, col: 2, quantity: 4, status: 'growing' }),
      place({ plantId: 'chives', row: 7, col: 3, quantity: 4, status: 'growing' }),
    ],
  }

  const herbs: Garden = {
    id: 'demo-herbs',
    name: 'Herb circle',
    shape: 'round',
    cols: 4,
    rows: 4,
    lengthIn: 48,
    surface: 'compost',
    facing: 0,
    notes: 'Corners of a round bed stay empty. Fennel is left out on purpose.',
    createdAt: new Date().toISOString(),
    placements: [
      place({ plantId: 'basil', row: 0, col: 1, quantity: 2, status: 'growing' }),
      place({ plantId: 'parsley', row: 0, col: 2, quantity: 2, status: 'growing' }),
      place({ plantId: 'chives', row: 1, col: 0, quantity: 4, status: 'growing' }),
      place({ plantId: 'dill', row: 1, col: 1, quantity: 1, status: 'growing' }),
      place({ plantId: 'cilantro', row: 1, col: 2, quantity: 4, status: 'harvesting' }),
      place({ plantId: 'thyme', row: 1, col: 3, quantity: 1, status: 'growing' }),
      place({ plantId: 'oregano', row: 2, col: 0, quantity: 1, status: 'growing' }),
      place({ plantId: 'sage', row: 2, col: 1, quantity: 1, status: 'growing' }),
      place({ plantId: 'rosemary', row: 2, col: 2, quantity: 1, status: 'growing' }),
      place({ plantId: 'calendula', row: 2, col: 3, quantity: 2, status: 'growing' }),
      place({ plantId: 'marigold', row: 3, col: 1, quantity: 2, status: 'growing' }),
    ],
  }

  return {
    version: 1,
    gardens: [kitchen, herbs],
    yard: {
      widthFt: 28,
      heightFt: 18,
      items: [
        { gardenId: kitchen.id, x: 2, y: 2, rotation: 0 },
        { gardenId: herbs.id, x: 8, y: 2, rotation: 0 },
      ],
    },
    customPlants: [],
    extraVarieties: {},
    favoritePlantIds: ['tomato', 'basil', 'lettuce'],
    seeds: [
      { id: uid(), plantId: 'tomato', varietyName: 'Sungold', brand: 'Home saved', year: new Date().getFullYear(), fullness: 'half', notes: 'Saved from last August.' },
      { id: uid(), plantId: 'lettuce', varietyName: 'Black Seeded Simpson', brand: 'Market packet', year: new Date().getFullYear() - 1, fullness: 'low', notes: '' },
      { id: uid(), plantId: 'bush-bean', varietyName: 'Provider', brand: 'Market packet', year: new Date().getFullYear(), fullness: 'full', notes: '' },
    ],
    tasks: [
      { id: uid(), title: 'Pick the Cherry Belle radishes', notes: 'They were sown a month ago.', due: todayISO(), gardenId: kitchen.id, plantId: 'radish', done: false, createdAt: new Date().toISOString() },
      { id: uid(), title: 'Order garlic to plant before the first frost', notes: '', due: shiftISO(5), gardenId: kitchen.id, plantId: 'garlic', done: false, createdAt: new Date().toISOString() },
      { id: uid(), title: 'Thin the Nantes carrots', notes: '', due: shiftISO(-14), gardenId: kitchen.id, plantId: 'carrot', done: true, createdAt: new Date().toISOString() },
    ],
    notes: [
      { id: uid(), title: 'Basil beside Sungold', body: 'The Genovese basil next to the Sungold stayed healthy and the tomatoes were easy to pick. I will repeat that pairing.', date: todayISO(), gardenId: kitchen.id, plantId: 'tomato' },
    ],
    settings: defaultSettings(),
  }
}

export function parseState(raw: string): AppState | null {
  try {
    const data = JSON.parse(raw) as Partial<AppState>
    if (!data || !Array.isArray(data.gardens) || !data.yard || !data.settings) return null
    const settings = { ...defaultSettings(), ...data.settings }
    return {
      version: 1,
      gardens: data.gardens.map((garden) => ({
        ...garden,
        lengthIn: garden.lengthIn ?? 96,
        surface: garden.surface ?? 'soil',
        facing: garden.facing ?? 0,
        notes: garden.notes ?? '',
        placements: Array.isArray(garden.placements) ? garden.placements : [],
      })),
      yard: {
        widthFt: data.yard.widthFt || 28,
        heightFt: data.yard.heightFt || 18,
        items: Array.isArray(data.yard.items) ? data.yard.items : [],
      },
      customPlants: data.customPlants ?? [],
      extraVarieties: data.extraVarieties ?? {},
      favoritePlantIds: data.favoritePlantIds ?? [],
      seeds: data.seeds ?? [],
      tasks: data.tasks ?? [],
      notes: data.notes ?? [],
      settings,
    }
  } catch {
    return null
  }
}

export async function loadState(): Promise<{ ok: true; state: AppState } | { ok: false }> {
  try {
    const raw = window.kelp ? await window.kelp.load() : localStorage.getItem(KEY)
    if (!raw) return { ok: true, state: initialState() }
    const parsed = parseState(raw)
    if (!parsed) return { ok: false }
    return { ok: true, state: parsed }
  } catch {
    return { ok: false }
  }
}

export async function saveState(state: AppState): Promise<void> {
  const raw = JSON.stringify(state)
  if (window.kelp) await window.kelp.save(raw)
  else localStorage.setItem(KEY, raw)
}
