import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Dispatch, ReactNode } from 'react'
import { CATALOG } from '../data/plants'
import { fitYard, separateBed } from '../lib/garden'
import { initialState, loadState, saveState } from '../lib/storage'
import { uid } from '../lib/format'
import type { AppState, Facing, Garden, Note, Placement, Plant, SeedPacket, Settings, Task, Variety, View, YardItem } from '../types'

export type Action =
  | { type: 'replace'; state: AppState }
  | { type: 'add-garden'; garden: Garden; item: YardItem; yardSize?: { widthFt: number; heightFt: number } }
  | { type: 'patch-garden'; id: string; patch: Partial<Garden> }
  | { type: 'delete-garden'; id: string }
  | { type: 'set-placements'; gardenId: string; placements: Placement[] }
  | { type: 'patch-placement'; gardenId: string; placementId: string; patch: Partial<Placement> }
  | { type: 'move-bed'; gardenId: string; x: number; y: number }
  | { type: 'set-facing'; gardenId: string; facing: Facing }
  | { type: 'resize-yard'; widthFt: number; heightFt: number }
  | { type: 'add-plant'; plant: Plant }
  | { type: 'update-plant'; plant: Plant }
  | { type: 'delete-plant'; id: string }
  | { type: 'add-variety'; plantId: string; variety: Variety }
  | { type: 'delete-variety'; plantId: string; varietyId: string }
  | { type: 'toggle-favorite'; plantId: string }
  | { type: 'add-seed'; seed: SeedPacket }
  | { type: 'patch-seed'; id: string; patch: Partial<SeedPacket> }
  | { type: 'delete-seed'; id: string }
  | { type: 'add-task'; task: Task }
  | { type: 'patch-task'; id: string; patch: Partial<Task> }
  | { type: 'delete-task'; id: string }
  | { type: 'add-note'; note: Note }
  | { type: 'delete-note'; id: string }
  | { type: 'patch-settings'; patch: Partial<Settings> }

function mapGarden(state: AppState, id: string, update: (garden: Garden) => Garden): AppState {
  return { ...state, gardens: state.gardens.map((garden) => (garden.id === id ? update(garden) : garden)) }
}

function withYard(state: AppState): AppState {
  return { ...state, yard: fitYard(state.yard, state.gardens) }
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'replace':
      return action.state
    case 'add-garden':
      return withYard({
        ...state,
        gardens: [...state.gardens, action.garden],
        yard: {
          widthFt: action.yardSize?.widthFt ?? state.yard.widthFt,
          heightFt: action.yardSize?.heightFt ?? state.yard.heightFt,
          items: [...state.yard.items.filter((item) => item.gardenId !== action.garden.id), action.item],
        },
      })
    case 'patch-garden':
      return mapGarden(state, action.id, (garden) => ({ ...garden, ...action.patch, id: garden.id }))
    case 'delete-garden':
      return withYard({
        ...state,
        gardens: state.gardens.filter((garden) => garden.id !== action.id),
        yard: { ...state.yard, items: state.yard.items.filter((item) => item.gardenId !== action.id) },
        tasks: state.tasks.map((task) => (task.gardenId === action.id ? { ...task, gardenId: undefined } : task)),
      })
    case 'set-placements':
      return mapGarden(state, action.gardenId, (garden) => ({ ...garden, placements: action.placements }))
    case 'patch-placement':
      return mapGarden(state, action.gardenId, (garden) => ({
        ...garden,
        placements: garden.placements.map((placement) =>
          placement.id === action.placementId ? { ...placement, ...action.patch, id: placement.id } : placement,
        ),
      }))
    case 'move-bed':
      return withYard({
        ...state,
        yard: {
          ...state.yard,
          items: state.yard.items.map((item) =>
            item.gardenId === action.gardenId ? { ...item, x: action.x, y: action.y } : item,
          ),
        },
      })
    case 'set-facing': {
      const turned = mapGarden(state, action.gardenId, (garden) => ({ ...garden, facing: action.facing }))
      return withYard({ ...turned, yard: separateBed(turned.yard, turned.gardens, action.gardenId) })
    }
    case 'resize-yard':
      return { ...state, yard: { ...state.yard, widthFt: action.widthFt, heightFt: action.heightFt } }
    case 'add-plant':
      return { ...state, customPlants: [...state.customPlants, action.plant] }
    case 'update-plant':
      return {
        ...state,
        customPlants: state.customPlants.map((plant) => (plant.id === action.plant.id ? action.plant : plant)),
      }
    case 'delete-plant':
      return {
        ...state,
        customPlants: state.customPlants.filter((plant) => plant.id !== action.id),
        favoritePlantIds: state.favoritePlantIds.filter((id) => id !== action.id),
      }
    case 'add-variety': {
      const custom = state.customPlants.find((plant) => plant.id === action.plantId)
      if (custom) {
        return {
          ...state,
          customPlants: state.customPlants.map((plant) =>
            plant.id === action.plantId ? { ...plant, varieties: [...plant.varieties, action.variety] } : plant,
          ),
        }
      }
      const current = state.extraVarieties[action.plantId] ?? []
      return {
        ...state,
        extraVarieties: { ...state.extraVarieties, [action.plantId]: [...current, action.variety] },
      }
    }
    case 'delete-variety': {
      const custom = state.customPlants.find((plant) => plant.id === action.plantId)
      if (custom) {
        return {
          ...state,
          customPlants: state.customPlants.map((plant) =>
            plant.id === action.plantId
              ? { ...plant, varieties: plant.varieties.filter((variety) => variety.id !== action.varietyId) }
              : plant,
          ),
        }
      }
      return {
        ...state,
        extraVarieties: {
          ...state.extraVarieties,
          [action.plantId]: (state.extraVarieties[action.plantId] ?? []).filter((variety) => variety.id !== action.varietyId),
        },
      }
    }
    case 'toggle-favorite': {
      const has = state.favoritePlantIds.includes(action.plantId)
      return {
        ...state,
        favoritePlantIds: has
          ? state.favoritePlantIds.filter((id) => id !== action.plantId)
          : [...state.favoritePlantIds, action.plantId],
      }
    }
    case 'add-seed':
      return { ...state, seeds: [action.seed, ...state.seeds] }
    case 'patch-seed':
      return {
        ...state,
        seeds: state.seeds.map((seed) => (seed.id === action.id ? { ...seed, ...action.patch, id: seed.id } : seed)),
      }
    case 'delete-seed':
      return { ...state, seeds: state.seeds.filter((seed) => seed.id !== action.id) }
    case 'add-task':
      return { ...state, tasks: [action.task, ...state.tasks] }
    case 'patch-task':
      return {
        ...state,
        tasks: state.tasks.map((task) => (task.id === action.id ? { ...task, ...action.patch, id: task.id } : task)),
      }
    case 'delete-task':
      return { ...state, tasks: state.tasks.filter((task) => task.id !== action.id) }
    case 'add-note':
      return { ...state, notes: [action.note, ...state.notes] }
    case 'delete-note':
      return { ...state, notes: state.notes.filter((note) => note.id !== action.id) }
    case 'patch-settings':
      return { ...state, settings: { ...state.settings, ...action.patch } }
    default:
      return state
  }
}

interface Toast {
  id: string
  text: string
}

interface KelpApi {
  ready: boolean
  broken: boolean
  state: AppState
  dispatch: Dispatch<Action>
  plants: Plant[]
  plantMap: Map<string, Plant>
  varietiesOf: (plantId: string) => Variety[]
  view: View
  setView: (view: View) => void
  settingsOpen: boolean
  setSettingsOpen: (open: boolean) => void
  toasts: Toast[]
  toast: (text: string) => void
  pendingPlantId: string | null
  armAndOpen: (plantId: string) => void
  takePendingPlant: () => string | null
  resetSample: () => void
}

const KelpContext = createContext<KelpApi | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(initialState)
  const [ready, setReady] = useState(false)
  const [broken, setBroken] = useState(false)
  const [view, setView] = useState<View>({ name: 'yard' })
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [pendingPlantId, setPendingPlantId] = useState<string | null>(null)
  const canSave = useRef(false)

  useEffect(() => {
    let cancel = false
    loadState().then((result) => {
      if (cancel) return
      if (result.ok) setState(result.state)
      else setBroken(true)
      canSave.current = result.ok
      setReady(true)
    })
    return () => {
      cancel = true
    }
  }, [])

  useEffect(() => {
    if (!canSave.current) return
    const timer = window.setTimeout(() => {
      void saveState(state)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [state])

  const dispatch: Dispatch<Action> = (action) => {
    setState((current) => reducer(current, action))
  }

  const toast = (text: string) => {
    const id = uid()
    setToasts((current) => [...current, { id, text }])
    window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== id)), 3200)
  }

  const plants = useMemo(() => [...CATALOG, ...state.customPlants], [state.customPlants])
  const plantMap = useMemo(() => new Map(plants.map((plant) => [plant.id, plant])), [plants])
  const varietiesOf = (plantId: string) => {
    const plant = plantMap.get(plantId)
    if (!plant) return []
    return [...plant.varieties, ...(state.extraVarieties[plantId] ?? [])]
  }

  const armAndOpen = (plantId: string) => {
    setPendingPlantId(plantId)
    if (view.name === 'garden' && state.gardens.some((garden) => garden.id === view.gardenId)) return
    const first = state.gardens[0]
    if (!first) {
      toast('Create a bed first, then place this plant.')
      setView({ name: 'yard' })
      return
    }
    setView({ name: 'garden', gardenId: first.id })
  }

  const takePendingPlant = () => {
    const id = pendingPlantId
    setPendingPlantId(null)
    return id
  }

  const resetSample = () => {
    const next = initialState()
    next.settings = state.settings
    setState(next)
    setBroken(false)
    canSave.current = true
    setView({ name: 'yard' })
  }

  const api: KelpApi = {
    ready,
    broken,
    state,
    dispatch,
    plants,
    plantMap,
    varietiesOf,
    view,
    setView,
    settingsOpen,
    setSettingsOpen,
    toasts,
    toast,
    pendingPlantId,
    armAndOpen,
    takePendingPlant,
    resetSample,
  }

  return <KelpContext.Provider value={api}>{children}</KelpContext.Provider>
}

export function useKelp(): KelpApi {
  const value = useContext(KelpContext)
  if (!value) throw new Error('Kelp is not ready')
  return value
}
