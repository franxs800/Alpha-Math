import React, { useEffect, useMemo, useState } from 'react'
import { ALL_LESSONS } from '../../data/lessons'
import {
  DAYS_OF_WEEK,
  DAYS_SHORT,
  formatDateRu,
  formatDateShortRu,
  formatDuration,
  formatLessons,
  getAttendanceRate,
  getTeacherById,
  todayISO,
} from '../../data/lmsData'
import { DashboardShell, EmptyState, MiniProgress } from './ui'

const getCourseLessons = (course) =>
  (course?.lessonIds || [])
    .map((id) => ALL_LESSONS.find((lesson) => lesson.id === Number(id)))
    .filter(Boolean)
    .sort((a, b) => a.id - b.id)

const getLessonDone = (lesson, testProgress) => testProgress?.[lesson.id]?.correctCount || 0

const isLessonComplete = (lesson, testProgress) =>
  getLessonDone(lesson, testProgress) >= Math.ceil((lesson.tests?.length || 1) * 0.8)

const getCourseStats = (course, testProgress) => {
  const lessons = getCourseLessons(course)
  let totalTests = 0
  let doneTests = 0
  let completedLessons = 0

  lessons.forEach((lesson) => {
    const total = lesson.tests?.length || 0
    const done = Math.min(getLessonDone(lesson, testProgress), total)
    totalTests += total
    doneTests += done
    if (total > 0 && done >= Math.ceil(total * 0.8)) completedLessons += 1
  })

  const nextIndex = lessons.findIndex((lesson) => !isLessonComplete(lesson, testProgress))
  const activeLesson = nextIndex >= 0 ? lessons[nextIndex] : null

  return {
    lessons,
    totalTests,
    doneTests,
    completedLessons,
    activeLesson,
    activeIndex: nextIndex,
    percent: totalTests ? Math.round((doneTests / totalTests) * 100) : 0,
  }
}

const dayIndexToday = () => (new Date().getDay() + 6) % 7

export const StudentDashboard = ({
  user,
  courses,
  homeworks,
  attendance,
  testProgress,
  onSubmitHomework,
  onToast,
  onLogout,
  onGoSite,
  onOpenLesson,
}) => {
  const [activeSection, setActiveSection] = useState('overview')
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [homeworkFilter, setHomeworkFilter] = useState('pending')
  const [openHomeworkId, setOpenHomeworkId] = useState(null)
  const [answerText, setAnswerText] = useState('')
  const [answerLink, setAnswerLink] = useState('')

  const myCourses = useMemo(
    () => courses.filter((course) => (course.studentIds || []).includes(user?.studentId)),
    [courses, user?.studentId]
  )

  const myHomeworks = useMemo(
    () => homeworks.filter((homework) => myCourses.some((course) => course.id === homework.courseId)),
    [homeworks, myCourses]
  )

  useEffect(() => {
    if (myCourses.length && !myCourses.some((course) => course.id === selectedCourseId)) {
      setSelectedCourseId(myCourses[0].id)
    }
  }, [myCourses, selectedCourseId])

  const selectedCourse = myCourses.find((course) => course.id === selectedCourseId) || myCourses[0] || null
  const selectedStats = selectedCourse ? getCourseStats(selectedCourse, testProgress) : null

  const totalTests = myCourses.reduce((sum, course) => sum + getCourseStats(course, testProgress).totalTests, 0)
  const doneTests = myCourses.reduce((sum, course) => sum + getCourseStats(course, testProgress).doneTests, 0)
  const overallProgress = totalTests ? Math.round((doneTests / totalTests) * 100) : 0
  const activeLessonsCount = myCourses.filter((course) => getCourseStats(course, testProgress).activeLesson).length

  const pendingHomeworks = myHomeworks.filter((homework) => !homework.submissions?.[user.studentId])
  const submittedHomeworks = myHomeworks.filter((homework) => homework.submissions?.[user.studentId]?.status === 'submitted')
  const gradedHomeworks = myHomeworks.filter((homework) => homework.submissions?.[user.studentId]?.status === 'graded')

  const attendanceRates = myCourses
    .map((course) => getAttendanceRate(attendance, course.id, user.studentId))
    .filter((rate) => rate !== null)
  const averageAttendance = attendanceRates.length
    ? Math.round(attendanceRates.reduce((sum, rate) => sum + rate, 0) / attendanceRates.length)
    : null

  const activeLessonEntries = myCourses.map((course) => {
    const stats = getCourseStats(course, testProgress)
    return {
      course,
      activeLesson: stats.activeLesson,
      activeIndex: stats.activeIndex,
      upcoming: stats.lessons.slice(Math.max(0, stats.activeIndex + 1), Math.max(0, stats.activeIndex + 4)),
      percent: stats.percent,
      completedLessons: stats.completedLessons,
      totalLessons: stats.lessons.length,
    }
  })

  const allSchedule = myCourses.flatMap((course) =>
    (course.schedule || []).map((slot) => ({ course, day: slot.day, time: slot.time }))
  )
  const today = dayIndexToday()
  const todaySchedule = allSchedule
    .filter((slot) => DAYS_OF_WEEK.indexOf(slot.day) === today)
    .sort((a, b) => a.time.localeCompare(b.time))

  const filteredHomeworks = useMemo(() => {
    return [...myHomeworks]
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
      .filter((homework) => {
        const submission = homework.submissions?.[user.studentId]
        if (homeworkFilter === 'pending') return !submission
        if (homeworkFilter === 'submitted') return submission?.status === 'submitted'
        if (homeworkFilter === 'graded') return submission?.status === 'graded'
        return true
      })
  }, [myHomeworks, homeworkFilter, user.studentId])

  const openSubmitForm = (homework) => {
    const existing = homework.submissions?.[user.studentId]
    setOpenHomeworkId(homework.id)
    setAnswerText(existing?.text || '')
    setAnswerLink(existing?.link || '')
  }

  const submitHomework = (homework) => {
    if (!answerText.trim()) {
      onToast?.('Напишите решение или ответ перед отправкой', 'error')
      return
    }
    onSubmitHomework(homework.id, user.studentId, {
      text: answerText.trim(),
      link: answerLink.trim(),
    })
    setOpenHomeworkId(null)
    setAnswerText('')
    setAnswerLink('')
    onToast?.('Домашнее задание отправлено учителю', 'success')
  }

  const getSubmissionStatus = (homework) => {
    const submission = homework.submissions?.[user.studentId]
    if (!submission) return { label: 'К сдаче', className: 'status-warning' }
    if (submission.status === 'graded') return { label: `Проверено · ${submission.grade}`, className: 'status-success' }
    return { label: 'На проверке', className: 'status-info' }
  }

  const navItems = [
    { id: 'overview', label: 'Обзор', icon: '📊' },
    { id: 'courses', label: 'Мои курсы', icon: '📚', badge: myCourses.length },
    { id: 'active', label: 'Активные уроки', icon: '▶️', badge: activeLessonsCount || null },
    { id: 'homework', label: 'Домашние задания', icon: '📝', badge: pendingHomeworks.length || null },
    { id: 'schedule', label: 'Расписание', icon: '🗓' },
  ]

  const sectionSubtitles = {
    overview: 'Ваш учебный прогресс, курсы и задания',
    courses: 'Уроки каждого курса и программа обучения',
    active: 'Текущие и следующие уроки по курсам',
    homework: 'Сдача и проверка домашних работ',
    schedule: 'Расписание занятий на неделю',
  }

  return (
    <DashboardShell
      user={user}
      role="student"
      roleTitle="Ученик 10 класса"
      sectionSubtitle={sectionSubtitles[activeSection]}
      navItems={navItems}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      onLogout={onLogout}
      onGoSite={onGoSite}
    >
      {activeSection === 'overview' && (
        <div className="portal-page">
          <section className="portal-welcome student-welcome" data-aos="fade-up">
            <div>
              <span className="portal-welcome-eyebrow">Кабинет ученика</span>
              <h2>Привет, {user.name.split(' ')[0]}! 👋</h2>
              <p>Сегодня {new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}. Продолжайте обучение — до цели осталось совсем немного.</p>
              <div className="student-welcome-progress">
                <div>
                  <span>Общий прогресс</span>
                  <strong>{overallProgress}%</strong>
                </div>
                <MiniProgress value={overallProgress} />
              </div>
            </div>
            {myCourses.length > 0 && (
              <div className="student-welcome-action">
                <span>Следующий активный урок</span>
                {(() => {
                  const entry = activeLessonEntries.find((item) => item.activeLesson)
                  if (!entry) return <strong>Все уроки завершены 🎉</strong>
                  return (
                    <>
                      <strong>{entry.activeLesson.title}</strong>
                      <small>{entry.course.title}</small>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => onOpenLesson(entry.activeLesson.id, 'video')}
                      >
                        Продолжить урок →
                      </button>
                    </>
                  )
                })()}
              </div>
            )}
          </section>

          <div className="dash-stats-grid">
            <div className="dash-stat-card" data-aos="fade-up">
              <span className="dash-stat-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>📚</span>
              <div><strong>{myCourses.length}</strong><span>курсов в обучении</span></div>
            </div>
            <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="60">
              <span className="dash-stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>▶️</span>
              <div><strong>{activeLessonsCount}</strong><span>активных уроков</span></div>
            </div>
            <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="120">
              <span className="dash-stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>📝</span>
              <div><strong>{pendingHomeworks.length}</strong><span>заданий к сдаче</span></div>
            </div>
            <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="180">
              <span className="dash-stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>✅</span>
              <div><strong>{averageAttendance === null ? '—' : `${averageAttendance}%`}</strong><span>посещаемость</span></div>
            </div>
          </div>

          <div className="dash-panel" data-aos="fade-up">
            <div className="dash-panel-head">
              <h3>Мои курсы</h3>
              <button type="button" className="dash-link-btn" onClick={() => setActiveSection('courses')}>Все уроки →</button>
            </div>
            <div className="student-course-grid">
              {myCourses.map((course) => {
                const stats = getCourseStats(course, testProgress)
                const attendanceRate = getAttendanceRate(attendance, course.id, user.studentId)
                return (
                  <div className="student-course-card" key={course.id} style={{ '--course-color': course.color }}>
                    <div className="student-course-card-top">
                      <span className="student-course-icon">{course.icon}</span>
                      <div>
                        <h4>{course.title}</h4>
                        <span>{course.teacherName}</span>
                      </div>
                      <span className="student-course-percent">{stats.percent}%</span>
                    </div>
                    <div className="student-course-meta">
                      <span>⏱ {formatDuration(course.durationMonths)}</span>
                      <span>📚 {formatLessons(stats.lessons.length)}</span>
                      <span>✅ {attendanceRate === null ? '—' : `${attendanceRate}%`}</span>
                    </div>
                    <MiniProgress value={stats.percent} color={course.color} />
                    <div className="student-course-card-footer">
                      <span>{stats.completedLessons} из {stats.lessons.length} уроков пройдено</span>
                      <button
                        type="button"
                        className="dash-link-btn"
                        onClick={() => {
                          setSelectedCourseId(course.id)
                          setActiveSection('courses')
                        }}
                      >
                        Уроки →
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
            {myCourses.length === 0 && (
              <EmptyState icon="📚" title="Вы пока не записаны на курсы" text="Обратитесь к администратору платформы." />
            )}
          </div>

          <div className="dash-two-col">
            <div className="dash-panel" data-aos="fade-up">
              <div className="dash-panel-head">
                <h3>Активные уроки</h3>
                <button type="button" className="dash-link-btn" onClick={() => setActiveSection('active')}>Все →</button>
              </div>
              {activeLessonsCount === 0 ? (
                <EmptyState icon="🎉" title="Все уроки пройдены" text="Отличная работа! Загляните в домашние задания." />
              ) : (
                <div className="student-active-list">
                  {activeLessonEntries
                    .filter((entry) => entry.activeLesson)
                    .slice(0, 3)
                    .map((entry) => {
                      const done = getLessonDone(entry.activeLesson, testProgress)
                      const total = entry.activeLesson.tests?.length || 0
                      return (
                        <div className="student-active-row" key={entry.course.id}>
                          <span className="student-active-icon" style={{ background: `${entry.course.color}18`, color: entry.course.color }}>
                            ▶
                          </span>
                          <div className="student-active-info">
                            <strong>{entry.activeLesson.title}</strong>
                            <span>{entry.course.title} · {done}/{total} тестов</span>
                            <MiniProgress value={total ? (done / total) * 100 : 0} color={entry.course.color} />
                          </div>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onOpenLesson(entry.activeLesson.id, 'video')}
                          >
                            Продолжить
                          </button>
                        </div>
                      )
                    })}
                </div>
              )}
            </div>

            <div className="dash-panel" data-aos="fade-up" data-aos-delay="60">
              <div className="dash-panel-head">
                <h3>Домашние задания</h3>
                <button type="button" className="dash-link-btn" onClick={() => setActiveSection('homework')}>Все задания →</button>
              </div>
              {pendingHomeworks.length === 0 ? (
                <EmptyState icon="✅" title="Всё сдано" text="Новых заданий к сдаче нет." />
              ) : (
                <div className="student-hw-mini-list">
                  {pendingHomeworks.slice(0, 3).map((homework) => {
                    const course = myCourses.find((item) => item.id === homework.courseId)
                    const overdue = homework.dueDate < todayISO()
                    return (
                      <div className="student-hw-mini-row" key={homework.id}>
                        <span className={`student-hw-due ${overdue ? 'overdue' : ''}`}>
                          {formatDateShortRu(homework.dueDate)}
                        </span>
                        <div>
                          <strong>{homework.title}</strong>
                          <span>{course?.title}</span>
                        </div>
                        <button
                          type="button"
                          className="dash-link-btn"
                          onClick={() => {
                            setActiveSection('homework')
                            setHomeworkFilter('pending')
                            openSubmitForm(homework)
                          }}
                        >
                          Сдать →
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="dash-panel" data-aos="fade-up">
            <div className="dash-panel-head">
              <h3>Сегодняшнее расписание</h3>
              <button type="button" className="dash-link-btn" onClick={() => setActiveSection('schedule')}>На неделю →</button>
            </div>
            {todaySchedule.length === 0 ? (
              <EmptyState icon="📅" title="Сегодня занятий нет" text="Можно повторить материал или выполнить домашнее задание." />
            ) : (
              <div className="today-schedule-list">
                {todaySchedule.map((slot, index) => (
                  <div className="today-schedule-row" key={`${slot.course.id}-${index}`}>
                    <div className="today-schedule-time">{slot.time}</div>
                    <span className="today-schedule-line" style={{ background: slot.course.color }} />
                    <div className="today-schedule-info">
                      <strong>{slot.course.icon} {slot.course.title}</strong>
                      <span>{formatDuration(slot.course.durationMonths)} · {slot.course.teacherName}</span>
                    </div>
                    <span className="lms-status status-info">Занятие</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeSection === 'courses' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Мои курсы и уроки</h2>
              <p>Все уроки распределены по курсам — выберите курс и продолжайте обучение</p>
            </div>
          </div>

          {myCourses.length === 0 && (
            <EmptyState icon="📚" title="Курсов пока нет" text="Администратор добавит вас на курс, и уроки появятся здесь." />
          )}

          {myCourses.length > 0 && (
            <>
              <div className="student-course-tabs" data-aos="fade-up">
                {myCourses.map((course) => {
                  const stats = getCourseStats(course, testProgress)
                  return (
                    <button
                      type="button"
                      key={course.id}
                      className={`student-course-tab ${selectedCourse?.id === course.id ? 'active' : ''}`}
                      onClick={() => setSelectedCourseId(course.id)}
                      style={{ '--course-color': course.color }}
                    >
                      <span>{course.icon}</span>
                      <div>
                        <strong>{course.title}</strong>
                        <small>{stats.percent}% · {formatDuration(course.durationMonths)}</small>
                      </div>
                    </button>
                  )
                })}
              </div>

              {selectedCourse && selectedStats && (
                <div className="student-course-detail-grid">
                  <div className="dash-panel" data-aos="fade-up">
                    <div className="student-course-detail-head">
                      <span className="student-course-detail-icon" style={{ background: `${selectedCourse.color}18`, color: selectedCourse.color }}>
                        {selectedCourse.icon}
                      </span>
                      <div>
                        <h3>{selectedCourse.title}</h3>
                        <p>{selectedCourse.description}</p>
                        <div className="student-course-detail-meta">
                          <span>⏱ Продолжительность: <strong>{formatDuration(selectedCourse.durationMonths)}</strong></span>
                          <span>📚 {formatLessons(selectedStats.lessons.length)}</span>
                          <span>👩‍🏫 {selectedCourse.teacherName}</span>
                        </div>
                      </div>
                    </div>

                    {selectedCourse.announcement && (
                      <div className="student-course-announcement">
                        <span>📣</span> {selectedCourse.announcement}
                      </div>
                    )}

                    <div className="student-course-progress-row">
                      <div>
                        <span>Прогресс курса</span>
                        <strong>{selectedStats.completedLessons} из {selectedStats.lessons.length} уроков · {selectedStats.percent}%</strong>
                      </div>
                      <MiniProgress value={selectedStats.percent} color={selectedCourse.color} />
                    </div>

                    <div className="student-lessons-list">
                      {selectedStats.lessons.map((lesson, index) => {
                        const done = getLessonDone(lesson, testProgress)
                        const total = lesson.tests?.length || 0
                        const complete = isLessonComplete(lesson, testProgress)
                        const isActive = selectedStats.activeLesson?.id === lesson.id
                        return (
                          <div className={`student-lesson-row ${complete ? 'completed' : ''} ${isActive ? 'active' : ''}`} key={lesson.id}>
                            <span className="student-lesson-index">{complete ? '✓' : String(index + 1).padStart(2, '0')}</span>
                            <div className="student-lesson-info">
                              <div className="student-lesson-topline">
                                <span>{lesson.moduleTitle}</span>
                                {isActive && <em>Активный урок</em>}
                              </div>
                              <strong>{lesson.title}</strong>
                              <small>{done}/{total} тестов · {lesson.duration}</small>
                              <MiniProgress value={total ? (done / total) * 100 : 0} color={complete ? '#10b981' : selectedCourse.color} />
                            </div>
                            <button
                              type="button"
                              className={`btn ${isActive ? 'btn-primary' : 'btn-outline'} btn-sm`}
                              onClick={() => onOpenLesson(lesson.id, 'video')}
                            >
                              {isActive ? 'Продолжить' : 'Открыть'}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <aside className="student-course-aside">
                    <div className="course-aside-card" data-aos="fade-up" data-aos-delay="60">
                      <h3>🗓 Расписание курса</h3>
                      <div className="course-schedule-list">
                        {(selectedCourse.schedule || []).map((slot, index) => (
                          <div className="course-schedule-slot" key={`${slot.day}-${index}`}>
                            <span>{slot.day}</span>
                            <strong>{slot.time}</strong>
                          </div>
                        ))}
                      </div>
                      <div className="course-aside-divider" />
                      <h3>👩‍🏫 Преподаватель</h3>
                      <div className="course-teacher-row">
                        <div className="course-teacher-avatar">{selectedCourse.teacherName?.[0] || 'П'}</div>
                        <div>
                          <strong>{selectedCourse.teacherName}</strong>
                          <span>{getTeacherById(selectedCourse.teacherId)?.subject || 'Преподаватель математики'}</span>
                        </div>
                      </div>
                      <div className="course-aside-divider" />
                      <h3>✅ Посещаемость</h3>
                      <div className="student-attendance-big">
                        {(() => {
                          const rate = getAttendanceRate(attendance, selectedCourse.id, user.studentId)
                          return rate === null ? '—' : `${rate}%`
                        })()}
                      </div>
                      <span className="muted-text">занятий посещено</span>
                    </div>

                    <div className="course-aside-card" data-aos="fade-up" data-aos-delay="120">
                      <h3>📅 План обучения</h3>
                      <div className="student-month-plan-list">
                        {(selectedCourse.monthPlan || []).map((month) => (
                          <div key={month.month}>
                            <span>{month.month}</span>
                            <div>
                              <strong>{month.title}</strong>
                              <p>{month.topics}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </aside>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {activeSection === 'active' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Активные уроки</h2>
              <p>Текущие уроки, которые вы ещё не завершили</p>
            </div>
            <span className="lms-status status-info">{activeLessonsCount} активных</span>
          </div>

          {activeLessonsCount === 0 && (
            <EmptyState icon="🎉" title="Все уроки пройдены" text="Вы завершили все уроки своих курсов. Отличный результат!" />
          )}

          <div className="active-lessons-grid">
            {activeLessonEntries
              .filter((entry) => entry.activeLesson)
              .map((entry, index) => {
                const lesson = entry.activeLesson
                const done = getLessonDone(lesson, testProgress)
                const total = lesson.tests?.length || 0
                return (
                  <article className="active-lesson-card" key={entry.course.id} data-aos="fade-up" data-aos-delay={index * 70}>
                    <div className="active-lesson-head">
                      <span className="active-course-icon" style={{ background: `${entry.course.color}18`, color: entry.course.color }}>
                        {entry.course.icon}
                      </span>
                      <div>
                        <span>{entry.course.title}</span>
                        <small>Продолжительность курса: {formatDuration(entry.course.durationMonths)}</small>
                      </div>
                      <span className="lms-status status-info">{entry.percent}%</span>
                    </div>
                    <div className="active-lesson-main">
                      <span className="active-lesson-tag">Активный урок</span>
                      <h3>{lesson.title}</h3>
                      <p>{lesson.subtitle || lesson.summary}</p>
                      <div className="active-lesson-meta">
                        <span>{lesson.duration}</span>
                        <span>Тестов решено: {done}/{total}</span>
                      </div>
                      <MiniProgress value={total ? (done / total) * 100 : 0} color={entry.course.color} />
                    </div>
                    {entry.upcoming.length > 0 && (
                      <div className="active-lesson-upcoming">
                        <span>Далее в курсе:</span>
                        {entry.upcoming.map((next) => (
                          <button type="button" key={next.id} onClick={() => onOpenLesson(next.id, 'video')}>
                            {next.title}
                          </button>
                        ))}
                      </div>
                    )}
                    <button type="button" className="btn btn-primary btn-block" onClick={() => onOpenLesson(lesson.id, 'video')}>
                      ▶ Продолжить урок
                    </button>
                  </article>
                )
              })}
          </div>
        </div>
      )}

      {activeSection === 'homework' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Домашние задания</h2>
              <p>Сдавайте решения и следите за проверкой</p>
            </div>
            <div className="homework-summary-chips">
              <span className="status-warning">К сдаче: {pendingHomeworks.length}</span>
              <span className="status-info">На проверке: {submittedHomeworks.length}</span>
              <span className="status-success">Проверено: {gradedHomeworks.length}</span>
            </div>
          </div>

          <div className="homework-filter-tabs" data-aos="fade-up">
            {[
              { id: 'pending', label: 'К сдаче', count: pendingHomeworks.length },
              { id: 'submitted', label: 'На проверке', count: submittedHomeworks.length },
              { id: 'graded', label: 'Проверенные', count: gradedHomeworks.length },
              { id: 'all', label: 'Все задания', count: myHomeworks.length },
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                className={homeworkFilter === tab.id ? 'active' : ''}
                onClick={() => setHomeworkFilter(tab.id)}
              >
                {tab.label} <span>{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="student-homework-list">
            {filteredHomeworks.map((homework, index) => {
              const course = myCourses.find((item) => item.id === homework.courseId)
              const lesson = ALL_LESSONS.find((item) => item.id === Number(homework.lessonId))
              const submission = homework.submissions?.[user.studentId]
              const status = getSubmissionStatus(homework)
              const overdue = !submission && homework.dueDate < todayISO()
              const isOpen = openHomeworkId === homework.id

              return (
                <article className="student-homework-card" key={homework.id} data-aos="fade-up" data-aos-delay={Math.min(index * 40, 200)}>
                  <div className="student-hw-head">
                    <span className="student-hw-icon" style={{ background: `${course?.color || '#4f46e5'}18`, color: course?.color || '#4f46e5' }}>
                      📝
                    </span>
                    <div className="student-hw-title">
                      <div className="student-hw-topline">
                        <span>{course?.title}</span>
                        <span>Урок {homework.lessonId}: {lesson?.title}</span>
                      </div>
                      <h3>{homework.title}</h3>
                      <p>{homework.description}</p>
                    </div>
                    <div className="student-hw-side">
                      <span className={`lms-status ${status.className}`}>{status.label}</span>
                      <span className={`student-hw-deadline ${overdue ? 'overdue' : ''}`}>
                        {overdue ? 'Просрочено · ' : 'До '}{formatDateShortRu(homework.dueDate)}
                      </span>
                    </div>
                  </div>

                  {submission && (
                    <div className="student-hw-submission">
                      <div className="student-hw-submission-head">
                        <strong>Ваш ответ</strong>
                        <span>{formatDateRu(submission.submittedAt)}</span>
                      </div>
                      <p>{submission.text}</p>
                      {submission.link && (
                        <a href={submission.link} target="_blank" rel="noreferrer">🔗 Ссылка на решение</a>
                      )}
                      {submission.status === 'graded' && (
                        <div className="student-hw-grade">
                          <span>Оценка: <strong>{submission.grade}</strong></span>
                          {submission.feedback && <p>💬 {submission.feedback}</p>}
                        </div>
                      )}
                    </div>
                  )}

                  {isOpen && (
                    <div className="homework-submit-form">
                      <label className="lms-field">
                        <span>Ваше решение *</span>
                        <textarea
                          className="lms-textarea"
                          rows={4}
                          value={answerText}
                          onChange={(event) => setAnswerText(event.target.value)}
                          placeholder="Напишите решение, ответ или краткий комментарий к работе"
                        />
                      </label>
                      <label className="lms-field">
                        <span>Ссылка на файл или фото (необязательно)</span>
                        <input
                          className="lms-input"
                          type="url"
                          value={answerLink}
                          onChange={(event) => setAnswerLink(event.target.value)}
                          placeholder="https://..."
                        />
                      </label>
                      <div className="homework-submit-actions">
                        <button type="button" className="btn btn-outline" onClick={() => setOpenHomeworkId(null)}>Отмена</button>
                        <button type="button" className="btn btn-primary" onClick={() => submitHomework(homework)}>
                          Отправить работу
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="student-hw-footer">
                    <span>Преподаватель: {course?.teacherName}</span>
                    {!submission && !isOpen && (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => openSubmitForm(homework)}>
                        {overdue ? 'Сдать с опозданием' : 'Сдать ДЗ'}
                      </button>
                    )}
                    {submission?.status === 'submitted' && !isOpen && (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openSubmitForm(homework)}>
                        Изменить ответ
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          {filteredHomeworks.length === 0 && (
            <EmptyState
              icon="📝"
              title={homeworkFilter === 'pending' ? 'Все задания сданы' : 'Здесь пока пусто'}
              text={homeworkFilter === 'pending' ? 'Отличная работа! Новые задания появятся после публикации учителем.' : 'В этой категории заданий нет.'}
            />
          )}
        </div>
      )}

      {activeSection === 'schedule' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Расписание занятий</h2>
              <p>{allSchedule.length} занятий в неделю по вашим курсам</p>
            </div>
          </div>

          {allSchedule.length === 0 ? (
            <EmptyState icon="📅" title="Расписание пока не составлено" text="Преподаватель добавит дни и время занятий." />
          ) : (
            <div className="student-schedule-grid">
              {DAYS_OF_WEEK.map((day, index) => {
                const slots = allSchedule
                  .filter((slot) => slot.day === day)
                  .sort((a, b) => a.time.localeCompare(b.time))
                return (
                  <div className={`student-schedule-day ${index === today ? 'today' : ''}`} key={day} data-aos="fade-up" data-aos-delay={index * 35}>
                    <div className="student-schedule-day-head">
                      <strong>{DAYS_SHORT[index]}</strong>
                      <span>{day}</span>
                      {index === today && <em>Сегодня</em>}
                    </div>
                    <div className="student-schedule-day-body">
                      {slots.length === 0 && <span className="week-day-empty">Свободный день</span>}
                      {slots.map((slot, slotIndex) => (
                        <div className="student-schedule-slot" key={`${slot.course.id}-${slotIndex}`} style={{ borderLeftColor: slot.course.color }}>
                          <span>{slot.time}</span>
                          <strong>{slot.course.icon} {slot.course.title}</strong>
                          <small>{formatDuration(slot.course.durationMonths)} · {slot.course.teacherName}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  )
}
