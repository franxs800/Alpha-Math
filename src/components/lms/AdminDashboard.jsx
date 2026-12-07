import React, { useMemo, useState } from 'react'
import { ALL_LESSONS } from '../../data/lessons'
import {
  ATTENDANCE_STATUSES,
  STUDENTS,
  TEACHERS,
  formatDateShortRu,
  formatDuration,
  formatLessons,
  getAttendanceRate,
  getStudentById,
  getTeacherById,
  todayISO,
} from '../../data/lmsData'
import { DashboardShell, EmptyState, LmsModal, MiniProgress, MonthPlanEditor, ScheduleEditor } from './ui'

const LEVELS = ['Начальный', 'Средний', 'Продвинутый', 'Олимпиадный']
const COURSE_COLORS = ['#4f46e5', '#059669', '#2563eb', '#9333ea', '#d97706', '#db2777', '#0891b2', '#ea580c']
const COURSE_ICONS = ['📘', '🔢', '📐', '📈', '🌀', '🎯', '🏆', '🧮', '🎓', '📊']

const getCourseLessons = (course) =>
  (course.lessonIds || [])
    .map((id) => ALL_LESSONS.find((lesson) => lesson.id === Number(id)))
    .filter(Boolean)
    .sort((a, b) => a.id - b.id)

const normalizePlan = (months, plan) =>
  Array.from({ length: Math.max(1, months) }, (_, index) => {
    const existing = (plan || []).find((item) => item.month === index + 1) || (plan || [])[index]
    return {
      month: index + 1,
      title: existing?.title || '',
      topics: existing?.topics || '',
    }
  })

const CourseEditor = ({ course, courses, onClose, onSave }) => {
  const [form, setForm] = useState(() => {
    if (course) {
      return {
        ...course,
        schedule: course.schedule?.length ? course.schedule : [{ day: 'Понедельник', time: '18:00' }],
        monthPlan: normalizePlan(course.durationMonths || 1, course.monthPlan),
        studentIds: course.studentIds || [],
        lessonIds: course.lessonIds || [],
      }
    }
    return {
      title: '',
      description: '',
      durationMonths: 2,
      level: 'Начальный',
      icon: '📘',
      color: '#4f46e5',
      teacherId: TEACHERS[0]?.id || '',
      lessonIds: [],
      studentIds: STUDENTS.map((student) => student.id),
      schedule: [{ day: 'Понедельник', time: '18:00' }],
      monthPlan: normalizePlan(2, []),
      announcement: '',
    }
  })
  const [lessonSearch, setLessonSearch] = useState('')
  const [error, setError] = useState('')

  const otherCourses = useMemo(() => courses.filter((item) => item.id !== course?.id), [courses, course?.id])

  const filteredLessons = useMemo(() => {
    const query = lessonSearch.trim().toLowerCase()
    if (!query) return ALL_LESSONS
    return ALL_LESSONS.filter(
      (lesson) =>
        lesson.title.toLowerCase().includes(query) ||
        lesson.subtitle?.toLowerCase().includes(query) ||
        lesson.moduleTitle?.toLowerCase().includes(query)
    )
  }, [lessonSearch])

  const findOwnerCourse = (lessonId) => otherCourses.find((item) => (item.lessonIds || []).includes(lessonId))

  const toggleLesson = (lessonId) => {
    setForm((prev) => ({
      ...prev,
      lessonIds: prev.lessonIds.includes(lessonId)
        ? prev.lessonIds.filter((id) => id !== lessonId)
        : [...prev.lessonIds, lessonId],
    }))
  }

  const toggleStudent = (studentId) => {
    setForm((prev) => ({
      ...prev,
      studentIds: prev.studentIds.includes(studentId)
        ? prev.studentIds.filter((id) => id !== studentId)
        : [...prev.studentIds, studentId],
    }))
  }

  const changeDuration = (value) => {
    const months = Math.max(1, Math.min(12, Number(value) || 1))
    setForm((prev) => ({
      ...prev,
      durationMonths: months,
      monthPlan: normalizePlan(months, prev.monthPlan),
    }))
  }

  const handleSave = () => {
    if (!form.title.trim()) {
      setError('Введите название курса')
      return
    }
    if (!form.lessonIds.length) {
      setError('Выберите хотя бы один урок для курса')
      return
    }
    const teacher = getTeacherById(form.teacherId)
    const nextCourse = {
      ...form,
      id: course?.id || `course-${Date.now()}`,
      title: form.title.trim(),
      description: form.description.trim() || 'Описание курса будет добавлено позже.',
      teacherId: teacher?.id || TEACHERS[0]?.id,
      teacherName: teacher?.name || TEACHERS[0]?.name,
      lessonIds: [...form.lessonIds].sort((a, b) => a - b),
      lessonsCount: form.lessonIds.length,
      monthPlan: normalizePlan(form.durationMonths, form.monthPlan).map((month) => ({
        ...month,
        title: month.title.trim() || `Месяц ${month.month}`,
        topics: month.topics.trim() || 'Темы месяца уточняются.',
      })),
      schedule: (form.schedule || []).filter((slot) => slot.day && slot.time),
      createdAt: course?.createdAt || todayISO(),
    }
    onSave(nextCourse)
  }

  return (
    <LmsModal
      wide
      title={course ? 'Редактирование курса' : 'Новый курс'}
      subtitle="Название, продолжительность, все уроки курса и план обучения по месяцам"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>Отмена</button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            {course ? 'Сохранить изменения' : 'Создать курс'}
          </button>
        </>
      }
    >
      <div className="course-editor">
        {error && <div className="lms-error">{error}</div>}

        <div className="editor-section">
          <h3>1. Основная информация</h3>
          <div className="lms-form-grid">
            <label className="lms-field lms-span-2">
              <span>Название курса *</span>
              <input
                className="lms-input"
                type="text"
                value={form.title}
                onChange={(event) => {
                  setForm({ ...form, title: event.target.value })
                  setError('')
                }}
                placeholder="Например, Математика с нуля"
              />
            </label>
            <label className="lms-field lms-span-2">
              <span>Описание курса</span>
              <textarea
                className="lms-textarea"
                rows={3}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Кому подойдёт курс, какие темы затрагивает и какой результат получит ученик"
              />
            </label>
            <label className="lms-field">
              <span>Продолжительность, месяцев *</span>
              <input
                className="lms-input"
                type="number"
                min="1"
                max="12"
                value={form.durationMonths}
                onChange={(event) => changeDuration(event.target.value)}
              />
              <small className="lms-hint">{formatDuration(form.durationMonths)} обучения</small>
            </label>
            <label className="lms-field">
              <span>Количество уроков</span>
              <input className="lms-input" type="text" value={formatLessons(form.lessonIds.length)} readOnly />
              <small className="lms-hint">Считается по выбранным урокам ниже</small>
            </label>
            <label className="lms-field">
              <span>Уровень</span>
              <select
                className="lms-select"
                value={form.level}
                onChange={(event) => setForm({ ...form, level: event.target.value })}
              >
                {LEVELS.map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
            <label className="lms-field">
              <span>Преподаватель</span>
              <select
                className="lms-select"
                value={form.teacherId}
                onChange={(event) => setForm({ ...form, teacherId: event.target.value })}
              >
                {TEACHERS.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="editor-inline-row">
            <div className="editor-icon-picker">
              <span>Иконка курса</span>
              <div className="editor-icon-options">
                {COURSE_ICONS.map((icon) => (
                  <button
                    type="button"
                    key={icon}
                    className={form.icon === icon ? 'active' : ''}
                    onClick={() => setForm({ ...form, icon })}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            <div className="editor-color-picker">
              <span>Цвет курса</span>
              <div className="editor-color-options">
                {COURSE_COLORS.map((color) => (
                  <button
                    type="button"
                    key={color}
                    className={form.color === color ? 'active' : ''}
                    style={{ background: color }}
                    onClick={() => setForm({ ...form, color })}
                    aria-label={color}
                  />
                ))}
              </div>
            </div>
          </div>

          <label className="lms-field">
            <span>Объявление для учеников</span>
            <textarea
              className="lms-textarea"
              rows={2}
              value={form.announcement || ''}
              onChange={(event) => setForm({ ...form, announcement: event.target.value })}
              placeholder="Что важно знать ученикам курса"
            />
          </label>
        </div>

        <div className="editor-section">
          <div className="editor-section-head">
            <div>
              <h3>2. Все уроки курса *</h3>
              <p>Отметьте уроки, которые войдут в курс. Один урок может находиться только в одном курсе.</p>
            </div>
            <span className="editor-count-badge">{form.lessonIds.length} выбрано</span>
          </div>

          <div className="lesson-selector-toolbar">
            <input
              className="lms-input"
              type="search"
              value={lessonSearch}
              onChange={(event) => setLessonSearch(event.target.value)}
              placeholder="Поиск урока по названию или теме…"
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  lessonIds: Array.from(new Set([...prev.lessonIds, ...filteredLessons.map((lesson) => lesson.id)])),
                }))
              }
            >
              Добавить найденные
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setForm((prev) => ({ ...prev, lessonIds: [] }))}
            >
              Очистить
            </button>
          </div>

          <div className="lesson-selector-list">
            {filteredLessons.map((lesson) => {
              const checked = form.lessonIds.includes(lesson.id)
              const owner = findOwnerCourse(lesson.id)
              return (
                <label key={lesson.id} className={`lesson-selector-row ${checked ? 'checked' : ''}`}>
                  <input type="checkbox" checked={checked} onChange={() => toggleLesson(lesson.id)} />
                  <span className="lesson-selector-id">{lesson.id}</span>
                  <span className="lesson-selector-copy">
                    <strong>{lesson.title}</strong>
                    <small>{lesson.moduleTitle} · {lesson.tests?.length || 0} тестов</small>
                  </span>
                  {owner && <span className="lesson-owner-tag">из «{owner.title}»</span>}
                  {checked && <span className="lesson-checked-mark">✓</span>}
                </label>
              )
            })}
            {filteredLessons.length === 0 && <p className="muted-text" style={{ padding: 16 }}>Уроки не найдены.</p>}
          </div>
          <p className="lms-hint">
            Если урок уже входит в другой курс, при сохранении он будет перенесён в этот курс — все уроки остаются распределены по курсам.
          </p>
        </div>

        <div className="editor-section">
          <div className="editor-section-head">
            <div>
              <h3>3. План месяца обучения</h3>
              <p>Заполните темы для каждого месяца. Количество месяцев берётся из продолжительности курса.</p>
            </div>
            <span className="editor-count-badge">{form.durationMonths} мес.</span>
          </div>
          <MonthPlanEditor
            months={form.durationMonths}
            value={form.monthPlan}
            onChange={(monthPlan) => setForm({ ...form, monthPlan })}
          />
        </div>

        <div className="editor-section">
          <div className="editor-section-head">
            <div>
              <h3>4. Расписание занятий</h3>
              <p>Это расписание увидят учитель и ученики курса.</p>
            </div>
          </div>
          <ScheduleEditor value={form.schedule} onChange={(schedule) => setForm({ ...form, schedule })} />
        </div>

        <div className="editor-section">
          <div className="editor-section-head">
            <div>
              <h3>5. Ученики курса</h3>
              <p>Отметьте учеников, которым доступен этот курс.</p>
            </div>
            <span className="editor-count-badge">{form.studentIds.length} учеников</span>
          </div>
          <div className="student-selector-grid">
            {STUDENTS.map((student) => (
              <label
                key={student.id}
                className={`student-selector-row ${form.studentIds.includes(student.id) ? 'checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={form.studentIds.includes(student.id)}
                  onChange={() => toggleStudent(student.id)}
                />
                <span className="student-selector-avatar">{student.name[0]}</span>
                <span>
                  <strong>{student.name}</strong>
                  <small>{student.grade}</small>
                </span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </LmsModal>
  )
}

const AdminOverview = ({ courses, homeworks, attendance, onAddCourse, onGoCourses }) => {
  const allAssigned = new Set(courses.flatMap((course) => course.lessonIds || []))
  const unassigned = ALL_LESSONS.filter((lesson) => !allAssigned.has(lesson.id))
  const totalStudents = new Set(courses.flatMap((course) => course.studentIds || [])).size
  const totalLessons = courses.reduce((sum, course) => sum + (course.lessonIds?.length || 0), 0)
  const pendingHomework = homeworks.reduce(
    (sum, homework) => sum + Object.values(homework.submissions || {}).filter((item) => item.status === 'submitted').length,
    0
  )

  return (
    <div className="portal-page">
      <section className="portal-welcome" data-aos="fade-up">
        <div>
          <span className="portal-welcome-eyebrow">Панель администратора</span>
          <h2>Управление курсами и обучением</h2>
          <p>Создавайте курсы, распределяйте уроки, назначайте преподавателей и следите за программой.</p>
        </div>
        <button type="button" className="btn btn-primary btn-lg" onClick={onAddCourse}>
          + Добавить курс
        </button>
      </section>

      <div className="dash-stats-grid">
        <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="0">
          <span className="dash-stat-icon" style={{ background: '#eef2ff', color: '#4f46e5' }}>📚</span>
          <div><strong>{courses.length}</strong><span>курсов на платформе</span></div>
        </div>
        <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="60">
          <span className="dash-stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>🎬</span>
          <div><strong>{totalLessons}</strong><span>уроков в курсах</span></div>
        </div>
        <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="120">
          <span className="dash-stat-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>🎓</span>
          <div><strong>{totalStudents}</strong><span>активных учеников</span></div>
        </div>
        <div className="dash-stat-card" data-aos="fade-up" data-aos-delay="180">
          <span className="dash-stat-icon" style={{ background: '#fef3c7', color: '#d97706' }}>📝</span>
          <div><strong>{pendingHomework}</strong><span>работ на проверку</span></div>
        </div>
      </div>

      <div className="dash-two-col">
        <div className="dash-panel" data-aos="fade-up">
          <div className="dash-panel-head">
            <h3>Заполненность курсов</h3>
            <button type="button" className="dash-link-btn" onClick={onGoCourses}>Все курсы →</button>
          </div>
          <div className="dash-course-load-list">
            {courses.map((course) => {
              const lessonCount = course.lessonIds?.length || 0
              const tests = getCourseLessons(course).reduce((sum, lesson) => sum + (lesson.tests?.length || 0), 0)
              const share = Math.round((lessonCount / Math.max(1, totalLessons)) * 100)
              return (
                <div className="dash-course-load-row" key={course.id}>
                  <span className="dash-course-load-icon" style={{ background: `${course.color}18`, color: course.color }}>
                    {course.icon || '📘'}
                  </span>
                  <div className="dash-course-load-info">
                    <div>
                      <strong>{course.title}</strong>
                      <span>{formatDuration(course.durationMonths)} · {lessonCount} уроков · {tests} тестов</span>
                    </div>
                    <MiniProgress value={share} color={course.color} />
                  </div>
                  <span className="dash-course-load-percent">{share}%</span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="dash-side-stack">
          <div className="dash-panel" data-aos="fade-up" data-aos-delay="60">
            <div className="dash-panel-head"><h3>Быстрые действия</h3></div>
            <div className="dash-quick-actions">
              <button type="button" onClick={onAddCourse}><span>➕</span><div><strong>Новый курс</strong><small>Название, уроки и план месяцев</small></div></button>
              <button type="button" onClick={onGoCourses}><span>🗂</span><div><strong>Редактировать курс</strong><small>Состав уроков и расписание</small></div></button>
              <button type="button" onClick={onGoCourses}><span>👥</span><div><strong>Ученики и группы</strong><small>Зачисление на курсы</small></div></button>
            </div>
          </div>

          {unassigned.length > 0 && (
            <div className="dash-panel dash-warning-panel" data-aos="fade-up" data-aos-delay="120">
              <div className="dash-panel-head"><h3>⚠️ Уроки вне курсов</h3></div>
              <p>
                {unassigned.length} уроков пока не входят ни в один курс. Распределите их, чтобы все уроки были закреплены за курсами.
              </p>
              <button type="button" className="btn btn-outline btn-sm" onClick={onGoCourses}>Распределить уроки</button>
            </div>
          )}
        </div>
      </div>

      <div className="dash-panel" data-aos="fade-up">
        <div className="dash-panel-head"><h3>Ближайшие домашние задания</h3></div>
        <div className="dash-table-wrap">
          <table className="dash-table">
            <thead>
              <tr>
                <th>Задание</th>
                <th>Курс</th>
                <th>Срок</th>
                <th>Сдали</th>
                <th>Статус</th>
              </tr>
            </thead>
            <tbody>
              {[...homeworks]
                .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
                .slice(0, 5)
                .map((homework) => {
                  const course = courses.find((item) => item.id === homework.courseId)
                  const submitted = Object.values(homework.submissions || {})
                  return (
                    <tr key={homework.id}>
                      <td><strong>{homework.title}</strong></td>
                      <td>{course?.title || '—'}</td>
                      <td>{formatDateShortRu(homework.dueDate)}</td>
                      <td>{submitted.length} / {course?.studentIds?.length || 0}</td>
                      <td>
                        <span className="lms-status status-info">
                          {submitted.filter((item) => item.status === 'submitted').length} на проверке
                        </span>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export const AdminDashboard = ({
  user,
  courses,
  homeworks,
  attendance,
  onSaveCourse,
  onDeleteCourse,
  onToast,
  onLogout,
  onGoSite,
  onOpenLesson,
}) => {
  const [activeSection, setActiveSection] = useState('overview')
  const [editor, setEditor] = useState(null)
  const [expandedCourseId, setExpandedCourseId] = useState(null)
  const [expandedLessonCourseId, setExpandedLessonCourseId] = useState(courses[0]?.id || null)

  const allAssigned = new Set(courses.flatMap((course) => course.lessonIds || []))
  const unassigned = ALL_LESSONS.filter((lesson) => !allAssigned.has(lesson.id))
  const totalHomeworks = homeworks.length

  const navItems = [
    { id: 'overview', label: 'Обзор', icon: '📊' },
    { id: 'courses', label: 'Курсы', icon: '📚', badge: courses.length },
    { id: 'lessons', label: 'Уроки курсов', icon: '🧩', badge: unassigned.length ? `${unassigned.length}!` : null },
    { id: 'students', label: 'Ученики', icon: '🎓' },
    { id: 'teachers', label: 'Учителя', icon: '🧑‍🏫' },
  ]

  const sectionSubtitles = {
    overview: 'Общая картина платформы и быстрые действия',
    courses: 'Создание курсов, уроки, планы и расписание',
    lessons: 'Все уроки, распределённые по курсам',
    students: 'Ученики, их курсы и посещаемость',
    teachers: 'Преподаватели и их учебная нагрузка',
  }

  const handleSave = (course) => {
    onSaveCourse(course)
    setEditor(null)
    onToast?.(editor ? 'Курс обновлён' : `Курс «${course.title}» создан`, 'success')
  }

  const handleDelete = (course) => {
    if (window.confirm(`Удалить курс «${course.title}»? Уроки курса станут свободными, домашние задания курса будут удалены.`)) {
      onDeleteCourse(course.id)
      onToast?.(`Курс «${course.title}» удалён`, 'info')
    }
  }

  return (
    <DashboardShell
      user={user}
      role="admin"
      roleTitle="Администратор платформы"
      sectionSubtitle={sectionSubtitles[activeSection]}
      navItems={navItems}
      activeSection={activeSection}
      onSectionChange={setActiveSection}
      onLogout={onLogout}
      onGoSite={onGoSite}
    >
      {activeSection === 'overview' && (
        <AdminOverview
          courses={courses}
          homeworks={homeworks}
          attendance={attendance}
          onAddCourse={() => setEditor({ course: null })}
          onGoCourses={() => setActiveSection('courses')}
        />
      )}

      {activeSection === 'courses' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Курсы платформы</h2>
              <p>{courses.length} курсов · {courses.reduce((sum, course) => sum + (course.lessonIds?.length || 0), 0)} уроков распределено</p>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setEditor({ course: null })}>
              + Добавить курс
            </button>
          </div>

          {unassigned.length > 0 && (
            <div className="dash-inline-warning" data-aos="fade-up">
              <span>⚠️</span>
              <p>Вне курсов осталось {unassigned.length} уроков. Добавьте их в существующие курсы при редактировании.</p>
            </div>
          )}

          <div className="admin-course-list">
            {courses.map((course, index) => {
              const lessons = getCourseLessons(course)
              const expanded = expandedCourseId === course.id
              return (
                <article className="admin-course-card" key={course.id} data-aos="fade-up" data-aos-delay={Math.min(index * 45, 250)}>
                  <div className="admin-course-card-top">
                    <span className="admin-course-icon" style={{ background: `${course.color}18`, color: course.color }}>
                      {course.icon || '📘'}
                    </span>
                    <div className="admin-course-title-block">
                      <div className="admin-course-title-row">
                        <h3>{course.title}</h3>
                        <span className="lms-status status-neutral">{course.level}</span>
                      </div>
                      <p>{course.description}</p>
                    </div>
                    <div className="admin-course-actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => setEditor({ course })}>✎ Редактировать</button>
                      <button type="button" className="btn btn-sm admin-delete-btn" onClick={() => handleDelete(course)}>Удалить</button>
                    </div>
                  </div>

                  <div className="admin-course-meta-grid">
                    <div><span>Продолжительность</span><strong>{formatDuration(course.durationMonths)}</strong></div>
                    <div><span>Уроков в курсе</span><strong>{formatLessons(lessons.length)}</strong></div>
                    <div><span>Преподаватель</span><strong>{course.teacherName}</strong></div>
                    <div><span>Учеников</span><strong>{course.studentIds?.length || 0}</strong></div>
                    <div><span>План обучения</span><strong>{course.monthPlan?.length || 0} мес.</strong></div>
                    <div>
                      <span>Расписание</span>
                      <strong>{(course.schedule || []).map((slot) => `${slot.day.slice(0, 2)} ${slot.time}`).join(' · ') || '—'}</strong>
                    </div>
                  </div>

                  <div className="admin-course-progress">
                    <div>
                      <span>Учебный план заполнен</span>
                      <strong>{course.monthPlan?.filter((month) => month.title).length || 0} из {course.durationMonths} месяцев</strong>
                    </div>
                    <MiniProgress
                      value={((course.monthPlan?.filter((month) => month.title).length || 0) / Math.max(1, course.durationMonths)) * 100}
                      color={course.color}
                    />
                  </div>

                  <div className="admin-course-footer">
                    <div className="admin-course-plan-preview">
                      {(course.monthPlan || []).slice(0, 3).map((month) => (
                        <span key={month.month} title={month.topics}>
                          <strong>{month.month}</strong> {month.title}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="dash-link-btn"
                      onClick={() => setExpandedCourseId(expanded ? null : course.id)}
                    >
                      {expanded ? 'Свернуть уроки ↑' : `Все уроки курса (${lessons.length}) ↓`}
                    </button>
                  </div>

                  {expanded && (
                    <div className="admin-course-expanded">
                      <div className="admin-course-lesson-grid">
                        {lessons.map((lesson) => (
                          <button
                            type="button"
                            key={lesson.id}
                            className="admin-lesson-chip"
                            onClick={() => onOpenLesson?.(lesson.id, 'theory')}
                            title="Открыть урок"
                          >
                            <span>{lesson.id}</span>
                            {lesson.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </article>
              )
            })}
          </div>

          {courses.length === 0 && (
            <EmptyState
              icon="📚"
              title="Курсов пока нет"
              text="Создайте первый курс: укажите название, продолжительность, уроки и план по месяцам."
              action={<button type="button" className="btn btn-primary" onClick={() => setEditor({ course: null })}>Создать курс</button>}
            />
          )}
        </div>
      )}

      {activeSection === 'lessons' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Все уроки по курсам</h2>
              <p>{ALL_LESSONS.length} уроков · {ALL_LESSONS.length - unassigned.length} закреплено за курсами</p>
            </div>
            <span className={`lms-status ${unassigned.length ? 'status-warning' : 'status-success'}`}>
              {unassigned.length ? `Вне курсов: ${unassigned.length}` : 'Все уроки в курсах'}
            </span>
          </div>

          {unassigned.length > 0 && (
            <div className="dash-panel" data-aos="fade-up">
              <div className="dash-panel-head"><h3>Уроки вне курсов</h3></div>
              <div className="admin-course-lesson-grid">
                {unassigned.map((lesson) => (
                  <button
                    type="button"
                    key={lesson.id}
                    className="admin-lesson-chip unassigned"
                    onClick={() => setEditor({ course: null })}
                    title="Создать курс с этим уроком"
                  >
                    <span>{lesson.id}</span>
                    {lesson.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="admin-lessons-accordions">
            {courses.map((course, index) => {
              const lessons = getCourseLessons(course)
              const open = expandedLessonCourseId === course.id
              return (
                <div className="admin-lessons-accordion" key={course.id} data-aos="fade-up" data-aos-delay={Math.min(index * 40, 240)}>
                  <button
                    type="button"
                    className="admin-lessons-accordion-head"
                    onClick={() => setExpandedLessonCourseId(open ? null : course.id)}
                  >
                    <span className="admin-course-icon small" style={{ background: `${course.color}18`, color: course.color }}>
                      {course.icon || '📘'}
                    </span>
                    <div>
                      <strong>{course.title}</strong>
                      <span>{formatLessons(lessons.length)} · {course.teacherName}</span>
                    </div>
                    <span className="admin-accordion-arrow">{open ? '−' : '+'}</span>
                  </button>
                  {open && (
                    <div className="admin-lessons-accordion-body">
                      {lessons.map((lesson, lessonIndex) => (
                        <div className="admin-lesson-row" key={lesson.id}>
                          <span className="admin-lesson-index">{String(lessonIndex + 1).padStart(2, '0')}</span>
                          <div>
                            <strong>{lesson.title}</strong>
                            <span>{lesson.moduleTitle} · {lesson.duration}</span>
                          </div>
                          <button type="button" className="dash-link-btn" onClick={() => onOpenLesson?.(lesson.id, 'theory')}>
                            Открыть →
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {activeSection === 'students' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Ученики платформы</h2>
              <p>{STUDENTS.length} учеников · курсы, посещаемость и домашние задания</p>
            </div>
          </div>

          <div className="dash-panel" data-aos="fade-up">
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Ученик</th>
                    <th>Класс</th>
                    <th>Курсы</th>
                    <th>Посещаемость</th>
                    <th>Сдано ДЗ</th>
                  </tr>
                </thead>
                <tbody>
                  {STUDENTS.map((student) => {
                    const studentCourses = courses.filter((course) => (course.studentIds || []).includes(student.id))
                    const rates = studentCourses
                      .map((course) => getAttendanceRate(attendance, course.id, student.id))
                      .filter((rate) => rate !== null)
                    const avgRate = rates.length ? Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length) : null
                    const submittedHomeworks = homeworks.filter((homework) =>
                      studentCourses.some((course) => course.id === homework.courseId) && homework.submissions?.[student.id]
                    ).length

                    return (
                      <tr key={student.id}>
                        <td>
                          <div className="table-person">
                            <span className="table-avatar">{student.name[0]}</span>
                            <div><strong>{student.name}</strong><small>{student.email}</small></div>
                          </div>
                        </td>
                        <td>{student.grade}</td>
                        <td>
                          <div className="table-course-chips">
                            {studentCourses.slice(0, 2).map((course) => (
                              <span key={course.id}>{course.title}</span>
                            ))}
                            {studentCourses.length > 2 && <span>+{studentCourses.length - 2}</span>}
                            {studentCourses.length === 0 && <span className="muted-text">Не зачислен</span>}
                          </div>
                        </td>
                        <td>
                          {avgRate === null ? (
                            <span className="muted-text">Нет данных</span>
                          ) : (
                            <span className={`lms-status ${avgRate >= 75 ? 'status-success' : avgRate >= 50 ? 'status-warning' : 'status-danger'}`}>
                              {avgRate}%
                            </span>
                          )}
                        </td>
                        <td>{submittedHomeworks} работ</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSection === 'teachers' && (
        <div className="portal-page">
          <div className="portal-section-head" data-aos="fade-up">
            <div>
              <h2>Преподаватели</h2>
              <p>{TEACHERS.length} учителя · курсы, ученики и расписание</p>
            </div>
          </div>

          <div className="teacher-cards-grid">
            {TEACHERS.map((teacher, index) => {
              const teacherCourses = courses.filter((course) => course.teacherId === teacher.id)
              const studentsCount = new Set(teacherCourses.flatMap((course) => course.studentIds || [])).size
              const lessonsCount = teacherCourses.reduce((sum, course) => sum + (course.lessonIds?.length || 0), 0)
              return (
                <article className="teacher-profile-card" key={teacher.id} data-aos="fade-up" data-aos-delay={index * 80}>
                  <div className="teacher-profile-top">
                    <span className="teacher-profile-avatar">{teacher.name[0]}</span>
                    <div>
                      <h3>{teacher.name}</h3>
                      <p>{teacher.subject}</p>
                      <span>{teacher.email}</span>
                    </div>
                  </div>
                  <div className="teacher-profile-stats">
                    <div><strong>{teacherCourses.length}</strong><span>курсов</span></div>
                    <div><strong>{studentsCount}</strong><span>учеников</span></div>
                    <div><strong>{lessonsCount}</strong><span>уроков</span></div>
                  </div>
                  <div className="teacher-profile-courses">
                    {teacherCourses.map((course) => (
                      <span key={course.id} style={{ borderColor: `${course.color}55`, color: course.color }}>
                        {course.icon} {course.title}
                      </span>
                    ))}
                  </div>
                  <div className="teacher-profile-schedule">
                    {teacherCourses.flatMap((course) => course.schedule || []).slice(0, 4).map((slot, slotIndex) => (
                      <span key={`${slot.day}-${slotIndex}`}>{slot.day.slice(0, 2)} · {slot.time}</span>
                    ))}
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      )}

      {editor && (
        <CourseEditor
          course={editor.course}
          courses={courses}
          onClose={() => setEditor(null)}
          onSave={handleSave}
        />
      )}
    </DashboardShell>
  )
}
