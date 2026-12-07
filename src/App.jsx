/* eslint-disable no-unused-vars */
import React, { useCallback, useEffect, useState } from 'react'
import AOS from 'aos'
import 'aos/dist/aos.css'
import { Navbar } from './components/Navbar'
import { HomePage } from './components/HomePage'
import { LessonDetail } from './components/LessonDetail'
import { QuizTrainer } from './components/QuizTrainer'
import { FormulaHandbook } from './components/FormulaHandbook'
import { ProfilePage } from './components/ProfilePage'
import { LoginModal } from './components/LoginModal'
import { Preloader } from './components/Preloader'
import { Toast } from './components/Toast'
import { CoursesPage } from './components/lms/CoursesPage'
import { AdminDashboard } from './components/lms/AdminDashboard'
import { TeacherDashboard } from './components/lms/TeacherDashboard'
import { StudentDashboard } from './components/lms/StudentDashboard'
import { ALL_LESSONS } from './data/lessons'
import {
  clearCurrentUser,
  loadCurrentUser,
  loadLmsState,
  saveCurrentUser,
  saveLmsState,
  todayISO,
} from './data/lmsData'
import './index.css'
import './styles/lms-auth.css'
import './styles/courses.css'
import './styles/portal.css'
import './styles/admin.css'
import './styles/teacher.css'
import './styles/student.css'

export default function App() {
  const [activePage, setActivePage] = useState('home')
  const [currentLessonId, setCurrentLessonId] = useState(1)
  const [lessonInitialTab, setLessonInitialTab] = useState('video')
  const [isPreloading, setIsPreloading] = useState(true)
  const [isLoginOpen, setIsLoginOpen] = useState(
    () => typeof window !== 'undefined' && window.location.hash === '#admin'
  )
  const [loginRole, setLoginRole] = useState(
    () => (typeof window !== 'undefined' && window.location.hash === '#admin' ? 'admin' : 'student')
  )
  const [currentUser, setCurrentUser] = useState(() => loadCurrentUser())
  const [toasts, setToasts] = useState([])
  const [lms, setLms] = useState(() => loadLmsState())

  const showToast = (message, type = 'info') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((prev) => [...prev, { id, message, type }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id))
    }, 3800)
  }

  const openLogin = (role = 'student') => {
    setLoginRole(role)
    setIsLoginOpen(true)
  }

  const goToPage = (page) => {
    setActivePage(page)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // AOS-анимации
  useEffect(() => {
    AOS.init({
      duration: 700,
      easing: 'ease-out-cubic',
      once: true,
      offset: 30,
      disable: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
    const timer = window.setTimeout(() => AOS.refreshHard(), 250)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => AOS.refreshHard(), 150)
    return () => window.clearTimeout(timer)
  }, [activePage, currentUser, isPreloading])

  // Админ-вход: Ctrl+Shift+A, адрес #admin и Escape
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault()
        setLoginRole('admin')
        setIsLoginOpen(true)
      }
      if (event.key === 'Escape') {
        setIsLoginOpen(false)
      }
    }
    const handleHashChange = () => {
      if (window.location.hash === '#admin') {
        setLoginRole('admin')
        setIsLoginOpen(true)
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('hashchange', handleHashChange)
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  // Сохранение LMS-данных
  useEffect(() => {
    saveLmsState(lms)
  }, [lms])

  // Пользователь и учебный прогресс сайта
  const [userStats, setUserStats] = useState(() => {
    try {
      const saved = localStorage.getItem('math_user_stats')
      return saved ? JSON.parse(saved) : { name: 'Александр', xp: 50, streak: 3 }
    } catch {
      return { name: 'Александр', xp: 50, streak: 3 }
    }
  })

  const [testProgress, setTestProgress] = useState(() => {
    try {
      const saved = localStorage.getItem('math_test_progress')
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  })

  useEffect(() => {
    localStorage.setItem('math_user_stats', JSON.stringify(userStats))
  }, [userStats])

  useEffect(() => {
    localStorage.setItem('math_test_progress', JSON.stringify(testProgress))
  }, [testProgress])

  const handleOpenLesson = (lessonId, tab = 'video') => {
    setCurrentLessonId(lessonId)
    setLessonInitialTab(tab)
    setActivePage('lesson')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSaveAnswer = (lessonId, questionId, selectedOption, isCorrect) => {
    setTestProgress((prev) => {
      const lessonData = prev[lessonId] || { correctCount: 0, totalAnswered: 0, answers: {} }
      const prevAnswer = lessonData.answers[questionId]

      let newCorrect = lessonData.correctCount
      if (!prevAnswer) {
        if (isCorrect) newCorrect += 1
      } else {
        if (!prevAnswer.isCorrect && isCorrect) newCorrect += 1
        if (prevAnswer.isCorrect && !isCorrect) newCorrect = Math.max(0, newCorrect - 1)
      }

      const newAnswers = {
        ...lessonData.answers,
        [questionId]: { selectedOption, isCorrect },
      }

      return {
        ...prev,
        [lessonId]: {
          answers: newAnswers,
          correctCount: newCorrect,
          totalAnswered: Object.keys(newAnswers).length,
        },
      }
    })

    if (isCorrect) {
      setUserStats((prev) => ({ ...prev, xp: (prev.xp || 0) + 10 }))
    }
  }

  const handleResetLessonTests = (lessonId) => {
    setTestProgress((prev) => {
      const copy = { ...prev }
      delete copy[lessonId]
      return copy
    })
  }

  const handleResetAllProgress = () => {
    setTestProgress({})
    setUserStats((prev) => ({ ...prev, xp: 0, streak: 1 }))
  }

  const handleUpdateName = (newName) => {
    setUserStats((prev) => ({ ...prev, name: newName }))
  }

  const handleAddXp = (amount) => {
    setUserStats((prev) => ({ ...prev, xp: (prev.xp || 0) + amount }))
  }

  // ── Вход и выход ─────────────────────────────────────────────
  const handleLoginSuccess = (account) => {
    const { password, remembered, ...safeUser } = account
    setCurrentUser(safeUser)
    saveCurrentUser(safeUser)
    setIsLoginOpen(false)
    goToPage('dashboard')
    showToast(`Добро пожаловать, ${safeUser.name}!`, 'success')
  }

  const handleLogout = () => {
    clearCurrentUser()
    setCurrentUser(null)
    goToPage('home')
    showToast('Вы вышли из аккаунта', 'info')
  }

  const handleOpenDashboard = () => {
    if (currentUser) {
      goToPage('dashboard')
    } else {
      openLogin('student')
    }
  }

  // ── Курсы ───────────────────────────────────────────────────
  const handleSaveCourse = (course) => {
    setLms((prev) => {
      const exists = prev.courses.some((item) => item.id === course.id)
      const courses = prev.courses.map((item) => {
        if (item.id === course.id) return course
        const nextLessonIds = (item.lessonIds || []).filter((id) => !course.lessonIds.includes(id))
        if (nextLessonIds.length === (item.lessonIds || []).length) return item
        return { ...item, lessonIds: nextLessonIds, lessonsCount: nextLessonIds.length }
      })
      return {
        ...prev,
        courses: exists ? courses : [...courses, course],
      }
    })
  }

  const handleDeleteCourse = (courseId) => {
    setLms((prev) => {
      const attendance = { ...prev.attendance }
      delete attendance[courseId]
      return {
        ...prev,
        courses: prev.courses.filter((course) => course.id !== courseId),
        homeworks: prev.homeworks.filter((homework) => homework.courseId !== courseId),
        attendance,
      }
    })
  }

  // ── Посещаемость ────────────────────────────────────────────
  const handleMarkAttendance = (courseId, date, studentId, status) => {
    setLms((prev) => ({
      ...prev,
      attendance: {
        ...prev.attendance,
        [courseId]: {
          ...(prev.attendance[courseId] || {}),
          [date]: {
            ...(prev.attendance[courseId]?.[date] || {}),
            [studentId]: status,
          },
        },
      },
    }))
  }

  const handleMarkAllAttendance = (courseId, date, studentIds, status) => {
    setLms((prev) => {
      const marks = { ...(prev.attendance[courseId]?.[date] || {}) }
      studentIds.forEach((studentId) => {
        marks[studentId] = status
      })
      return {
        ...prev,
        attendance: {
          ...prev.attendance,
          [courseId]: {
            ...(prev.attendance[courseId] || {}),
            [date]: marks,
          },
        },
      }
    })
  }

  // ── Домашние задания ────────────────────────────────────────
  const handleAddHomework = (homework) => {
    setLms((prev) => ({ ...prev, homeworks: [homework, ...prev.homeworks] }))
  }

  const handleGradeSubmission = (homeworkId, studentId, grade, feedback) => {
    setLms((prev) => ({
      ...prev,
      homeworks: prev.homeworks.map((homework) => {
        if (homework.id !== homeworkId) return homework
        const existing = homework.submissions?.[studentId] || {}
        return {
          ...homework,
          submissions: {
            ...homework.submissions,
            [studentId]: {
              ...existing,
              status: 'graded',
              grade,
              feedback,
            },
          },
        }
      }),
    }))
  }

  const handleDeleteHomework = (homeworkId) => {
    setLms((prev) => ({
      ...prev,
      homeworks: prev.homeworks.filter((homework) => homework.id !== homeworkId),
    }))
  }

  const handleSubmitHomework = (homeworkId, studentId, payload) => {
    setLms((prev) => ({
      ...prev,
      homeworks: prev.homeworks.map((homework) => {
        if (homework.id !== homeworkId) return homework
        return {
          ...homework,
          submissions: {
            ...homework.submissions,
            [studentId]: {
              text: payload.text,
              link: payload.link,
              submittedAt: todayISO(),
              status: 'submitted',
            },
          },
        }
      }),
    }))
  }

  const handlePreloaderDone = useCallback(() => {
    setIsPreloading(false)
    window.setTimeout(() => AOS.refreshHard(), 200)
  }, [])

  const isPortal = activePage === 'dashboard' && Boolean(currentUser)

  return (
    <div className="edu-app">
      {isPreloading && <Preloader onDone={handlePreloaderDone} />}

      <Navbar
        activePage={activePage}
        setActivePage={goToPage}
        userStats={userStats}
        currentUser={currentUser}
        onOpenLogin={openLogin}
        onOpenDashboard={handleOpenDashboard}
        onLogout={handleLogout}
      />

      <main className={`edu-main-wrapper ${isPortal ? 'edu-main-wrapper--portal' : ''}`}>
        {activePage === 'home' && (
          <HomePage
            setActivePage={goToPage}
            onOpenLesson={handleOpenLesson}
            testProgress={testProgress}
            userStats={userStats}
            coursesCount={lms.courses.length}
          />
        )}

        {(activePage === 'courses' || activePage === 'catalog') && (
          <CoursesPage
            courses={lms.courses}
            testProgress={testProgress}
            currentUser={currentUser}
            onOpenLesson={handleOpenLesson}
            onOpenLogin={openLogin}
            onOpenDashboard={handleOpenDashboard}
          />
        )}

        {activePage === 'lesson' && (
          <LessonDetail
            key={currentLessonId}
            lessonId={currentLessonId}
            initialTab={lessonInitialTab}
            onBack={() => goToPage('courses')}
            onOpenNextLesson={(nextId) => handleOpenLesson(nextId, 'video')}
            testProgress={testProgress}
            onSaveAnswer={handleSaveAnswer}
            onResetLessonTests={handleResetLessonTests}
          />
        )}

        {activePage === 'trainer' && <QuizTrainer onOpenLesson={handleOpenLesson} onAddXp={handleAddXp} />}

        {activePage === 'formulas' && <FormulaHandbook />}

        {activePage === 'profile' && (
          <ProfilePage
            userStats={userStats}
            onUpdateName={handleUpdateName}
            testProgress={testProgress}
            onResetAllProgress={handleResetAllProgress}
          />
        )}

        {activePage === 'dashboard' && currentUser?.role === 'admin' && (
          <AdminDashboard
            user={currentUser}
            courses={lms.courses}
            homeworks={lms.homeworks}
            attendance={lms.attendance}
            onSaveCourse={handleSaveCourse}
            onDeleteCourse={handleDeleteCourse}
            onToast={showToast}
            onLogout={handleLogout}
            onGoSite={() => goToPage('home')}
            onOpenLesson={handleOpenLesson}
          />
        )}

        {activePage === 'dashboard' && currentUser?.role === 'teacher' && (
          <TeacherDashboard
            user={currentUser}
            courses={lms.courses}
            homeworks={lms.homeworks}
            attendance={lms.attendance}
            onUpdateCourse={handleSaveCourse}
            onMarkAttendance={handleMarkAttendance}
            onMarkAllAttendance={handleMarkAllAttendance}
            onAddHomework={handleAddHomework}
            onGradeSubmission={handleGradeSubmission}
            onDeleteHomework={handleDeleteHomework}
            onToast={showToast}
            onLogout={handleLogout}
            onGoSite={() => goToPage('home')}
            onOpenLesson={handleOpenLesson}
          />
        )}

        {activePage === 'dashboard' && currentUser?.role === 'student' && (
          <StudentDashboard
            user={currentUser}
            courses={lms.courses}
            homeworks={lms.homeworks}
            attendance={lms.attendance}
            testProgress={testProgress}
            onSubmitHomework={handleSubmitHomework}
            onToast={showToast}
            onLogout={handleLogout}
            onGoSite={() => goToPage('home')}
            onOpenLesson={handleOpenLesson}
          />
        )}

        {activePage === 'dashboard' && !currentUser && (
          <div className="login-required-panel" data-aos="fade-up">
            <span className="login-required-icon">🔐</span>
            <h2>Войдите в личный кабинет</h2>
            <p>Доступ к курсам, расписанию, посещаемости и домашним заданиям открывается после входа.</p>
            <button type="button" className="btn btn-primary btn-lg" onClick={() => openLogin('student')}>
              Открыть меню входа
            </button>
          </div>
        )}
      </main>

      {!isPortal && (
        <footer className="edu-footer">
          <div className="edu-footer-inner">
            <div className="footer-brand-box">
              <span className="footer-logo">∑ АльфаМатематика</span>
              <p>
                Полный интерактивный курс математики с нуля: {lms.courses.length} курсов, видео-лекции из YouTube,
                теория и интерактивные тесты к каждому уроку.
              </p>
            </div>
            <div className="footer-links">
              <button onClick={() => goToPage('home')}>Главная</button>
              <button onClick={() => goToPage('courses')}>Все курсы</button>
              <button onClick={() => goToPage('trainer')}>Тренажер 30 тестов</button>
              <button onClick={() => goToPage('formulas')}>Справочник формул</button>
              <button onClick={() => goToPage('profile')}>Мой прогресс</button>
              <button onClick={currentUser ? handleOpenDashboard : () => openLogin('student')}>
                {currentUser ? 'Личный кабинет' : 'Вход в систему'}
              </button>
            </div>
            <div className="footer-copy">
              © {new Date().getFullYear()} АльфаМатематика. {ALL_LESSONS.length} уроков, {lms.courses.length} курсов,
              интерактивные тесты и подробные разборы. Все права защищены.
            </div>
          </div>
        </footer>
      )}

      <LoginModal
        isOpen={isLoginOpen}
        initialRole={loginRole}
        onClose={() => setIsLoginOpen(false)}
        onLoginSuccess={handleLoginSuccess}
        onShowToast={showToast}
      />

      <Toast toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((toast) => toast.id !== id))} />
    </div>
  )
}
