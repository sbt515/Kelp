import { useState } from 'react'
import { PLACES, ZONES } from '../data/places'
import { Dialog } from './ui'
import { parseState } from '../lib/storage'
import { useKelp } from '../state/store'

export function SettingsDialog() {
  const { state, dispatch, setSettingsOpen, resetSample, toast } = useKelp()
  const [placeQuery, setPlaceQuery] = useState('')
  const year = new Date().getFullYear()
  const matches = PLACES.filter((place) => {
    const hay = `${place.city} ${place.region}`.toLowerCase()
    return placeQuery.trim() && hay.includes(placeQuery.trim().toLowerCase())
  }).slice(0, 8)

  function download() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'kelp-garden.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Dialog title="Garden settings" onClose={() => setSettingsOpen(false)} wide>
      <div className="split">
        <label className="field">
          <span>Units</span>
          <select
            value={state.settings.unit}
            onChange={(event) => dispatch({ type: 'patch-settings', patch: { unit: event.target.value as 'ft' | 'm' } })}
          >
            <option value="ft">Feet</option>
            <option value="m">Meters</option>
          </select>
        </label>
        <label className="field">
          <span>Zone average</span>
          <select
            value={state.settings.zone}
            onChange={(event) => {
              const zone = ZONES.find((item) => item.zone === event.target.value)
              if (!zone) return
              dispatch({
                type: 'patch-settings',
                patch: {
                  zone: zone.zone,
                  lastFrost: zone.lastFrost,
                  firstFrost: zone.firstFrost,
                  locationLabel: state.settings.locationLabel || `Zone ${zone.zone}`,
                  locationSet: true,
                },
              })
            }}
          >
            {ZONES.map((zone) => (
              <option key={zone.zone} value={zone.zone}>Zone {zone.zone}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>City</span>
        <input value={placeQuery} onChange={(event) => setPlaceQuery(event.target.value)} placeholder="Search a US city for a typical frost date" />
      </label>
      {matches.length > 0 && (
        <ul className="place-list">
          {matches.map((place) => (
            <li key={`${place.city}-${place.region}`}>
              <button
                type="button"
                onClick={() => {
                  dispatch({
                    type: 'patch-settings',
                    patch: {
                      zone: place.zone,
                      locationLabel: `${place.city}, ${place.region}`,
                      lastFrost: place.lastFrost,
                      firstFrost: place.firstFrost,
                      locationSet: true,
                    },
                  })
                  setPlaceQuery('')
                }}
              >
                {place.city}, {place.region} · zone {place.zone}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted">Using {state.settings.locationLabel || 'no city yet'}. Zone averages are a planning guide, not a forecast for your yard.</p>
      <div className="split">
        <label className="field">
          <span>Average last spring frost</span>
          <input
            type="date"
            value={`${year}-${state.settings.lastFrost}`}
            onChange={(event) => {
              const value = event.target.value.slice(5)
              if (!value) return
              dispatch({ type: 'patch-settings', patch: { lastFrost: value, locationSet: true } })
            }}
          />
        </label>
        <label className="field">
          <span>Average first fall frost</span>
          <input
            type="date"
            value={`${year}-${state.settings.firstFrost}`}
            onChange={(event) => {
              const value = event.target.value.slice(5)
              if (!value) return
              dispatch({ type: 'patch-settings', patch: { firstFrost: value, locationSet: true } })
            }}
          />
        </label>
      </div>
      <div className="modal-actions">
        <button type="button" className="btn" onClick={download}>Export backup</button>
        <label className="btn">
          Import
          <input
            type="file"
            accept="application/json"
            hidden
            onChange={async (event) => {
              const file = event.target.files?.[0]
              if (!file) return
              const parsed = parseState(await file.text())
              if (!parsed) {
                toast('That file is not a Kelp garden.')
                return
              }
              if (window.confirm('Replace the garden on this computer with the file?')) {
                dispatch({ type: 'replace', state: parsed })
                toast('Garden imported')
              }
            }}
          />
        </label>
        <button
          type="button"
          className="btn danger"
          onClick={() => {
            if (window.confirm('Replace your beds, seeds, tasks, and notes with the sample garden? Frost dates stay.')) resetSample()
          }}
        >
          Restore sample
        </button>
      </div>
    </Dialog>
  )
}
