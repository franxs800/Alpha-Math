import React, { useEffect, useState } from 'react'
import AOS from 'aos'
import { DAYS_OF_WEEK, ROLE_ICONS, ROLE_LABELS } from '../../data/lmsData'
import { IconX } from '../icons'

export const DashboardShell = ({
  user,
  role,
  roleTitle,
  sectionSubtitle,
  navItems,
  activeSection,
  onSectionChange,
  onLogout,
  onGoSite,
  children,
}) => {
  const [mobileMenu, setMobileMenu] = useState(false)

  const activeItem = navItems.find((item) => item.id === activeSection)

  useEffect(() => {
    const timer = window.setTimeout(() => AOS.refreshHard(), 80)
    return () => window.clearTimeout(timer)
  }, [activeSection])

  return (
    <div className={`portal-shell role-${role}`} data-role={role}>
      <aside className={`portal-sidebar ${mobileMenu ? 'is-open' : ''}`}>
        <div className="portal-brand" onClick={onGoSite}>
          <span className="portal-brand-logo">∑</span>
          <div>
            <strong>АльфаМатематика</strong>
            <span>{ROLE_LABELS[role]} · кабинет</span>
          </div>
        </div>

        <div className="portal-user-card">
          <div className={`portal-avatar role-${role}`}>{user?.name?.[0]?.toUpperCase() || 'У'}</div>
          <div className="portal-user-info">
            <strong>{user?.name}</strong>
            <span>{roleTitle}</span>
          </div>
          <span className="portal-role-chip">{ROLE_ICONS[role]}</span>
        </div>

        <nav className="portal-nav">
          <span className="portal-nav-label">Навигация</span>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`portal-nav-item ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => {
                onSectionChange(item.id)
                setMobileMenu(false)
              }}
            >
              <span className="portal-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.badge ? <span className="portal-nav-badge">{item.badge}</span> : null}
            </button>
          ))}
        </nav>

        <div className="portal-sidebar-footer">
          <button type="button" className="portal-side-btn" onClick={onGoSite}>
            <span>←</span> Вернуться на сайт
          </button>
          <button type="button" className="portal-side-btn portal-side-btn-danger" onClick={onLogout}>
            <span>⏻</span> Выйти из аккаунта
          </button>
          <div className="portal-side-version">AlfaLMS · v1.0 · демо</div>
        </div>
      </aside>

      {mobileMenu && <button className="portal-sidebar-overlay" onClick={() => setMobileMenu(false)} aria-label="Закрыть меню" />}

      <section className="portal-main">
        <header className="portal-topbar">
          <button
            type="button"
            className="portal-menu-btn"
            onClick={() => setMobileMenu((value) => !value)}
            aria-label="Открыть меню"
          >
            ☰
          </button>
          <div className="portal-topbar-title">
            <span className="portal-topbar-eyebrow">{ROLE_LABELS[role]} · личный кабинет</span>
            <h1>{activeItem?.icon} {activeItem?.label || 'Обзор'}</h1>
            {sectionSubtitle && <p>{sectionSubtitle}</p>}
          </div>
          <div className="portal-topbar-actions">
            <span className="portal-topbar-role">{ROLE_ICONS[role]} {ROLE_LABELS[role]}</span>
            <button type="button" className="portal-topbar-site" onClick={onGoSite} title="Перейти на сайт">
              🌐 <span>На сайт</span>
            </button>
          </div>
        </header>

        <div className="portal-content" key={activeSection}>{children}</div>
      </section>
    </div>
  )
}

export const LmsModal = ({ title, subtitle, onClose, children, footer, wide = false }) => {
  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', handleKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previous
    }
  }, [onClose])

  return (
    <div className="lms-modal-backdrop" onMouseDown={onClose}>
      <div
        className={`lms-modal-card ${wide ? 'lms-modal-wide' : ''}`}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="lms-modal-header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="lms-modal-close" onClick={onClose} title="Закрыть">
            <IconX />
          </button>
        </div>
        <div className="lms-modal-body">{children}</div>
        {footer && <div className="lms-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}

export const ScheduleEditor = ({ value = [], onChange }) => {
  const update = (index, key, nextValue) => {
    const copy = value.map((item, i) => (i === index ? { ...item, [key]: nextValue } : item))
    onChange(copy)
  }

  return (
    <div className="schedule-editor">
      {value.map((slot, index) => (
        <div className="schedule-editor-row" key={`${index}-${slot.day}`}>
          <select
            className="lms-select"
            value={slot.day}
            onChange={(event) => update(index, 'day', event.target.value)}
          >
            {DAYS_OF_WEEK.map((day) => (
              <option key={day} value={day}>{day}</option>
            ))}
          </select>
          <input
            className="lms-input"
            type="time"
            value={slot.time || '18:00'}
            onChange={(event) => update(index, 'time', event.target.value)}
          />
          <button
            type="button"
            className="schedule-remove-btn"
            onClick={() => onChange(value.filter((_, i) => i !== index))}
            title="Удалить занятие"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-outline btn-sm schedule-add-btn"
        onClick={() => onChange([...value, { day: 'Пятница', time: '18:00' }])}
      >
        + Добавить день занятия
      </button>
    </div>
  )
}

export const MonthPlanEditor = ({ months = 1, value = [], onChange }) => {
  const normalized = Array.from({ length: Math.max(1, months) }, (_, index) => {
    const existing = value.find((item) => item.month === index + 1) || value[index]
    return {
      month: index + 1,
      title: existing?.title || '',
      topics: existing?.topics || '',
    }
  })

  const update = (index, key, nextValue) => {
    const copy = normalized.map((item, i) => (i === index ? { ...item, [key]: nextValue } : item))
    onChange(copy)
  }

  return (
    <div className="month-plan-editor">
      {normalized.map((month, index) => (
        <div className="month-plan-row" key={month.month}>
          <div className="month-plan-number">{month.month}</div>
          <div className="month-plan-fields">
            <input
              className="lms-input"
              type="text"
              placeholder={`Тема ${month.month}-го месяца`}
              value={month.title}
              onChange={(event) => update(index, 'title', event.target.value)}
            />
            <textarea
              className="lms-textarea"
              rows={2}
              placeholder="Какие темы и практические задания изучаем в этом месяце"
              value={month.topics}
              onChange={(event) => update(index, 'topics', event.target.value)}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

export const EmptyState = ({ icon = '📭', title, text, action }) => (
  <div className="lms-empty-state">
    <span className="lms-empty-icon">{icon}</span>
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {action}
  </div>
)

export const MiniProgress = ({ value = 0, color = 'var(--primary)' }) => (
  <div className="mini-progress">
    <div className="mini-progress-fill" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
  </div>
)
