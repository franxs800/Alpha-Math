import React, { useEffect, useState } from 'react'

export const Preloader = ({ onDone }) => {
  const [progress, setProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    let value = 0
    const interval = window.setInterval(() => {
      value = Math.min(100, value + Math.random() * 11 + 4)
      setProgress(Math.round(value))
      if (value >= 100) {
        window.clearInterval(interval)
        window.setTimeout(() => setLeaving(true), 260)
        window.setTimeout(() => onDone?.(), 820)
      }
    }, 90)

    return () => window.clearInterval(interval)
  }, [onDone])

  return (
    <div className={`site-preloader ${leaving ? 'is-leaving' : ''}`} aria-hidden={leaving}>
      <div className="preloader-orb preloader-orb-1" />
      <div className="preloader-orb preloader-orb-2" />
      <div className="preloader-orb preloader-orb-3" />

      <div className="preloader-card">
        <div className="preloader-logo-stage">
          <span className="preloader-ring preloader-ring-1" />
          <span className="preloader-ring preloader-ring-2" />
          <span className="preloader-ring preloader-ring-3" />
          <div className="preloader-sigma">∑</div>
          <span className="preloader-orbit-dot" />
        </div>

        <h1 className="preloader-title">
          Альфа<span>Математика</span>
        </h1>
        <p className="preloader-subtitle">Онлайн-платформа обучения</p>

        <div className="preloader-progress-track">
          <div className="preloader-progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="preloader-meta">
          <span>{progress < 100 ? 'Загружаем курсы и уроки…' : 'Всё готово!'}</span>
          <strong>{progress}%</strong>
        </div>

        <div className="preloader-dots">
          <span />
          <span />
          <span />
        </div>
      </div>
    </div>
  )
}
