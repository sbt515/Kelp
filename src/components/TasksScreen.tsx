import { useState } from 'react'
import { cls, todayISO, uid } from '../lib/format'
import { useKelp } from '../state/store'

type Tab = 'today' | 'upcoming' | 'later' | 'done' | 'notes'

export function TasksScreen() {
  const { state, dispatch, plantMap } = useKelp()
  const [tab, setTab] = useState<Tab>('today')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [notes, setNotes] = useState('')
  const [noteTitle, setNoteTitle] = useState('')
  const [noteBody, setNoteBody] = useState('')
  const today = todayISO()

  const tasks = state.tasks.filter((task) => {
    if (tab === 'done') return task.done
    if (task.done) return false
    if (tab === 'today') return Boolean(task.due && task.due <= today)
    if (tab === 'upcoming') return Boolean(task.due && task.due > today)
    if (tab === 'later') return !task.due
    return false
  }).sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'))

  const plantingNotes = state.gardens.flatMap((garden) =>
    garden.placements
      .filter((placement) => placement.note.trim())
      .map((placement) => ({ garden, placement, plant: plantMap.get(placement.plantId) })),
  )

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="kicker">{state.tasks.filter((task) => !task.done && task.due && task.due <= today).length} due</p>
          <h1>Tasks and notes</h1>
        </div>
      </header>
      <div className="tabs">
        {(['today', 'upcoming', 'later', 'done', 'notes'] as Tab[]).map((item) => (
          <button key={item} type="button" className={cls(tab === item && 'on')} onClick={() => setTab(item)}>
            {item === 'today' ? 'Today' : item === 'upcoming' ? 'Upcoming' : item === 'later' ? 'Later' : item === 'done' ? 'Done' : 'Notes'}
          </button>
        ))}
      </div>
      {tab !== 'notes' && (
        <>
          <form
            className="task-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (!title.trim()) return
              dispatch({
                type: 'add-task',
                task: {
                  id: uid(),
                  title: title.trim(),
                  notes: notes.trim(),
                  due: due || undefined,
                  done: false,
                  createdAt: new Date().toISOString(),
                },
              })
              setTitle('')
              setDue('')
              setNotes('')
            }}
          >
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What needs doing?" />
            <input type="date" value={due} onChange={(event) => setDue(event.target.value)} />
            <input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Note" />
            <button type="submit" className="btn primary">Add task</button>
          </form>
          {tasks.length === 0 && <p className="muted">Nothing in this list.</p>}
          <ul className="task-list">
            {tasks.map((task) => {
              const plant = task.plantId ? plantMap.get(task.plantId) : undefined
              const garden = state.gardens.find((item) => item.id === task.gardenId)
              return (
                <li key={task.id} className={cls(task.done && 'done')}>
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={(event) => dispatch({ type: 'patch-task', id: task.id, patch: { done: event.target.checked } })}
                    aria-label={`Mark ${task.title}`}
                  />
                  <div>
                    <strong>{task.title}</strong>
                    <small>
                      {task.due || 'No date'}
                      {garden ? ` · ${garden.name}` : ''}
                      {plant ? ` · ${plant.name}` : ''}
                    </small>
                    {task.notes && <p>{task.notes}</p>}
                  </div>
                  <button type="button" className="btn ghost slim" onClick={() => dispatch({ type: 'delete-task', id: task.id })}>Delete</button>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {tab === 'notes' && (
        <div className="notes-layout">
          <form
            className="task-form"
            onSubmit={(event) => {
              event.preventDefault()
              if (!noteBody.trim() && !noteTitle.trim()) return
              dispatch({
                type: 'add-note',
                note: {
                  id: uid(),
                  title: noteTitle.trim() || 'Garden note',
                  body: noteBody.trim(),
                  date: today,
                },
              })
              setNoteTitle('')
              setNoteBody('')
            }}
          >
            <input value={noteTitle} onChange={(event) => setNoteTitle(event.target.value)} placeholder="Title" />
            <textarea value={noteBody} onChange={(event) => setNoteBody(event.target.value)} placeholder="What happened in the garden?" rows={3} />
            <button type="submit" className="btn primary">Save note</button>
          </form>
          <section>
            <h2>Journal</h2>
            {state.notes.length === 0 && <p className="muted">No journal notes yet.</p>}
            {state.notes.map((note) => (
              <article key={note.id} className="note-card">
                <header>
                  <strong>{note.title}</strong>
                  <span>{note.date}</span>
                  <button type="button" className="btn ghost slim" onClick={() => dispatch({ type: 'delete-note', id: note.id })}>Delete</button>
                </header>
                <p>{note.body}</p>
              </article>
            ))}
          </section>
          <section>
            <h2>Notes on plantings</h2>
            {plantingNotes.length === 0 && <p className="muted">Planting notes you write in a bed show up here.</p>}
            {plantingNotes.map(({ garden, placement, plant }) => (
              <article key={placement.id} className="note-card">
                <header>
                  <strong>{plant?.emoji} {plant?.name ?? 'Plant'}</strong>
                  <span>{garden.name}</span>
                </header>
                <p>{placement.note}</p>
                <button
                  type="button"
                  className="btn slim"
                  onClick={() =>
                    dispatch({
                      type: 'add-task',
                      task: {
                        id: uid(),
                        title: placement.note.trim().slice(0, 80),
                        notes: placement.note,
                        due: today,
                        gardenId: garden.id,
                        plantId: placement.plantId,
                        done: false,
                        createdAt: new Date().toISOString(),
                      },
                    })
                  }
                >
                  Make a task
                </button>
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  )
}
