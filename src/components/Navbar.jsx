import React from 'react'
import { ROLE_ICONS, ROLE_LABELS } from '../data/lmsData'
import {
  IconAward,
  IconBook,
  IconBrain,
  IconCalculator,
  IconFlame,
  IconUser,
} from './icons'

const NAV_ITEMS = [
  { id: 'home', label: 'Главная' },
  { id: 'courses', label: 'Курсы', icon: <IconBook /> },
  { id: 'trainer', label: 'Тренажер тестов', icon: <IconBrain /> },
  { id: 'formulas', label: 'Справочник формул', icon: <IconCalculator /> },
  { id: 'profile', label: 'Мой прогресс', icon: <IconAward /> },
]

export const Navbar = ({
  activePage,
  setActivePage,
  userStats,
  currentUser,
  onOpenLogin,
  onOpenDashboard,
  onLogout,
}) => {
  const currentPage = activePage === 'catalog' ? 'courses' : activePage
  const showSiteStats = !currentUser || currentUser.role === 'student'

  return (
    <header className="edu-navbar">
      <div className="edu-navbar-inner">
        <div className="edu-brand" onClick={() => setActivePage('home')}>
          <div className="edu-logo-box">
            <span className="edu-logo-sigma">∑</span>
          </div>
          <div className="edu-brand-info">
            <span className="edu-brand-name">Альфа<span>Математика</span></span>
            <span className="edu-brand-tag">Курсы • Видео • Интерактивные тесты</span>
          </div>
        </div>

        <nav className="edu-nav-links">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              className={`edu-nav-item ${currentPage === item.id ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="nav-account-area">
          {currentUser ? (
            <div className="nav-account">
              <button
                type="button"
                className="nav-account-btn"
                onClick={onOpenDashboard}
                title="Открыть личный кабинет"
              >
                <span className={`nav-account-avatar role-${currentUser.role}`}>
                  {currentUser.name?.[0]?.toUpperCase() || 'У'}
                </span>
                <span className="nav-account-info">
                  <strong>{currentUser.name}</strong>
                  <small>{ROLE_ICONS[currentUser.role]} {ROLE_LABELS[currentUser.role]}</small>
                </span>
                <span className="nav-account-arrow">→</span>
              </button>
              <button type="button" className="nav-account-logout" onClick={onLogout} title="Выйти из аккаунта">
                ⏻
              </button>
            </div>
          ) : (
            <button type="button" className="nav-login-btn" onClick={() => onOpenLogin('student')}>
              <IconUser />
              <span>Войти</span>
            </button>
          )}

          {showSiteStats && (
            <div className="edu-user-stats" onClick={() => setActivePage('profile')} title="Перейти в личный кабинет">
              <div className="stat-pill streak-pill">
                <IconFlame className="flame-icon" />
                <span>{userStats.streak || 1} дн.</span>
              </div>
              <div className="stat-pill xp-pill">
                <span className="xp-icon">⚡</span>
                <span>{userStats.xp || 0} XP</span>
              </div>
              <div className="stat-pill user-avatar-pill">
                <span className="avatar-letter">{userStats.name ? userStats.name[0] : 'У'}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
