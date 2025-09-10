import React, { useEffect, useMemo, useState } from 'react'
import './App.css'

export default function App() {
  // Durées par défaut (minutes)
  const [settings, setSettings] = useState({ work: 25, short: 5, long: 15, longEvery: 4 })

  // Mode courant: travail / pause courte / pause longue
  const [mode, setMode] = useState('work') // 'work' | 'short' | 'long'
  const totalSeconds = useMemo(() => {
    const m = mode === 'work' ? settings.work : mode === 'short' ? settings.short : settings.long
    return Math.max(1, m * 60) // sécurité: jamais 0 pour éviter division par 0
  }, [mode, settings])

  // Timer
  const [timeLeft, setTimeLeft] = useState(totalSeconds)
  const [isRunning, setIsRunning] = useState(false)
  const [completed, setCompleted] = useState(0) // pomodoros terminés
  const [showSettings, setShowSettings] = useState(false)

  // Mettre à jour le temps lorsqu'on change de mode ou de réglages
  useEffect(() => {
    setTimeLeft(totalSeconds)
  }, [totalSeconds])

  // Titre d’onglet
  useEffect(() => {
    const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0')
    const ss = String(timeLeft % 60).padStart(2, '0')
    const label = mode === 'work' ? 'Pomodoro' : mode === 'short' ? 'Pause courte' : 'Pause longue'
    document.title = `${mm}:${ss} • ${label}`
  }, [timeLeft, mode])

  // Tick 1s
  useEffect(() => {
    if (!isRunning) return
    const id = setInterval(() => {
      setTimeLeft(prev => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(id)
  }, [isRunning])

  // Fin de session -> bascule de mode et mise en pause
  useEffect(() => {
    if (timeLeft !== 0) return
    if (mode === 'work') {
      const next = completed + 1
      setCompleted(next)
      const nextMode = next % settings.longEvery === 0 ? 'long' : 'short'
      setMode(nextMode)
      setIsRunning(false)
    } else {
      setMode('work')
      setIsRunning(false)
    }
  }, [timeLeft, mode, completed, settings.longEvery])

  // Helpers
  const format = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
  const startPause = () => setIsRunning(v => !v)
  const reset = () => { setIsRunning(false); setTimeLeft(totalSeconds) }
  const skip = () => { setIsRunning(false); setTimeLeft(0) } // force la bascule
  const switchMode = (m) => { setIsRunning(false); setMode(m) }

  // Progression (0..1)
  const progress = 1 - timeLeft / totalSeconds

  return (
    <div className="page">
      <div className="card">
        <header className="header">
          <div>
            <h1>Pomodoro</h1>
          </div>
          <button className="ghost" onClick={() => setShowSettings(s => !s)}>
            {showSettings ? 'Fermer les réglages' : 'Réglages'}
          </button>
        </header>

        <div className="modes" role="tablist">
          <button className={`pill ${mode==='work' ? 'active' : ''}`} onClick={() => switchMode('work')}>Travail</button>
          <button className={`pill ${mode==='short' ? 'active' : ''}`} onClick={() => switchMode('short')}>Pause courte</button>
          <button className={`pill ${mode==='long' ? 'active' : ''}`} onClick={() => switchMode('long')}>Pause longue</button>
        </div>

        <div className="timer" aria-live="polite">
          <div
            className="ring"
            style={{
              background: `conic-gradient(var(--accent) ${progress * 360}deg, var(--track) 0)`
            }}
          >
            <div className="inner">
              <div className="time">{format(timeLeft)}</div>
              <div className="label">
                {mode === 'work' ? 'Session de travail' : mode === 'short' ? 'Pause courte' : 'Pause longue'}
              </div>
            </div>
          </div>
        </div>

        <div className="actions">
          <button className="primary" onClick={startPause}>{isRunning ? 'Pause ⏸' : 'Démarrer ▶'}</button>
          <button onClick={reset} title="Réinitialiser">Réinitialiser ↺</button>
          <button onClick={skip} title="Passer">Passer ➜</button>
        </div>

        <div className="stats">
          <span>Pomodoros terminés : <b>{completed}</b></span>
          <span>Pause longue toutes les <b>{settings.longEvery}</b> sessions</span>
        </div>

        {showSettings && (
          <div className="panel">
            <div className="row">
              <label>Travail (min)</label>
              <input
                type="number" min="1" max="180" value={settings.work}
                onChange={(e)=> setSettings({...settings, work: clamp(e.target.value,1,180)})}
              />
            </div>
            <div className="row">
              <label>Pause courte (min)</label>
              <input
                type="number" min="1" max="60" value={settings.short}
                onChange={(e)=> setSettings({...settings, short: clamp(e.target.value,1,60)})}
              />
            </div>
            <div className="row">
              <label>Pause longue (min)</label>
              <input
                type="number" min="1" max="120" value={settings.long}
                onChange={(e)=> setSettings({...settings, long: clamp(e.target.value,1,120)})}
              />
            </div>
            <div className="row">
              <label>Toutes les N sessions</label>
              <input
                type="number" min="2" max="12" value={settings.longEvery}
                onChange={(e)=> setSettings({...settings, longEvery: clamp(e.target.value,2,12)})}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function clamp(v, min, max){
  const n = Math.floor(Number(v) || 0)
  return Math.max(min, Math.min(max, n))
}
