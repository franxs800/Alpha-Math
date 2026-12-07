import React, { useEffect, useState } from 'react'
import { ALL_LESSONS } from '../../data/lessons'
import { ROLE_LABELS, formatDuration, formatLessons, getCourseStudents, getTeacherById } from '../../data/lmsData'
import { IconBook, IconCheckCircle, IconClock, IconPlay, IconUser, IconVideo } from '../icons'

const getCourseLessons = (course) =>
  (course?.lessonIds || [])
    .map((id) => ALL_LESSONS.find((lesson) => lesson.id === Number(id)))
    .filter(Boolean)
    .sort((a, b) => a.id - b.id)

const getCourseProgress = (course, testProgress) => {
  const lessons = getCourseLessons(course)
  let totalTests = 0
  let doneTests = 0
  let completedLessons = 0

  lessons.forEach((lesson) => {
    const total = lesson.tests?.length || 0
    const done = testProgress?.[lesson.id]?.correctCount || 0
    totalTests += total
    doneTests += Math.min(done, total)
    if (total > 0 && done >= Math.ceil(total * 0.8)) completedLessons += 1
  })

  return {
    lessons,
    totalTests,
    doneTests,
    completedLessons,
    percent: totalTests ? Math.round((doneTests / totalTests) * 100) : 0,
  }
}

export const CoursesPage = ({ courses, testProgress, onOpenLesson, onOpenLogin, onOpenDashboard, currentUser }) => {
  const [selectedCourseId, setSelectedCourseId] = useState(null)
  const [activeTab, setActiveTab] = useState('program')

  useEffect(() => {
    setActiveTab('program')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [selectedCourseId])

  const selectedCourse = courses.find((course) => course.id === selectedCourseId) || null

  const totalLessons = courses.reduce((sum, course) => sum + getCourseLessons(course).length, 0)
  const totalMonths = courses.reduce((sum, course) => sum + (Number(course.durationMonths) || 0), 0)
  const isStudent = currentUser?.role === 'student'

  const isEnrolled = (course) =>
    !currentUser || currentUser.role === 'admin' || currentUser.role === 'teacher'
      ? false
      : (course.studentIds || []).includes(currentUser.studentId)

  if (selectedCourse) {
    const lessons = getCourseLessons(selectedCourse)
    const progress = getCourseProgress(selectedCourse, testProgress)
    const teacher = getTeacherById(selectedCourse.teacherId)
    const students = getCourseStudents(selectedCourse)
    const enrolled = isEnrolled(selectedCourse)

    return (
      <div className="courses-page course-detail-page">
        <button type="button" className="course-back-btn" onClick={() => setSelectedCourseId(null)} data-aos="fade-right">
          ← Все курсы
        </button>

        <section
          className="course-detail-hero"
          style={{ '--course-color': selectedCourse.color || '#4f46e5' }}
          data-aos="fade-up"
        >
          <div className="course-detail-orb" />
          <div className="course-detail-hero-main">
            <div className="course-detail-badge-row">
              <span className="course-detail-icon">{selectedCourse.icon || '📘'}</span>
              <span className="course-level-pill">{selectedCourse.level || 'Базовый'}</span>
              {enrolled && <span className="course-enrolled-pill">✓ Вы записаны</span>}
            </div>
            <h1>{selectedCourse.title}</h1>
            <p>{selectedCourse.description}</p>
            <div className="course-hero-chips">
              <span><IconClock /> {formatDuration(selectedCourse.durationMonths)}</span>
              <span><IconBook /> {formatLessons(lessons.length)}</span>
              <span><IconUser /> {selectedCourse.teacherName || teacher?.name || 'Преподаватель'}</span>
              <span><IconVideo /> {progress.totalTests.toLocaleString('ru-RU')} тестов</span>
            </div>
          </div>
          <div className="course-detail-hero-side">
            <div className="course-hero-progress-card">
              <span className="course-hero-progress-label">Общий прогресс курса</span>
              <strong>{progress.percent}%</strong>
              <div className="course-hero-progress-track">
                <div style={{ width: `${progress.percent}%` }} />
              </div>
              <span className="course-hero-progress-caption">
                {progress.completedLessons} из {lessons.length} уроков завершено
              </span>
              <span className="course-start-date">Старт курса: {selectedCourse.createdAt ? new Date(selectedCourse.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : 'по расписанию'}</span>
            </div>
          </div>
        </section>

        {selectedCourse.announcement && (
          <div className="course-announcement" data-aos="fade-up">
            <span>📣</span>
            <div>
              <strong>Объявление преподавателя</strong>
              <p>{selectedCourse.announcement}</p>
            </div>
          </div>
        )}

        <div className="course-detail-grid">
          <div className="course-detail-main">
            <div className="course-detail-tabs" data-aos="fade-up">
              <button
                type="button"
                className={activeTab === 'program' ? 'active' : ''}
                onClick={() => setActiveTab('program')}
              >
                📅 План обучения по месяцам
              </button>
              <button
                type="button"
                className={activeTab === 'lessons' ? 'active' : ''}
                onClick={() => setActiveTab('lessons')}
              >
                📚 Все уроки курса <span>{lessons.length}</span>
              </button>
            </div>

            {activeTab === 'program' && (
              <div className="month-plan-list">
                {(selectedCourse.monthPlan || []).map((month, index) => (
                  <div
                    className="month-plan-card"
                    key={month.month || index}
                    data-aos="fade-up"
                    data-aos-delay={index * 70}
                  >
                    <div className="month-plan-marker">
                      <span>{month.month}</span>
                      <small>месяц</small>
                    </div>
                    <div className="month-plan-content">
                      <h3>{month.title || `Месяц ${month.month}`}</h3>
                      <p>{month.topics || 'Программа месяца будет добавлена преподавателем.'}</p>
                      <div className="month-plan-lessons">
                        {lessons
                          .slice(
                            Math.floor(((month.month - 1) * lessons.length) / Math.max(1, selectedCourse.monthPlan.length)),
                            Math.floor((month.month * lessons.length) / Math.max(1, selectedCourse.monthPlan.length))
                          )
                          .slice(0, 4)
                          .map((lesson) => (
                            <span key={lesson.id}>{lesson.title}</span>
                          ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'lessons' && (
              <div className="course-lessons-list">
                {lessons.map((lesson, index) => {
                  const total = lesson.tests?.length || 0
                  const done = testProgress?.[lesson.id]?.correctCount || 0
                  const lessonPercent = total ? Math.round((done / total) * 100) : 0
                  const isComplete = done >= Math.ceil(total * 0.8)
                  const previousComplete =
                    index === 0 ||
                    (testProgress?.[lessons[index - 1].id]?.correctCount || 0) >=
                      Math.ceil((lessons[index - 1].tests?.length || 1) * 0.8)
                  const isActive = !isComplete && previousComplete

                  return (
                    <div
                      className={`course-lesson-card ${isComplete ? 'completed' : ''} ${isActive ? 'active' : ''}`}
                      key={lesson.id}
                      data-aos="fade-up"
                      data-aos-delay={Math.min(index * 35, 250)}
                    >
                      <div className="course-lesson-index">
                        {isComplete ? <IconCheckCircle /> : <span>{String(index + 1).padStart(2, '0')}</span>}
                      </div>
                      <div className="course-lesson-info">
                        <div className="course-lesson-tags">
                          <span>{lesson.moduleTitle?.split(':')[0] || 'Модуль'}</span>
                          {isActive && <span className="active-lesson-tag">Активный урок</span>}
                          {isComplete && <span className="done-lesson-tag">Пройден</span>}
                        </div>
                        <h3>{lesson.title}</h3>
                        <p>{lesson.subtitle}</p>
                        <div className="course-lesson-meta">
                          <span>⏱ {lesson.duration || '—'}</span>
                          <span>🧠 {total} тестов</span>
                          <span className="course-lesson-progress-label">{done}/{total} решено</span>
                        </div>
                        <div className="course-lesson-progress-track">
                          <div style={{ width: `${lessonPercent}%` }} />
                        </div>
                      </div>
                      <div className="course-lesson-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => onOpenLesson(lesson.id, 'video')}
                        >
                          <IconPlay /> {isActive ? 'Продолжить' : 'Открыть'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => onOpenLesson(lesson.id, 'tests')}
                        >
                          Тесты
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <aside className="course-detail-aside">
            <div className="course-aside-card" data-aos="fade-left">
              <h3>🗓 Расписание курса</h3>
              <div className="course-schedule-list">
                {(selectedCourse.schedule || []).length === 0 && <p className="muted-text">Расписание уточняется.</p>}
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
                <div className="course-teacher-avatar">{(selectedCourse.teacherName || teacher?.name || 'П')[0]}</div>
                <div>
                  <strong>{selectedCourse.teacherName || teacher?.name}</strong>
                  <span>{teacher?.subject || 'Преподаватель математики'}</span>
                </div>
              </div>
            </div>

            <div className="course-aside-card" data-aos="fade-left" data-aos-delay="80">
              <h3>👥 Ученики курса</h3>
              <div className="course-students-stack">
                {students.slice(0, 5).map((student) => (
                  <span key={student.id} title={student.name} className="course-student-avatar">
                    {student.name[0]}
                  </span>
                ))}
                {students.length > 5 && <span className="course-students-more">+{students.length - 5}</span>}
              </div>
              <p className="course-students-caption">{students.length} учеников занимаются на курсе</p>
            </div>

            <div className="course-aside-cta" data-aos="fade-left" data-aos-delay="160">
              {!currentUser && (
                <>
                  <h3>Хотите учиться?</h3>
                  <p>Войдите как ученик, чтобы видеть свои уроки, активные занятия и домашние задания.</p>
                  <button type="button" className="btn btn-primary btn-block" onClick={() => onOpenLogin('student')}>
                    Войти в кабинет
                  </button>
                </>
              )}
              {isStudent && (
                <>
                  <h3>Личный кабинет</h3>
                  <p>Следите за активными уроками и сдавайте домашние задания в своём кабинете.</p>
                  <button type="button" className="btn btn-primary btn-block" onClick={onOpenDashboard}>
                    Перейти в кабинет
                  </button>
                </>
              )}
              {currentUser && !isStudent && (
                <>
                  <h3>Панель управления</h3>
                  <p>Управляйте курсами и занятиями в личном кабинете {ROLE_LABELS[currentUser.role].toLowerCase()}.</p>
                  <button type="button" className="btn btn-primary btn-block" onClick={onOpenDashboard}>
                    Открыть кабинет
                  </button>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    )
  }

  return (
    <div className="courses-page">
      <section className="courses-hero" data-aos="fade-up">
        <div className="courses-hero-orb" />
        <div className="courses-hero-content">
          <span className="courses-hero-badge">🎓 Обучение по курсам</span>
          <h1>Все уроки — в отдельных курсах</h1>
          <p>
            Выберите курс и изучайте уроки в логическом порядке: программа по месяцам, видео, теория,
            интерактивные тесты и домашние задания.
          </p>
          <div className="courses-hero-stats">
            <div><strong>{courses.length}</strong><span>курсов</span></div>
            <div><strong>{totalLessons}</strong><span>уроков</span></div>
            <div><strong>{totalMonths}</strong><span>месяцев обучения</span></div>
            <div><strong>3</strong><span>роли доступа</span></div>
          </div>
        </div>
        <div className="courses-hero-side">
          <div className="courses-hero-card">
            <span className="courses-hero-card-icon">∑</span>
            <h3>Единый учебный маршрут</h3>
            <p>Уроки каждого курса закреплены за своим преподавателем, планом и расписанием.</p>
            {!currentUser ? (
              <button className="btn btn-primary btn-block" onClick={() => onOpenLogin('student')}>
                Войти в систему
              </button>
            ) : (
              <button className="btn btn-primary btn-block" onClick={onOpenDashboard}>
                Открыть мой кабинет
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="courses-section-head" data-aos="fade-up">
        <div>
          <h2>Курсы платформы</h2>
          <p>Каждый курс — законченная программа со своим планом, уроками и преподавателем.</p>
        </div>
        <span className="courses-count-pill">{courses.length} курсов · {totalLessons} уроков</span>
      </div>

      <div className="courses-grid">
        {courses.map((course, index) => {
          const progress = getCourseProgress(course, testProgress)
          const enrolled = isEnrolled(course)
          return (
            <article
              className="course-card"
              key={course.id}
              style={{ '--course-color': course.color || '#4f46e5' }}
              data-aos="fade-up"
              data-aos-delay={Math.min(index * 70, 350)}
            >
              <div className="course-card-glow" />
              <div className="course-card-top">
                <span className="course-card-icon">{course.icon || '📘'}</span>
                <div className="course-card-badges">
                  <span className="course-level-pill">{course.level || 'Базовый'}</span>
                  {enrolled && <span className="course-enrolled-pill">✓ Мой курс</span>}
                </div>
              </div>

              <h3>{course.title}</h3>
              <p className="course-card-description">{course.description}</p>

              <div className="course-card-meta">
                <span><IconClock /> {formatDuration(course.durationMonths)}</span>
                <span><IconBook /> {formatLessons(progress.lessons.length)}</span>
                <span><IconUser /> {course.teacherName}</span>
              </div>

              <div className="course-card-schedule">
                {(course.schedule || []).slice(0, 2).map((slot, slotIndex) => (
                  <span key={`${slot.day}-${slotIndex}`}>{slot.day.slice(0, 2)} · {slot.time}</span>
                ))}
              </div>

              <div className="course-card-progress">
                <div className="course-card-progress-label">
                  <span>Прогресс курса</span>
                  <strong>{progress.percent}%</strong>
                </div>
                <div className="course-card-progress-track">
                  <div style={{ width: `${progress.percent}%` }} />
                </div>
                <span className="course-card-progress-detail">
                  {progress.completedLessons} из {progress.lessons.length} уроков завершено
                </span>
              </div>

              <div className="course-card-footer">
                <div className="course-card-plan-info">
                  <span>План обучения</span>
                  <strong>{course.monthPlan?.length || 0} мес. программы</strong>
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setSelectedCourseId(course.id)}
                >
                  Открыть курс →
                </button>
              </div>
            </article>
          )
        })}
      </div>

      {courses.length === 0 && (
        <div className="catalog-empty-state">
          <h3>Курсов пока нет</h3>
          <p>Администратор может добавить первый курс в панели управления.</p>
        </div>
      )}
    </div>
  )
}
