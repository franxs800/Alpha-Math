// Данные учебной платформы: роли, курсы, посещаемость и домашние задания.
// Всё хранится в localStorage, чтобы демо-версия работала без backend.

export const LMS_STORAGE_KEY = 'alfa_lms_state_v1'
export const LMS_USER_KEY = 'alfa_lms_user_v1'

export const ROLE_LABELS = {
  admin: 'Администратор',
  teacher: 'Учитель',
  student: 'Ученик',
}

export const ROLE_ICONS = {
  admin: '🛡️',
  teacher: '🧑‍🏫',
  student: '🎓',
}

export const DAYS_OF_WEEK = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
]

export const DAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export const TEACHERS = [
  {
    id: 'teacher-1',
    name: 'Ирина Петрова',
    subject: 'Математика · алгебра и геометрия',
    email: 'petrova@alfamatematika.ru',
  },
  {
    id: 'teacher-2',
    name: 'Дмитрий Волков',
    subject: 'Высшая математика · подготовка к ЕГЭ',
    email: 'volkov@alfamatematika.ru',
  },
]

export const STUDENTS = [
  { id: 'st-1', name: 'Александр Соколов', email: 'student@alfa.ru', grade: '10 класс' },
  { id: 'st-2', name: 'Мария Крылова', email: 'krylova@alfa.ru', grade: '10 класс' },
  { id: 'st-3', name: 'Даниил Орлов', email: 'orlov@alfa.ru', grade: '11 класс' },
  { id: 'st-4', name: 'Софья Белова', email: 'belova@alfa.ru', grade: '11 класс' },
  { id: 'st-5', name: 'Тимур Азизов', email: 'azizov@alfa.ru', grade: '10 класс' },
  { id: 'st-6', name: 'Полина Гусева', email: 'guseva@alfa.ru', grade: '9 класс' },
]

export const DEMO_ACCOUNTS = [
  {
    id: 'admin-1',
    role: 'admin',
    login: 'admin',
    password: 'admin123',
    name: 'Елена Викторовна',
    title: 'Администратор платформы',
  },
  {
    id: 'teacher-1-user',
    role: 'teacher',
    login: 'teacher',
    password: 'teacher123',
    name: 'Ирина Петрова',
    title: 'Преподаватель математики',
    teacherId: 'teacher-1',
  },
  {
    id: 'student-1-user',
    role: 'student',
    login: 'student',
    password: 'student123',
    name: 'Александр Соколов',
    title: 'Ученик 10 класса',
    studentId: 'st-1',
  },
]

const pad = (value) => String(value).padStart(2, '0')

export const toISODate = (date) => {
  const d = date instanceof Date ? date : new Date(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export const addDays = (date, amount) => {
  const d = new Date(date)
  d.setDate(d.getDate() + amount)
  return d
}

export const todayISO = () => toISODate(new Date())

export const formatDateRu = (iso) => {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })
}

export const formatDateShortRu = (iso) => {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })
}

export function pluralize(count, one, few, many) {
  const n = Math.abs(Number(count)) % 100
  const n1 = n % 10
  if (n > 10 && n < 20) return many
  if (n1 > 1 && n1 < 5) return few
  if (n1 === 1) return one
  return many
}

export const formatDuration = (months) => {
  const value = Number(months) || 0
  return `${value} ${pluralize(value, 'месяц', 'месяца', 'месяцев')}`
}

export const formatLessons = (count) => {
  const value = Number(count) || 0
  return `${value} ${pluralize(value, 'урок', 'урока', 'уроков')}`
}

const defaultSchedule = (firstDay, firstTime, secondDay, secondTime) => [
  { day: firstDay, time: firstTime },
  { day: secondDay, time: secondTime },
]

const plannedMonths = (titles) =>
  titles.map((item, index) => ({
    month: index + 1,
    title: item.title,
    topics: item.topics,
  }))

const COURSE_SEEDS = [
  {
    id: 'course-arith',
    title: 'Математика с нуля',
    description:
      'Базовый курс для уверенного старта: числа, порядок действий, дроби, проценты и первые уравнения. Подойдёт ученикам 5–9 классов и всем, кто хочет закрыть пробелы.',
    durationMonths: 2,
    level: 'Начальный',
    icon: '🔢',
    color: '#4f46e5',
    teacherId: 'teacher-1',
    lessonIds: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 13, 14],
    studentIds: ['st-1', 'st-2', 'st-3', 'st-4', 'st-5', 'st-6'],
    schedule: defaultSchedule('Понедельник', '18:00', 'Среда', '18:00'),
    monthPlan: plannedMonths([
      {
        title: 'Числа и действия',
        topics: 'Натуральные числа, порядок действий, отрицательные числа, свойства степеней.',
      },
      {
        title: 'Дроби, проценты и уравнения',
        topics: 'Обыкновенные и десятичные дроби, проценты, линейные уравнения, вероятность.',
      },
    ]),
    announcement: 'Приносите тетрадь и калькулятор. В конце каждого месяца — контрольная работа.',
    createdAt: '2026-08-12',
  },
  {
    id: 'course-geometry',
    title: 'Геометрия и стереометрия',
    description:
      'От углов и треугольников до объёмов и координат в пространстве. Много наглядных задач, чертежей и разборов экзаменационных номеров.',
    durationMonths: 3,
    level: 'Средний',
    icon: '📐',
    color: '#059669',
    teacherId: 'teacher-1',
    lessonIds: [7, 8, 31, 32, 33, 34, 35, 41, 42, 43, 44, 45],
    studentIds: ['st-1', 'st-2', 'st-3', 'st-5'],
    schedule: defaultSchedule('Вторник', '17:00', 'Четверг', '17:00'),
    monthPlan: plannedMonths([
      {
        title: 'Планиметрия',
        topics: 'Углы, треугольники, теорема Пифагора, площади фигур и тригонометрические отношения.',
      },
      {
        title: 'Стереометрия',
        topics: 'Многогранники, тела вращения, объёмы, площади поверхностей и сечения.',
      },
      {
        title: 'Координаты и векторы',
        topics: 'Метод координат, прямые на плоскости, окружность, векторы и метрические задачи.',
      },
    ]),
    announcement: 'Не забывайте линейку и циркуль. Все чертежи выполняем аккуратно, с подписями.',
    createdAt: '2026-09-02',
  },
  {
    id: 'course-functions',
    title: 'Функции, производная и интеграл',
    description:
      'Полный курс математического анализа для старшеклассников: графики, пределы, производная, исследование функций и интеграл.',
    durationMonths: 3,
    level: 'Продвинутый',
    icon: '📈',
    color: '#2563eb',
    teacherId: 'teacher-1',
    lessonIds: [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
    studentIds: ['st-1', 'st-2', 'st-4', 'st-6'],
    schedule: defaultSchedule('Понедельник', '19:00', 'Пятница', '19:00'),
    monthPlan: plannedMonths([
      {
        title: 'Функции и графики',
        topics: 'Линейная и квадратичная функции, гипербола, показательная функция, преобразования графиков.',
      },
      {
        title: 'Производная',
        topics: 'Геометрический смысл производной, правила дифференцирования, монотонность и экстремумы.',
      },
      {
        title: 'Интеграл',
        topics: 'Первообразная, определённый интеграл, площади фигур и прикладные задачи.',
      },
    ]),
    announcement: 'На каждом занятии — короткая самостоятельная работа по прошлой теме.',
    createdAt: '2026-09-10',
  },
  {
    id: 'course-complex',
    title: 'Комплексные числа и пределы',
    description:
      'Продвинутый модуль для тех, кто хочет разобраться в комплексных числах, пределах, непрерывности и дифференциальных уравнениях.',
    durationMonths: 3,
    level: 'Продвинутый',
    icon: '🌀',
    color: '#9333ea',
    teacherId: 'teacher-1',
    lessonIds: [36, 37, 38, 39, 40, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55],
    studentIds: ['st-1', 'st-3'],
    schedule: defaultSchedule('Среда', '16:00', 'Суббота', '11:00'),
    monthPlan: plannedMonths([
      {
        title: 'Комплексные числа и многочлены',
        topics: 'Алгебраическая и тригонометрическая форма, теорема Безу, уравнения высших степеней.',
      },
      {
        title: 'Пределы и непрерывность',
        topics: 'Пределы функций, неопределённости, замечательные пределы, асимптоты.',
      },
      {
        title: 'Дифференциальные уравнения',
        topics: 'Уравнения первого и второго порядка, разделяющиеся переменные, прикладные модели.',
      },
    ]),
    announcement: 'Курс для мотивированных учеников. Обязательна самостоятельная работа между занятиями.',
    createdAt: '2026-09-17',
  },
  {
    id: 'course-linalg',
    title: 'Линейная алгебра и ЕГЭ',
    description:
      'Матрицы, системы уравнений, аналитическая геометрия и системная подготовка к профильному ЕГЭ по математике.',
    durationMonths: 3,
    level: 'Средний',
    icon: '🎯',
    color: '#d97706',
    teacherId: 'teacher-2',
    lessonIds: [56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70],
    studentIds: ['st-1', 'st-2', 'st-4', 'st-5', 'st-6'],
    schedule: defaultSchedule('Вторник', '19:00', 'Четверг', '19:00'),
    monthPlan: plannedMonths([
      {
        title: 'Матрицы и системы',
        topics: 'Определители, обратная матрица, метод Гаусса, ранг и собственные значения.',
      },
      {
        title: 'Геометрия и векторы',
        topics: 'Аналитическая геометрия, прямые, окружность, кривые второго порядка.',
      },
      {
        title: 'Подготовка к ЕГЭ',
        topics: 'Профильные задания: уравнения, текстовые задачи, экономика, параметры и геометрия.',
      },
    ]),
    announcement: 'Каждую субботу — пробный вариант ЕГЭ с разбором ошибок.',
    createdAt: '2026-10-01',
  },
  {
    id: 'course-olymp',
    title: 'Олимпиадная и высшая математика',
    description:
      'Для сильных учеников: олимпиадные приёмы, комбинаторика, неравенства, высшая математика и итоговые проекты.',
    durationMonths: 4,
    level: 'Олимпиадный',
    icon: '🏆',
    color: '#db2777',
    teacherId: 'teacher-2',
    lessonIds: Array.from({ length: 30 }, (_, i) => 71 + i),
    studentIds: ['st-1', 'st-3', 'st-5'],
    schedule: defaultSchedule('Суббота', '12:00', 'Воскресенье', '12:00'),
    monthPlan: plannedMonths([
      {
        title: 'Олимпиадная база',
        topics: 'Делимость, диофантовы уравнения, принцип Дирихле и инварианты.',
      },
      {
        title: 'Комбинаторика и неравенства',
        topics: 'Комбинаторные задачи, оценки, классические неравенства и методы доказательств.',
      },
      {
        title: 'Высшая математика',
        topics: 'Множества, ряды, функции нескольких переменных, кратные интегралы.',
      },
      {
        title: 'Итоговые проекты',
        topics: 'Системное повторение, исследовательские проекты и защита работ.',
      },
    ]),
    announcement: 'Курс требует высокой самостоятельности. Домашние задания проверяются индивидуально.',
    createdAt: '2026-10-12',
  },
]

const buildSeedCourses = () =>
  COURSE_SEEDS.map((course) => {
    const teacher = TEACHERS.find((item) => item.id === course.teacherId) || TEACHERS[0]
    return {
      ...course,
      teacherName: teacher.name,
      lessonsCount: course.lessonIds.length,
    }
  })

const buildSeedHomeworks = () => {
  const now = new Date()
  return [
    {
      id: 'hw-1',
      courseId: 'course-arith',
      lessonId: 1,
      title: 'Практика: порядок действий',
      description:
        'Решите 10 примеров на порядок действий. Обязательно распишите каждый шаг, как на уроке.',
      dueDate: toISODate(addDays(now, 3)),
      createdAt: toISODate(addDays(now, -2)),
      assignedBy: 'Ирина Петрова',
      submissions: {
        'st-2': {
          text: 'Все примеры решила, приложила фото решения в тетради.',
          submittedAt: toISODate(addDays(now, -1)),
          status: 'submitted',
        },
        'st-3': {
          text: 'Сделал номера 1–10. В №7 сначала выполнил деление, затем сложение.',
          submittedAt: toISODate(addDays(now, -1)),
          status: 'graded',
          grade: 5,
          feedback: 'Отличная работа, всё оформлено верно!',
        },
      },
    },
    {
      id: 'hw-2',
      courseId: 'course-arith',
      lessonId: 3,
      title: 'Домашняя работа: действия с дробями',
      description:
        'Сократите дроби и вычислите значения выражений. Дополнительно: составьте две свои задачи на дроби.',
      dueDate: toISODate(addDays(now, 5)),
      createdAt: toISODate(addDays(now, -1)),
      assignedBy: 'Ирина Петрова',
      submissions: {
        'st-1': {
          text: 'Выполнил все задания, составил задачи про пиццу и спортивную тренировку.',
          submittedAt: toISODate(addDays(now, -1)),
          status: 'graded',
          grade: 4,
          feedback: 'Хорошо! В третьем примере потерял знак минус, будь внимательнее.',
        },
      },
    },
    {
      id: 'hw-3',
      courseId: 'course-geometry',
      lessonId: 31,
      title: 'Сечения многогранников',
      description:
        'Постройте сечения куба плоскостью по трём заданным точкам. Сделайте аккуратные чертежи и опишите алгоритм построения.',
      dueDate: toISODate(addDays(now, 2)),
      createdAt: toISODate(now),
      assignedBy: 'Ирина Петрова',
      submissions: {
        'st-2': {
          text: 'Построила все три сечения, алгоритм описала в тетради.',
          submittedAt: toISODate(now),
          status: 'submitted',
        },
      },
    },
    {
      id: 'hw-4',
      courseId: 'course-functions',
      lessonId: 15,
      title: 'Исследование функции по графику',
      description:
        'Постройте график функции y = x² − 4x + 3 и опишите её свойства: область значений, нули, возрастание и убывание.',
      dueDate: toISODate(addDays(now, 4)),
      createdAt: toISODate(now),
      assignedBy: 'Ирина Петрова',
      submissions: {},
    },
    {
      id: 'hw-5',
      courseId: 'course-complex',
      lessonId: 36,
      title: 'Комплексные числа: базовые операции',
      description:
        'Выполните сложение, умножение и деление комплексных чисел. Представьте результаты в тригонометрической форме.',
      dueDate: toISODate(addDays(now, 6)),
      createdAt: toISODate(now),
      assignedBy: 'Ирина Петрова',
      submissions: {},
    },
  ]
}

const buildSeedAttendance = () => {
  const courses = buildSeedCourses().filter((course) => course.teacherId === 'teacher-1')
  const attendance = {}
  const statuses = ['present', 'present', 'present', 'late', 'present', 'absent']
  const now = new Date()

  courses.forEach((course, courseIndex) => {
    const dates = {}
    for (let week = 1; week <= 5; week += 1) {
      const date = toISODate(addDays(now, -week * 7 + (courseIndex % 3)))
      const marks = {}
      course.studentIds.forEach((studentId, studentIndex) => {
        marks[studentId] = statuses[(courseIndex + week + studentIndex) % statuses.length]
      })
      dates[date] = marks
    }
    attendance[course.id] = dates
  })

  return attendance
}

export const createInitialLmsState = () => ({
  version: 1,
  courses: buildSeedCourses(),
  homeworks: buildSeedHomeworks(),
  attendance: buildSeedAttendance(),
})

export const loadLmsState = () => {
  try {
    const raw = localStorage.getItem(LMS_STORAGE_KEY)
    if (!raw) return createInitialLmsState()
    const parsed = JSON.parse(raw)
    if (!parsed || !Array.isArray(parsed.courses) || !Array.isArray(parsed.homeworks)) {
      return createInitialLmsState()
    }
    return {
      version: 1,
      courses: parsed.courses,
      homeworks: parsed.homeworks,
      attendance: parsed.attendance && typeof parsed.attendance === 'object' ? parsed.attendance : {},
    }
  } catch {
    return createInitialLmsState()
  }
}

export const saveLmsState = (state) => {
  try {
    localStorage.setItem(LMS_STORAGE_KEY, JSON.stringify(state))
  } catch {
    // localStorage может быть недоступен — демо продолжит работать в памяти.
  }
}

export const loadCurrentUser = () => {
  try {
    const raw = localStorage.getItem(LMS_USER_KEY)
    if (!raw) return null
    const user = JSON.parse(raw)
    if (!user || !user.role) return null
    return user
  } catch {
    return null
  }
}

export const saveCurrentUser = (user) => {
  try {
    localStorage.setItem(LMS_USER_KEY, JSON.stringify(user))
  } catch {
    // ignore
  }
}

export const clearCurrentUser = () => {
  try {
    localStorage.removeItem(LMS_USER_KEY)
  } catch {
    // ignore
  }
}

export const getTeacherById = (id) => TEACHERS.find((teacher) => teacher.id === id) || null
export const getStudentById = (id) => STUDENTS.find((student) => student.id === id) || null

export const getCourseStudents = (course) =>
  (course?.studentIds || [])
    .map((id) => getStudentById(id))
    .filter(Boolean)

export const getAttendanceRate = (attendance, courseId, studentId) => {
  const dates = attendance?.[courseId] || {}
  let total = 0
  let attended = 0
  Object.values(dates).forEach((marks) => {
    const status = marks?.[studentId]
    if (status) {
      total += 1
      if (status === 'present' || status === 'late' || status === 'excused') attended += 1
    }
  })
  if (!total) return null
  return Math.round((attended / total) * 100)
}

export const ATTENDANCE_STATUSES = {
  present: { label: 'Присутствовал', short: 'Был', color: '#16a34a', bg: '#dcfce7' },
  late: { label: 'Опоздал', short: 'Опоздал', color: '#d97706', bg: '#fef3c7' },
  absent: { label: 'Отсутствовал', short: 'Не был', color: '#dc2626', bg: '#fee2e2' },
  excused: { label: 'По уважительной причине', short: 'Уваж.', color: '#2563eb', bg: '#dbeafe' },
}
