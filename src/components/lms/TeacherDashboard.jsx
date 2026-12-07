import React, { useEffect, useMemo, useState } from 'react'
import { ALL_LESSONS } from '../../data/lessons'
import {
  ATTENDANCE_STATUSES,
  DAYS_OF_WEEK,
  DAYS_SHORT,
  addDays,
  formatDateRu,
  formatDateShortRu,
  formatDuration,
  formatLessons,
  getAttendanceRate,
  getCourseStudents,
  toISODate,
  todayISO,
} from '../../data/lmsData'
import { DashboardShell, EmptyState, LmsModal, MiniProgress, MonthPlanEditor, ScheduleEditor } from './ui'

const normalizePlan = (months, plan) =>
  Array.from({ length: Math.max(1, months) }, (_, index) => {
    const existing = (plan || []).find((item) => item.month === index + 1) || (plan || [])[index]
    return {
      month: index + 1,
      title: existing?.title || '',
      topics: existing?.topics || '',
    }
  })

const getCourseLessons = (course) =>
  (course?.lessonIds || [])
    .map((id) => ALL_LESSONS.find((lesson) => lesson.id === Number(id)))
    .filter(Boolean)
    .sort((a, b) => a.id - b.id)

const dayIndexToday = () => (new Date().getDay() + 6) % 7

const CourseInfoEditor = ({ course, onClose, onSave }) => {
  const [form, setForm] = useState({
    description: course.description || '',
    announcement: course.announcement || '',
    durationMonths: course.durationMonths || 2,
    level: course.level || 'Начальный',
    schedule: course.schedule?.length ? course.schedule : [{ day: 'Понедельник', time: '18:00' }],
    monthPlan: normalizePlan(course.durationMonths || 1, course.monthPlan),
  })
  const [error, setError] = useState('')

  const changeDuration = (value) => {
    const months = Math.max(1, Math.min(12, Number(value) || 1))
    setForm((prev) => ({
      ...prev,
      durationMonths: months,
      monthPlan: normalizePlan(months, prev.monthPlan),
    }))
  }

  const handleSave = () => {
    if (!form.description.trim()) {
      setError('Добавьте описание курса')
      return
    }
    onSave({
      ...course,
      description: form.description.trim(),
      announcement: form.announcement.trim(),
      durationMonths: form.durationMonths,
      level: form.level,
      schedule: form.schedule.filter((slot) => slot.day && slot.time),
      monthPlan: normalizePlan(form.durationMonths, form.monthPlan).map((month) => ({
        ...month,
        title: month.title.trim() || `Месяц ${month.month}`,
        topics: month.topics.trim() || 'Темы месяца уточняются.',
      })),
    })
  }

  return (
    <LmsModal
      title={`Информация о курсе «${course.title}»`}
      subtitle="Учитель может дополнить описание, программу и расписание"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>Отмена</button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>Сохранить</button>
        </>
      }
    >
      {error && <div className="lms-error">{error}</div>}
      <div className="course-editor">
        <label className="lms-field">
          <span>Описание курса</span>
          <textarea
            className="lms-textarea"
            rows={3}
            value={form.description}
            onChange={(event) => {
              setForm({ ...form, description: event.target.value })
              setError('')
            }}
          />
        </label>
        <label className="lms-field">
          <span>Объявление для учеников</span>
          <textarea
            className="lms-textarea"
            rows={2}
            value={form.announcement}
            onChange={(event) => setForm({ ...form, announcement: event.target.value })}
            placeholder="Например, приносите тетрадь и линейку"
          />
        </label>
        <div className="lms-form-grid">
          <label className="lms-field">
            <span>Продолжительность, месяцев</span>
            <input
              className="lms-input"
              type="number"
              min="1"
              max="12"
              value={form.durationMonths}
              onChange={(event) => changeDuration(event.target.value)}
            />
            <small className="lms-hint">{formatDuration(form.durationMonths)}</small>
          </label>
          <label className="lms-field">
            <span>Уровень</span>
            <select
              className="lms-select"
              value={form.level}
              onChange={(event) => setForm({ ...form, level: event.target.value })}
            >
              {['Начальный', 'Средний', 'Продвинутый', 'Олимпиадный'].map((level) => (
                <option key={level}>{level}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="editor-section">
          <div className="editor-section-head"><h3>Расписание занятий</h3></div>
          <ScheduleEditor value={form.schedule} onChange={(schedule) => setForm({ ...form, schedule })} />
        </div>
        <div className="editor-section">
          <div className="editor-section-head"><h3>План обучения по месяцам</h3></div>
          <MonthPlanEditor
            months={form.durationMonths}
            value={form.monthPlan}
            onChange={(monthPlan) => setForm({ ...form, monthPlan })}
          />
        </div>
      </div>
    </LmsModal>
  )
}

const SubmissionGrader = ({ student, submission, homeworkId, onGrade, onToast }) => {
  const [grade, setGrade] = useState(submission?.grade || '')
  const [feedback, setFeedback] = useState(submission?.feedback || '')
  const [saved, setSaved] = useState(false)

  if (!submission) {
    return (
      <div className="submission-row missing">
        <span className="submission-student-avatar muted">{student.name[0]}</span>
        <div className="submission-main">
          <strong>{student.name}</strong>
          <span>Работа ещё не сдана</span>
        </div>
        <span className="lms-status status-neutral">Не сдано</span>
      </div>
    )
  }

  return (
    <div className="submission-row">
      <span className="submission-student-avatar">{student.name[0]}</span>
      <div className="submission-main">
        <div className="submission-head">
          <strong>{student.name}</strong>
          <span className={`lms-status ${submission.status === 'graded' ? 'status-success' : 'status-info'}`}>
            {submission.status === 'graded' ? `Оценено: ${submission.grade}` : 'На проверке'}
          </span>
        </div>
        <p className="submission-text">{submission.text || 'Ученик приложил решение без текстового комментария.'}</p>
        <span className="submission-date">Сдано: {formatDateShortRu(submission.submittedAt)}</span>

        <div className="submission-grade-row">
          <select
            className="lms-select"
            value={grade}
            onChange={(event) => {
              setGrade(event.target.value)
              setSaved(false)
            }}
          >
            <option value="">Оценка</option>
            <option value="5">5 — отлично</option>
            <option value="4">4 — хорошо</option>
            <option value="3">3 — удовл.</option>
            <option value="2">2 — требуется доработка</option>
          </select>
          <input
            className="lms-input"
            type="text"
            value={feedback}
            onChange={(event) => {
              setFeedback(event.target.value)
              setSaved(false)
            }}
            placeholder="Комментарий к работе"
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!grade}
            onClick={() => {
              onGrade(homeworkId, student.id, grade, feedback.trim())
              setSaved(true)
              onToast?.(`Оценка для ${student.name} сохранена`, 'success')
            }}
          >
            {saved ? '✓ Сохранено' : 'Оценить'}
          </button>
        </div>
      </div>
    </div>
  )
}

export const TeacherDashboard = ({
  user,
  courses,
  homeworks,
  attendance,
  onUpdateCourse,
  onMarkAttendance,
  onMarkAllAttendance,
  onAddHomework,
  onGradeSubmission,
  onDeleteHomework,
  onToast,
  onLogout,
  onGoSite,
  onOpenLesson,
}) => {
  const [activeSection, setActiveSection] = useState('overview')
  const [editingCourse, setEditingCourse] = useState(null)
  const [expandedCourseId, setExpandedCourseId] = useState(null)
  const [attendanceCourseId, setAttendanceCourseId] = useState('')
  const [attendanceDate, setAttendanceDate] = useState(todayISO())
  const [expandedHomeworkId, setExpandedHomeworkId] = useState(null)
  const [homeworkError, setHomeworkError] = useState('')
  const [homeworkForm, setHomeworkForm] = useState({
    courseId: '',
    lessonId: '',
    title: '',
    description: '',
    dueDate: toISODate(addDays(new Date(), 7)),
  })

  const myCourses = useMemo(
    () => courses.filter((course) => course.teacherId === user?.teacherId),
    [courses, user?.teacherId]
  )

  const myHomeworks = useMemo(
    () => homeworks.filter((homework) => myCourses.some((course) => course.id === homework.courseId)),
    [homeworks, myCourses]
  )

  useEffect(() => {
    if (myCourses.length && !myCourses.some((course) => course.id === attendanceCourseId)) {
      setAttendanceCourseId(myCourses[0].id)
    }
  }, [myCourses, attendanceCourseId])

  useEffect(() => {
    if (myCourses.length && !myCourses.some((course) => course.id === homeworkForm.courseId)) {
      const firstCourse = myCourses[0]
      setHomeworkForm((prev) => ({
        ...prev,
        courseId: firstCourse.id,
        lessonId: String(firstCourse.lessonIds?.[0] || ''),
      }))
    }
  }, [myCourses, homeworkForm.courseId])

  const selectedAttendanceCourse = myCourses.find((course) => course.id === attendanceCourseId) || null
  const attendanceStudents = getCourseStudents(selectedAttendanceCourse)
  const marks = attendance?.[attendanceCourseId]?.[attendanceDate] || {}
  const attendanceStats = {
    present: Object.values(marks).filter((value) => value === 'present').length,
    late: Object.values(marks).filter((value) => value === 'late').length,
    absent: Object.values(marks).filter((value) => value === 'absent').length,
    excused: Object.values(marks).filter((value) => value === 'excused').length,
  }

  const allSchedule = useMemo(
    () =>
      myCourses.flatMap((course) =>
        (course.schedule || []).map((slot) => ({
          course,
          day: slot.day,
          time: slot.time,
        }))
      ),
    [myCourses]
  )

  const today = dayIndexToday()
  const todaySchedule = allSchedule
    .filter((slot) => DAYS_OF_WEEK.indexOf(slot.day) === today)
    .sort((a, b) => a.time.localeCompare(b.time))

  const totalStudents = new Set(myCourses.flatMap((course) => course.studentIds || [])).size
  const pendingCount = myHomeworks.reduce(
    (sum, homework) => sum + Object.values(homework.submissions || {}).filter((item) => item.status === 'submitted').length,
    0
  )

  const homeworkCourse = myCourses.find((course) => course.id === homeworkForm.courseId) || null
  const homeworkLessonOptions = getCourseLessons(homeworkCourse)

  const handleCreateHomework = () => {
    if (!homeworkForm.title.trim() || !homeworkForm.description.trim() || !homeworkForm.courseId || !homeworkForm.lessonId) {
      setHomeworkError('Заполните курс, урок, название и задание')
      return
    }
    const lesson = ALL_LESSONS.find((item) => item.id === Number(homeworkForm.lessonId))
    onAddHomework({
      id: `hw-${Date.now()}`,
      courseId: homeworkForm.courseId,
      lessonId: Number(homeworkForm.lessonId),
      title: homeworkForm.title.trim(),
      description: homeworkForm.description.trim(),
      dueDate: homeworkForm.dueDate,
      createdAt: todayISO(),
      assignedBy: user.name,
      lessonTitle: lesson?.title || '',
      submissions: {},
    })
    onToast?.('Домашнее задание опубликовано для учеников', 'success')
    setHomeworkError('')
    setHomeworkForm((prev) => ({
      ...prev,
      title: '',
      description: '',
      dueDate: toISODate(addDays(new Date(), 7)),
    }))
  }

  const handleSaveCourse = (course) => {
    onUpdateCourse(course)
    setEditingCourse(null)
    onToast?.('Информация о курсе обновлена', 'success')
  }

  const navItems = [
    { id: 'overview', label: 'Обзор', icon: '📊' },
    { id: 'schedule', label: 'Расписание', icon: '🗓' },
    { id: 'courses', label: 'Мои курсы', icon: '📚', badge: myCourses.length },
    { id: 'attendance', label: 'Посещаемость', icon: '✅' },
    { id: 'homework', label: 'Домашние задания', icon: '📝', badge: pendingCount || null },
  ]

  const sectionSubtitles = {
    overview: 'Ваши курсы, ученики и задачи на сегодня',
    schedule: 'Расписание всех курсов на неделю',
    courses: 'Программа курса, уроки и учебные материалы',
    attendance: 'Отметка учеников и статистика посещений',
    homework: 'Задания по темам уроков и проверка работ',
  }

  return (
    <DashboardShell
      user={user}
      role="teacher"
      roleTitle="Преподаватель математики"
      sectionSubtitle={sectionSubtitles[activeSection]}
      navItems={navItems}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      onLogout={onLogout}
      onGoSite={onGoSite}
    >
      {activeSection === 'overview' && (
        <div className="portal-page">
          <section className="portal-welcome" data-aos="fade-up">
            <div>
              <span className="portal-welcome-eyebrow">Кабинет учителя</span>
              <h2>Добрый день, {user.name.split(' ')[0]}!</h2>
              <p>Сегодня {new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}. Проверьте расписание и работы учеников.</p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={() => setActiveSection('homework')}
            >
              📝 Дать домашнее задание
            </button>
          </section>

          <div className="dash-stats-grid">
            <div className="dash-stat-card" data-aos="fade-up">
              <span className="dash-stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>📚</span>
              <div><strong>{myCourses.length}</strong><span>курсов ведёт</span></div>
            </div>
            <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="60">
              <span className="dash-stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>🎓</span>
              <div><strong>{totalStudents}</strong><span>учеников</span></div>
            </div>
            <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="120">
              <span className="dash-stat-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>📝</span>
              <div><strong>{myHomeworks.length}</strong><span>домашних заданий</span></div>
            </div>
            <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="180">
              <span className="dash-stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>⏳</span>
              <div><strong>{pendingCount}</strong><span>работ на проверку</span></div>
            </div>
          </div>

          <div className="dash-two-col">
            <div className="dash-panel" data-aos="fade-up">
              <div className="dash-panel-head">
                <h3>Расписание на сегодня</h3>
                <button type="button" className="dash-link-btn" onClick={() => setActiveSection('schedule')}>Вся неделя →</button>
              </div>
              {todaySchedule.length === 0 ? (
                <EmptyState icon="☕" title="Сегодня занятий нет" text="Свободный день — отличное время проверить домашние задания." />
              ) : (
                <div className="today-schedule-list">
                  {todaySchedule.map((slot, index) => (
                    <div className="today-schedule-row" key={`${slot.course.id}-${index}`}>
                      <div className="today-schedule-time">{slot.time}</div>
                      <span className="today-schedule-line" style={{ background: slot.course.color }} />
                      <div className="today-schedule-info">
                        <strong>{slot.course.icon} {slot.course.title}</strong>
                        <span>{slot.course.level} · {formatLessons(slot.course.lessonIds?.length || 0)}</span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingCourse(slot.course)
                          setActiveSection('courses')
                        }}
                      >
                        Информация
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="dash-panel" data-aos="fade-up" data-aos-delay="60">
              <div className="dash-panel-head">
                <h3>Работы на проверку</h3>
                <button type="button" className="dash-link-btn" onClick={() => setActiveSection('homework')}>Все задания →</button>
              </div>
              {pendingCount === 0 ? (
                <EmptyState icon="✅" title="Всё проверено" text="Новые сданные работы появятся здесь." />
              ) : (
                <div className="pending-submissions-list">
                  {myHomeworks.flatMap((homework) => {
                    const course = myCourses.find((item) => item.id === homework.courseId)
                    return Object.entries(homework.submissions || {})
                      .filter(([, submission]) => submission.status === 'submitted')
                      .map(([studentId, submission]) => {
                        const student = getCourseStudents(course).find((item) => item.id === studentId)
                        return (
                          <div className="pending-submission-row" key={`${homework.id}-${studentId}`}>
                            <span className="table-avatar">{student?.name?.[0] || 'У'}</span>
                            <div>
                              <strong>{student?.name || 'Ученик'}</strong>
                              <span>{homework.title} · {formatDateShortRu(submission.submittedAt)}</span>
                            </div>
                            <button type="button" className="dash-link-btn" onClick={() => setActiveSection('homework')}>Проверить</button>
                          </div>
                        )
                      })
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="dash-panel" data-aos="fade-up">
            <div className="dash-panel-head">
              <h3>Мои курсы</h3>
              <button type="button" className="dash-link-btn" onClick={() => setActiveSection('courses')}>Управлять →</button>
            </div>
            <div className="teacher-mini-course-grid">
              {myCourses.map((course) => {
                const students = course.studentIds?.length || 0
                const lessons = course.lessonIds?.length || 0
                return (
                  <button
                    key={course.id}
                    type="button"
                    className="teacher-mini-course"
                    style={{ '--course-color': course.color }}
                    onClick={() => setActiveSection('courses')}
                  >
                    <span className="teacher-mini-icon">{course.icon}</span>
                    <div>
                      <strong>{course.title}</strong>
                      <span>{formatDuration(course.durationMonths)} · {lessons} уроков · {students} учеников</span>
                    </div>
                    <span className="teacher-mini-arrow">→</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {activeSection === 'schedule' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Расписание курсов</h2>
              <p>{allSchedule.length} занятий в неделю · изменить расписание можно в информации о курсе</p>
            </div>
          </div>

          <div className="week-schedule-grid">
            {DAYS_OF_WEEK.map((day, index) => {
              const slots = allSchedule
                .filter((slot) => slot.day === day)
                .sort((a, b) => a.time.localeCompare(b.time))
              return (
                <div
                  className={`week-day-column ${index === today ? 'today' : ''}`}
                  key={day}
                  data-aos="fade-up"
                  data-aos-delay={index * 40}
                >
                  <div className="week-day-head">
                    <strong>{DAYS_SHORT[index]}</strong>
                    <span>{day}</span>
                    {index === today && <em>Сегодня</em>}
                  </div>
                  <div className="week-day-body">
                    {slots.length === 0 && <span className="week-day-empty">Нет занятий</span>}
                    {slots.map((slot, slotIndex) => (
                      <div
                        className="week-lesson-card"
                        key={`${slot.course.id}-${slotIndex}`}
                        style={{ borderLeftColor: slot.course.color }}
                      >
                        <span className="week-lesson-time">{slot.time}</span>
                        <strong>{slot.course.icon} {slot.course.title}</strong>
                        <span>{slot.course.level} · {formatLessons(slot.course.lessonIds?.length || 0)}</span>
                        <button type="button" onClick={() => setEditingCourse(slot.course)}>Изменить →</button>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {activeSection === 'courses' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Мои курсы</h2>
              <p>{myCourses.length} курсов · добавьте информацию, программу и расписание</p>
            </div>
          </div>

          <div className="teacher-course-list">
            {myCourses.map((course, index) => {
              const lessons = getCourseLessons(course)
              const expanded = expandedCourseId === course.id
              const students = getCourseStudents(course)
              return (
                <article className="teacher-course-card" key={course.id} data-aos="fade-up" data-aos-delay={Math.min(index * 50, 250)}>
                  <div className="teacher-course-head">
                    <span className="teacher-course-icon" style={{ background: `${course.color}18`, color: course.color }}>
                      {course.icon || '📘'}
                    </span>
                    <div className="teacher-course-title">
                      <div>
                        <h3>{course.title}</h3>
                        <span className="lms-status status-neutral">{course.level}</span>
                      </div>
                      <p>{course.description}</p>
                    </div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditingCourse(course)}>
                      ✎ Информация о курсе
                    </button>
                  </div>

                  <div className="teacher-course-meta">
                    <span>⏱ {formatDuration(course.durationMonths)}</span>
                    <span>📚 {formatLessons(lessons.length)}</span>
                    <span>👥 {students.length} учеников</span>
                    <span>🗓 {(course.schedule || []).map((slot) => `${slot.day.slice(0, 2)} ${slot.time}`).join(' · ')}</span>
                  </div>

                  <div className="teacher-course-plan">
                    {(course.monthPlan || []).map((month) => (
                      <div key={month.month}>
                        <strong>Месяц {month.month}</strong>
                        <span>{month.title}</span>
                        <p>{month.topics}</p>
                      </div>
                    ))}
                  </div>

                  <div className="teacher-course-footer">
                    <button
                      type="button"
                      className="dash-link-btn"
                      onClick={() => setExpandedCourseId(expanded ? null : course.id)}
                    >
                      {expanded ? 'Свернуть уроки ↑' : `Все уроки курса (${lessons.length}) ↓`}
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        setHomeworkForm((prev) => ({
                          ...prev,
                          courseId: course.id,
                          lessonId: String(lessons[0]?.id || ''),
                        }))
                        setActiveSection('homework')
                      }}
                    >
                      📝 Дать ДЗ
                    </button>
                  </div>

                  {expanded && (
                    <div className="teacher-lessons-list">
                      {lessons.map((lesson, lessonIndex) => (
                        <div className="teacher-lesson-row" key={lesson.id}>
                          <span>{String(lessonIndex + 1).padStart(2, '0')}</span>
                          <div>
                            <strong>{lesson.title}</strong>
                            <small>{lesson.moduleTitle} · {lesson.tests?.length || 0} тестов</small>
                          </div>
                          <button type="button" className="dash-link-btn" onClick={() => onOpenLesson?.(lesson.id, 'theory')}>
                            Открыть урок →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </div>

          {myCourses.length === 0 && (
            <EmptyState
              icon="📚"
              title="Курсы не назначены"
              text="Администратор закрепит за вами курсы, и они появятся здесь."
            />
          )}
        </div>
      )}

      {activeSection === 'attendance' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Посещаемость учеников</h2>
              <p>Выберите курс и дату, затем отметьте присутствие каждого ученика</p>
            </div>
          </div>

          {myCourses.length === 0 ? (
            <EmptyState icon="✅" title="Нет курсов" text="Посещаемость станет доступна после назначения курса." />
          ) : (
            <>
              <div className="attendance-toolbar" data-aos="fade-up">
                <label className="lms-field">
                  <span>Курс</span>
                  <select
                    className="lms-select"
                    value={attendanceCourseId}
                    onChange={(event) => setAttendanceCourseId(event.target.value)}
                  >
                    {myCourses.map((course) => (
                      <option key={course.id} value={course.id}>{course.icon} {course.title}</option>
                    ))}
                  </select>
                </label>
                <label className="lms-field">
                  <span>Дата занятия</span>
                  <input
                    className="lms-input"
                    type="date"
                    value={attendanceDate}
                    onChange={(event) => setAttendanceDate(event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    onMarkAllAttendance(attendanceCourseId, attendanceDate, attendanceStudents.map((student) => student.id), 'present')
                    onToast?.('Все ученики отмечены присутствующими', 'success')
                  }}
                >
                  ✓ Отметить всех
                </button>
              </div>

              <div className="attendance-stats-row" data-aos="fade-up">
                <div><span className="dot present" /> Присутствовали <strong>{attendanceStats.present}</strong></div>
                <div><span className="dot late" /> Опоздали <strong>{attendanceStats.late}</strong></div>
                <div><span className="dot absent" /> Отсутствовали <strong>{attendanceStats.absent}</strong></div>
                <div><span className="dot excused" /> Уважительная причина <strong>{attendanceStats.excused}</strong></div>
              </div>

              <div className="dash-panel" data-aos="fade-up">
                <div className="dash-panel-head">
                  <h3>{selectedAttendanceCourse?.title} · {formatDateRu(attendanceDate)}</h3>
                  <span className="muted-text">{attendanceStudents.length} учеников</span>
                </div>
                <div className="attendance-list">
                  {attendanceStudents.map((student) => {
                    const status = marks[student.id]
                    const rate = getAttendanceRate(attendance, attendanceCourseId, student.id)
                    return (
                      <div className="attendance-student-row" key={student.id}>
                        <div className="table-person">
                          <span className="table-avatar">{student.name[0]}</span>
                          <div>
                            <strong>{student.name}</strong>
                            <small>{student.grade} · посещаемость {rate === null ? '—' : `${rate}%`}</small>
                          </div>
                        </div>
                        <div className="attendance-status-buttons">
                          {Object.entries(ATTENDANCE_STATUSES).map(([key, meta]) => (
                            <button
                              type="button"
                              key={key}
                              className={status === key ? 'active' : ''}
                              style={{
                                '--status-color': meta.color,
                                '--status-bg': meta.bg,
                              }}
                              onClick={() => onMarkAttendance(attendanceCourseId, attendanceDate, student.id, key)}
                              title={meta.label}
                            >
                              {meta.short}
                            </button>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
                {attendanceStudents.length === 0 && <EmptyState icon="👥" title="На курсе нет учеников" />}
              </div>
            </>
          )}
        </div>
      )}

      {activeSection === 'homework' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Домашние задания</h2>
              <p>Давайте задания по теме урока и проверяйте решения учеников</p>
            </div>
            <span className="lms-status status-info">{myHomeworks.length} заданий</span>
          </div>

          <div className="homework-create-card" data-aos="fade-up">
            <div className="homework-create-head">
              <span className="homework-create-icon">📝</span>
              <div>
                <h3>Новое домашнее задание</h3>
                <p>Задание увидят все ученики выбранного курса</p>
              </div>
            </div>

            <div className="lms-form-grid">
              <label className="lms-field">
                <span>Курс *</span>
                <select
                  className="lms-select"
                  value={homeworkForm.courseId}
                  onChange={(event) => {
                    const course = myCourses.find((item) => item.id === event.target.value)
                    setHomeworkForm((prev) => ({
                      ...prev,
                      courseId: event.target.value,
                      lessonId: String(course?.lessonIds?.[0] || ''),
                    }))
                  }}
                >
                  {myCourses.map((course) => (
                    <option key={course.id} value={course.id}>{course.icon} {course.title}</option>
                  ))}
                </select>
              </label>
              <label className="lms-field">
                <span>Тема урока *</span>
                <select
                  className="lms-select"
                  value={homeworkForm.lessonId}
                  onChange={(event) => setHomeworkForm((prev) => ({ ...prev, lessonId: event.target.value }))}
                >
                  {homeworkLessonOptions.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>{lesson.id}. {lesson.title}</option>
                  ))}
                </select>
              </label>
              <label className="lms-field">
                <span>Срок сдачи *</span>
                <input
                  className="lms-input"
                  type="date"
                  value={homeworkForm.dueDate}
                  onChange={(event) => setHomeworkForm((prev) => ({ ...prev, dueDate: event.target.value }))}
                />
              </label>
              <label className="lms-field lms-span-2">
                <span>Название задания *</span>
                <input
                  className="lms-input"
                  type="text"
                  value={homeworkForm.title}
                  onChange={(event) => setHomeworkForm((prev) => ({ ...prev, title: event.target.value }))}
                  placeholder="Например, Домашняя работа: действия с дробями"
                />
              </label>
              <label className="lms-field lms-span-2">
                <span>Задание *</span>
                <textarea
                  className="lms-textarea"
                  rows={3}
                  value={homeworkForm.description}
                  onChange={(event) => setHomeworkForm((prev) => ({ ...prev, description: event.target.value }))}
                  placeholder="Опишите, что нужно сделать, какие номера решить и как оформить работу"
                />
              </label>
            </div>

            {homeworkError && <div className="lms-error">{homeworkError}</div>}

            <div className="homework-create-actions">
              <button type="button" className="btn btn-primary" onClick={handleCreateHomework}>
                Опубликовать задание
              </button>
            </div>
          </div>

          <div className="homework-teacher-list">
            {[...myHomeworks]
              .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
              .map((homework, index) => {
                const course = myCourses.find((item) => item.id === homework.courseId)
                const lesson = ALL_LESSONS.find((item) => item.id === Number(homework.lessonId))
                const courseStudents = getCourseStudents(course)
                const submitted = Object.values(homework.submissions || {})
                const expanded = expandedHomeworkId === homework.id
                return (
                  <article className="homework-teacher-card" key={homework.id} data-aos="fade-up" data-aos-delay={Math.min(index * 40, 200)}>
                    <div className="homework-teacher-head">
                      <div className="homework-teacher-title">
                        <span className="homework-lesson-badge">Урок {homework.lessonId}</span>
                        <h3>{homework.title}</h3>
                        <p>{course?.title} · {lesson?.title || 'Тема урока'}</p>
                      </div>
                      <div className="homework-teacher-meta">
                        <span>📅 до {formatDateShortRu(homework.dueDate)}</span>
                        <span className={`lms-status ${submitted.filter((item) => item.status === 'submitted').length ? 'status-warning' : 'status-success'}`}>
                          {submitted.length} сдали
                        </span>
                        <button type="button" className="homework-delete-btn" onClick={() => {
                          if (window.confirm('Удалить домашнее задание?')) {
                            onDeleteHomework(homework.id)
                            onToast?.('Задание удалено', 'info')
                          }
                        }}>🗑</button>
                      </div>
                    </div>
                    <p className="homework-teacher-description">{homework.description}</p>
                    <div className="homework-teacher-footer">
                      <span>Сдали {submitted.length} из {courseStudents.length} учеников</span>
                      <MiniProgress
                        value={(submitted.length / Math.max(1, courseStudents.length)) * 100}
                        color="#10b981"
                      />
                      <button type="button" className="dash-link-btn" onClick={() => setExpandedHomeworkId(expanded ? null : homework.id)}>
                        {expanded ? 'Скрыть работы ↑' : 'Проверить работы ↓'}
                      </button>
                    </div>
                    {expanded && (
                      <div className="submissions-list">
                        {courseStudents.map((student) => (
                          <SubmissionGrader
                            key={student.id}
                            student={student}
                            submission={homework.submissions?.[student.id]}
                            homeworkId={homework.id}
                            onGrade={onGradeSubmission}
                            onToast={onToast}
                          />
                        ))}
                        {courseStudents.length === 0 && <EmptyState icon="👥" title="Нет учеников на курсе" />}
                      </div>
                    )}
                  </article>
                )
              })}
          </div>

          {myHomeworks.length === 0 && (
            <EmptyState
              icon="📝"
              title="Домашних заданий пока нет"
              text="Создайте первое задание по теме урока в форме выше."
            />
          )}
        </div>
      )}

      {editingCourse && (
        <CourseInfoEditor
          course={editingCourse}
          onClose={() => setEditingCourse(null)}
          onSave={handleSaveCourse}
        />
      )}
    </DashboardShell>
  )
}
