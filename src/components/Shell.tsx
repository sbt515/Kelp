import { CalendarScreen } from './CalendarScreen'
import { GardenEditor } from './GardenEditor'
import { PlantsScreen } from './PlantsScreen'
import { SeedsScreen } from './SeedsScreen'
import { SettingsDialog } from './SettingsDialog'
import { TasksScreen } from './TasksScreen'
import { Icon } from './ui'
import { YardScreen } from './YardScreen'
import { cls, todayISO } from '../lib/format'
import { useKelp } from '../state/store'

export function Shell() {
  const kelp = useKelp()
  if (!kelp.ready) {
    return <div className="splash">Opening your garden…</div>
  }
  if (kelp.broken) {
    return (
      <div className="splash">
        <h1>Kelp couldn't read the saved garden.</h1>
        <p>The file was left as it is. You can restore the sample garden and start again.</p>
        <button type="button" className="btn primary" onClick={kelp.resetSample}>Restore sample</button>
      </div>
    )
  }

  const today = todayISO()
  const due = kelp.state.tasks.filter((task) => !task.done && task.due && task.due <= today).length
  const location = kelp.state.settings.locationLabel || `Zone ${kelp.state.settings.zone}`

  return (
    <div className="app">
      <nav className="nav">
        <div className="brand">
          <span className="mark" aria-hidden>K</span>
          <div>
            <strong>Kelp</strong>
            <small>Garden planner</small>
          </div>
        </div>
        <NavButton name="yard" label="Yard" icon="yard" />
        <NavButton name="plants" label="Plants" icon="leaf" />
        <NavButton name="calendar" label="Calendar" icon="calendar" />
        <NavButton name="seeds" label="Seed box" icon="seed" />
        <NavButton name="tasks" label="Tasks" icon="task" badge={due} />
        <div className="nav-spacer" />
        <button type="button" className="loc" onClick={() => kelp.setSettingsOpen(true)}>
          <Icon name="gear" />
          <span>
            <strong>{location}</strong>
            <small>Last frost {kelp.state.settings.lastFrost}</small>
          </span>
        </button>
      </nav>
      <main className="main">
        {!kelp.state.settings.locationSet && (
          <div className="banner">
            <p>Set your last frost so the calendar matches your season.</p>
            <button type="button" className="btn slim" onClick={() => kelp.setSettingsOpen(true)}>Set frost dates</button>
          </div>
        )}
        {kelp.view.name === 'yard' && <YardScreen />}
        {kelp.view.name === 'garden' && <GardenEditor gardenId={kelp.view.gardenId} />}
        {(kelp.view.name === 'plants' || kelp.view.name === 'plant') && <PlantsScreen />}
        {kelp.view.name === 'calendar' && <CalendarScreen />}
        {kelp.view.name === 'seeds' && <SeedsScreen />}
        {kelp.view.name === 'tasks' && <TasksScreen />}
      </main>
      <div className="toasts">
        {kelp.toasts.map((item) => (
          <div key={item.id} className="toast">{item.text}</div>
        ))}
      </div>
      {kelp.settingsOpen && <SettingsDialog />}
    </div>
  )
}

function NavButton({ name, label, icon, badge }: { name: 'yard' | 'plants' | 'calendar' | 'seeds' | 'tasks'; label: string; icon: 'yard' | 'leaf' | 'calendar' | 'seed' | 'task'; badge?: number }) {
  const { view, setView } = useKelp()
  const on = view.name === name || (name === 'plants' && view.name === 'plant') || (name === 'yard' && view.name === 'garden')
  return (
    <button type="button" className={cls('nav-btn', on && 'on')} onClick={() => {
      if (name === 'yard') setView({ name: 'yard' })
      else if (name === 'plants') setView({ name: 'plants' })
      else if (name === 'calendar') setView({ name: 'calendar' })
      else if (name === 'seeds') setView({ name: 'seeds' })
      else setView({ name: 'tasks' })
    }}>
      <Icon name={icon} />
      <span>{label}</span>
      {badge ? <em>{badge}</em> : null}
    </button>
  )
}
