import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const onCancel = (event: Event) => {
      event.preventDefault()
      closeRef.current()
    }
    dialog.addEventListener('cancel', onCancel)
    return () => dialog.removeEventListener('cancel', onCancel)
  }, [])

  return (
    <dialog
      ref={ref}
      className={wide ? 'modal wide' : 'modal'}
      onMouseDown={(event) => {
        if (event.target === ref.current) closeRef.current()
      }}
    >
      <header className="modal-bar">
        <h2>{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          ×
        </button>
      </header>
      <div className="modal-body">{children}</div>
    </dialog>
  )
}

export function Icon({ name }: { name: 'yard' | 'leaf' | 'calendar' | 'seed' | 'task' | 'gear' }) {
  const common = { viewBox: '0 0 24 24', 'aria-hidden': true as const, className: 'icon' }
  if (name === 'yard') {
    return (
      <svg {...common}>
        <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
        <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
      </svg>
    )
  }
  if (name === 'leaf') {
    return (
      <svg {...common}>
        <path d="M5 19C5 11 10 6 20 4 18 14 13 19 5 19Z" />
        <path d="M9 15c2-2 4-5 6-8" />
      </svg>
    )
  }
  if (name === 'calendar') {
    return (
      <svg {...common}>
        <rect x="3.5" y="5" width="17" height="15" rx="2" />
        <path d="M8 3.5v4M16 3.5v4M3.5 10h17" />
      </svg>
    )
  }
  if (name === 'seed') {
    return (
      <svg {...common}>
        <path d="M12 21c4-3 6-7 6-11 0-3-2-5-6-6-4 1-6 3-6 6 0 4 2 8 6 11Z" />
        <path d="M12 21V9" />
      </svg>
    )
  }
  if (name === 'task') {
    return (
      <svg {...common}>
        <rect x="4" y="3.5" width="16" height="17" rx="2" />
        <path d="M8 12.5l2.2 2.2L16 9" />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M18 6l-1.6 1.6M7.6 16.4 6 18" />
    </svg>
  )
}
