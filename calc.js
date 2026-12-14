export const services = [
  [
    'sofa',
    'Химчистка дивана',
    'место',
    1100,
    30,
    3,
    'Пылесосим обивку, обрабатываем пятна, чистим сиденья, спинку и подлокотники. Удаляем остатки средства.',
  ],
  [
    'chair',
    'Химчистка кресла',
    'шт.',
    1600,
    45,
    1,
    'Чистим сиденье, спинку и подлокотники. Уделяем внимание швам и зоне под подушкой.',
  ],
  [
    'mat',
    'Химчистка матраса',
    'шт.',
    2500,
    70,
    1,
    'Чистим одну сторону и боковины матраса, обрабатываем локальные загрязнения.',
  ],
  [
    'rug',
    'Химчистка ковра',
    'м²',
    450,
    12,
    6,
    'Удаляем пыль и пятна, промываем ворс и собираем остатки влаги.',
  ],
  [
    'deep',
    'Генеральная уборка',
    'м²',
    145,
    4,
    50,
    'Чистим кухню и санузел, моем полы, плинтусы, двери и доступные поверхности, протираем светильники и фасады.',
  ],
  [
    'regular',
    'Поддерживающая уборка',
    'м²',
    80,
    2,
    50,
    'Протираем открытые поверхности, моем полы и сантехнику, собираем мусор.',
  ],
  [
    'repair',
    'Уборка после ремонта',
    'м²',
    190,
    5,
    50,
    'Собираем строительную пыль, моем полы, двери и поверхности, удаляем следы отделки. Вывоз мусора оплачивается отдельно.',
  ],
  [
    'window',
    'Мытьё окон',
    'створка',
    650,
    20,
    4,
    'Моем доступные с двух сторон стёкла, рамы и подоконники. Высотные работы в расчёт не входят.',
  ],
].map(([id, name, unit, price, min, qty, desc]) => ({
  id,
  name,
  unit,
  price,
  min,
  qty,
  desc,
  on: true,
}))
export const forms = ['Прямой', 'Угловой', 'П-образный'],
  fabrics = ['Рогожка', 'Велюр', 'Замша', 'Кожа'],
  dirt = ['Лёгкое', 'Среднее', 'Сильное']
export const stages = ['Новая', 'Подтверждена', 'В работе', 'Выполнена', 'Отменена']
export const variants = ['sofa', 'chair', 'mat', 'rug']
// An estimate has no appointment and no assumed calculator values.
export const photoFields = {
  sofa: ['Диван целиком', 'Число мест', 'Материал обивки'],
  chair: ['Кресло целиком', 'Количество кресел', 'Материал обивки'],
  mat: ['Матрас целиком', 'Количество матрасов', 'Материал'],
  rug: ['Ковёр целиком', 'Площадь, м²', 'Материал'],
  window: ['Окно целиком', 'Количество створок'],
  regular: ['Общий вид комнаты', 'Площадь, м²'],
  deep: ['Общий вид комнаты', 'Площадь, м²'],
  repair: ['Общий вид комнаты', 'Площадь, м²'],
}
export function photoRequest(c, p) {
  const service = c.services.find((v) => v.id === p.service && v.on)
  if (!service) throw Error('Выберите доступную услугу.')
  if (!p.consent || !p.images?.[0] || p.images.length > 2)
    throw Error('Добавьте общий вид и подтвердите использование тестовых данных.')
  const district = p.district.trim(), phone = p.phone.trim()
  if (district.length < 2) throw Error('Укажите район, без улицы и номера дома.')
  if (!/^\+?[\d ()-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, '')))
    throw Error('Проверьте телефон: нужно от 7 до 15 цифр.')
  const [, label, materialLabel] = photoFields[service.id]
  const lines = [service.name]
  if (p.quantity) {
    const n = Number(p.quantity)
    const area = service.unit === 'м²'
    if (!Number.isFinite(n) || n <= 0 || n > 10000 || (!area && !Number.isInteger(n)))
      throw Error('Проверьте значение в поле «' + label + '».')
    lines.push(label + ': ' + n.toLocaleString('ru-RU'))
  }
  if (materialLabel && p.material?.trim()) lines.push(materialLabel + ': ' + p.material.trim())
  return { kind: 'estimate', lines, district, phone, comment: p.comment?.trim() || '' }
}
export const scheduleDefaults = { capacity: 1, travel: 0, utc: 3, closed: [] }
export const zone = (c) => (c.utc === 3 ? 'МСК' : 'UTC+' + c.utc)
export const applicable = (a, id) =>
  a.on &&
  (!a.scope ||
    a.scope === 'all' ||
    a.scope === id ||
    (a.scope === 'fabric' && variants.includes(id)) ||
    (a.scope === 'cleaning' && !variants.includes(id)))
export const defaults = {
  ...scheduleDefaults,
  brand: 'CHISTO',
  city: 'Москва',
  phone: '',
  email: '',
  accent: '#2359ed',
  bg: '#f3f4f6',
  logo: '',
  services,
  policy:
    'Имя, телефон, адрес, комментарий и фотографии используются для расчёта, связи и организации выезда. Для удаления данных обратитесь к исполнителю.',
  extras: [
    { name: 'Удаление запаха', scope: 'fabric', price: 650, min: 20, on: true },
    { name: 'Чистка двух подушек', scope: 'sofa', price: 500, min: 15, on: true },
  ],
  rates: [0, 25, 50, 0, 15, 20, 30, 0, 10, 35],
  start: 9,
  end: 21,
}
export const rub = (n) => Math.round(n).toLocaleString('ru-RU') + ' ₽',
  duration = (m) =>
    [m >= 60 ? Math.floor(m / 60) + ' ч' : '', m % 60 ? (m % 60) + ' мин' : '']
      .filter(Boolean)
      .join(' ')
export function initial(s) {
  return { id: s.id, seats: s.qty, form: 0, fabric: 0, dirt: 1, extras: [] }
}
export function quote(c, s) {
  const v = c.services.find((i) => i.id === s.id && i.on)
  const check = (b) => {
    if (!b) throw Error('Проверьте параметры услуги')
  }
  const valid = (n, min, max) => Number.isInteger(n) && n >= min && n <= max
  check(v && valid(s.form, 0, 2) && valid(s.fabric, 0, 3) && valid(s.dirt, 0, 2))
  const sofa = v.id === 'sofa',
    fabric = sofa || v.id === 'chair'
  check(
    valid(s.seats, sofa ? (s.form === 2 ? 3 : 2) : 1, sofa ? 5 : 500) &&
      Array.isArray(s.extras) &&
      s.extras.length <= c.extras.length &&
      new Set(s.extras).size === s.extras.length,
  )
  const k =
    100 + ((sofa ? c.rates[s.form] : 0) + (fabric ? c.rates[3 + s.fabric] : 0) + c.rates[7 + s.dirt])
  let price = v.price * s.seats * k,
    min = v.min * s.seats * k
  const unit = sofa
    ? s.seats === 5
      ? 'мест'
      : 'места'
    : v.id === 'window'
      ? s.seats % 100 >= 11 && s.seats % 100 <= 14
        ? 'створок'
        : s.seats % 10 === 1
          ? 'створка'
          : s.seats % 10 >= 2 && s.seats % 10 <= 4
            ? 'створки'
            : 'створок'
      : v.unit
  const lines = [
    v.name,
    s.seats + ' ' + unit,
    sofa ? forms[s.form] : '',
    fabric ? fabrics[s.fabric] : '',
    dirt[s.dirt] + ' загрязнение',
  ].filter(Boolean)
  for (const i of s.extras) {
    let a = c.extras[i]
    check(valid(i, 0, c.extras.length - 1) && applicable(a, s.id))
    price += a.price * 100
    min += a.min * 100
    lines.push(a.name)
  }
  return { price: Math.round(price / 100), min: Math.ceil(min / 500) * 5, lines }
}
export const dayPlus = (date, n) =>
  new Date(Date.parse(date + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10)
export const dateLabel = (date, opts = { day: 'numeric', month: 'long' }) =>
  new Date(date + 'T12:00:00').toLocaleDateString('ru-RU', opts)
export const hour = (h) => ('0' + h).slice(-2) + ':00'
export function slots(config, date, min, busy) {
  if (config.closed?.includes(date)) return []
  const a = [],
    travel = config.travel || 0,
    capacity = config.capacity || 1
  // Half-open intervals. At a shared boundary a crew becomes free before the next start.
  const events = []
  for (const o of busy)
    if (o.date === date) events.push([o.hour * 60, 1], [o.hour * 60 + o.min + travel, -1])
  events.sort((x, y) => x[0] - y[0] || x[1] - y[1])
  let count = 0,
    start = 0
  const full = []
  for (const [t, change] of events) {
    count += change
    if (change === 1 && count === capacity) start = t
    if (change === -1 && count === capacity - 1) full.push([start, t])
  }
  for (let i = config.start; i * 60 + min <= config.end * 60; i++) {
    if (!full.some(([a, b]) => i * 60 < b && i * 60 + min + travel > a)) a.push(i)
  }
  return a
}
