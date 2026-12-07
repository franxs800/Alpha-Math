import React, { useEffect, useRef, useState } from 'react'
import { DEMO_ACCOUNTS, ROLE_ICONS, ROLE_LABELS } from '../data/lmsData'
import { IconCheck, IconEye, IconUser, IconX } from './icons'

const ROLES = [
  {
    id: 'student',
    title: 'Ученик',
    icon: '🎓',
    description: 'Уроки курса, активные занятия, домашние задания и прогресс.',
    color: '#2563eb',
  },
  {
    id: 'teacher',
    title: 'Учитель',
    icon: '🧑‍🏫',
    description: 'Расписание, посещаемость, информация о курсах и ДЗ.',
    color: '#059669',
  },
  {
    id: 'admin',
    title: 'Администратор',
    icon: '🛡️',
    description: 'Курсы, уроки, планы обучения и управление платформой.',
    color: '#7c3aed',
  },
]

export const LoginModal = ({ isOpen, initialRole = 'student', onClose, onLoginSuccess, onShowToast }) => {
  const [role, setRole] = useState(initialRole)
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [remember, setRemember] = useState(true)
  const timerRef = useRef(null)

  useEffect(() => {
    if (!isOpen) return
    setRole(initialRole)
    setLogin('')
    setPassword('')
    setError('')
    setSubmitting(false)
    setShowPassword(false)
  }, [isOpen, initialRole])

  useEffect(() => {
    if (!isOpen) return undefined
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !submitting) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, submitting, onClose])

  useEffect(() => () => window.clearTimeout(timerRef.current), [])

  if (!isOpen) return null

  const roleAccount = DEMO_ACCOUNTS.find((account) => account.role === role)

  const fillDemo = () => {
    if (!roleAccount) return
    setLogin(roleAccount.login)
    setPassword(roleAccount.password)
    setError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')

    if (!login.trim() || !password.trim()) {
      setError('Введите логин и пароль выбранной роли')
      return
    }

    const account = DEMO_ACCOUNTS.find(
      (item) =>
        item.role === role &&
        (item.login.toLowerCase() === login.trim().toLowerCase() ||
          item.email?.toLowerCase() === login.trim().toLowerCase()) &&
        item.password === password
    )

    if (!account) {
      setError('Неверный логин или пароль. Используйте демо-доступ ниже.')
      return
    }

    setSubmitting(true)
    timerRef.current = window.setTimeout(() => {
      onLoginSuccess?.({ ...account, remembered: remember })
    }, 850)
  }

  return (
    <div className="login-backdrop" onMouseDown={() => !submitting && onClose()}>
      <div className="login-modal" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <button className="login-close" onClick={onClose} disabled={submitting} title="Закрыть">
          <IconX />
        </button>

        <div className="login-modal-aside">
          <div className="login-aside-brand">
            <span className="login-aside-sigma">∑</span>
            <div>
              <strong>АльфаМатематика</strong>
              <span>Единая платформа обучения</span>
            </div>
          </div>

          <h2>Вход в личный кабинет</h2>
          <p className="login-aside-text">
            Выберите свою роль — и платформа откроет нужный набор инструментов.
          </p>

          <div className="login-role-list">
            {ROLES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`login-role-card ${role === item.id ? 'active' : ''}`}
                onClick={() => {
                  setRole(item.id)
                  setLogin('')
                  setPassword('')
                  setError('')
                }}
                style={{ '--role-color': item.color }}
              >
                <span className="login-role-icon">{item.icon}</span>
                <span className="login-role-copy">
                  <strong>{item.title}</strong>
                  <small>{item.description}</small>
                </span>
                <span className={`login-role-radio ${role === item.id ? 'checked' : ''}`}>
                  {role === item.id && <IconCheck />}
                </span>
              </button>
            ))}
          </div>

          <div className="login-demo-note">
            <span className="login-demo-note-icon">💡</span>
            <div>
              <strong>Демо-доступ</strong>
              <p>
                {roleAccount ? (
                  <>
                    Логин: <code>{roleAccount.login}</code> · Пароль: <code>{roleAccount.password}</code>
                  </>
                ) : (
                  'Выберите роль'
                )}
              </p>
            </div>
          </div>
        </div>

        <div className="login-modal-main">
          <div className="login-role-heading">
            <span className={`login-role-heading-icon role-${role}`}>{ROLE_ICONS[role]}</span>
            <div>
              <span className="login-eyebrow">Вход как {ROLE_LABELS[role].toLowerCase()}</span>
              <h3>{role === 'admin' ? 'Панель управления' : role === 'teacher' ? 'Кабинет учителя' : 'Кабинет ученика'}</h3>
            </div>
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <label className="lms-field">
              <span>Логин</span>
              <div className="lms-input-icon">
                <IconUser />
                <input
                  type="text"
                  value={login}
                  onChange={(event) => {
                    setLogin(event.target.value)
                    setError('')
                  }}
                  placeholder={roleAccount ? `Например, ${roleAccount.login}` : 'Введите логин'}
                  autoFocus
                  autoComplete="username"
                />
              </div>
            </label>

            <label className="lms-field">
              <span>Пароль</span>
              <div className="lms-input-icon">
                <span className="lms-input-lock">🔒</span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    setError('')
                  }}
                  placeholder="Введите пароль"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="lms-eye-btn"
                  onClick={() => setShowPassword((value) => !value)}
                  title={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
                >
                  <IconEye />
                </button>
              </div>
            </label>

            <div className="login-options-row">
              <label className="lms-checkbox">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                <span>Запомнить меня</span>
              </label>
              <button
                type="button"
                className="login-forgot"
                onClick={() => onShowToast?.('Демо-версия: пароль указан в блоке «Демо-доступ»', 'info')}
              >
                Забыли пароль?
              </button>
            </div>

            {error && (
              <div className="login-error">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-block btn-lg login-submit" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="btn-spinner" />
                  Проверяем доступ…
                </>
              ) : (
                <>Войти в кабинет<span className="login-submit-arrow">→</span></>
              )}
            </button>

            <button type="button" className="login-demo-btn" onClick={fillDemo} disabled={submitting}>
              ⚡ Заполнить демо-доступ
            </button>
          </form>

          <div className="login-footer-hint">
            <span>Роли:</span> ученик · учитель · администратор
            <br />
            У каждого аккаунта — свой набор разделов и прав.
          </div>
        </div>
      </div>
    </div>
  )
}
