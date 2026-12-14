import {guide, fields} from './guide.js'
import {
  $,
  root,
  modal,
  esc,
  icon,
  btn,
  brand,
  api,
  popup,
  theme,
  field,
  actions,
  toast,
  fileData,
} from './boot.js'
import { forms, fabrics, dirt, stages, zone, rub, hour, duration, dateLabel, dayPlus } from './calc.js'
const tabs = [
  ['Заявки', 'ClipboardList'],
  ['Календарь', 'CalendarDays'],
  ['Сотрудники', 'UsersRound'],
  ['Аналитика', 'ChartNoAxesColumn'],
  ['Услуги и цены', 'SlidersHorizontal'],
  ['Оформление', 'Settings2'],
  ['Telegram', 'Send'],
]
let page = 0,
  db,
  c,
  day,
  month,
  stage = '',
  term = '',
  pendingLogo
document.body.className = 'owner'
const save = '<button class="primary">Сохранить</button><div role="alert"></div>'
const toggle = (label, key, on) =>
  `<label class="agree"><input type="checkbox" name="${key}" ${on ? 'checked' : ''}>${esc(label)}</label>`
const select = (label, key, opts, selected) =>
  `<label class="field">${label}<select name="${key}">${opts.map(([i, l]) => `<option value="${i}" ${String(i) === String(selected) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`
const area = (title, key, text, limit = 1200) =>
  `<label class="field">${title}<textarea rows="3" maxlength="${limit}" name="${key}">${esc(text)}</textarea></label>`
const numeric = (title, key, n, min = 0, max = 100000) =>
  field(title, key, n, 'number', 'required min="' + min + '" max="' + max + '"')
async function load(){
  db=await api('owner')
  c = db.cfg
  day ??= db.today
  month ??= day.slice(0, 7) + '-01'
  theme(c)
  root.innerHTML = `<div class="workspace"><aside>${brand(c)}<nav>${tabs.map(([name, i], j) => btn('tab:' + j, icon(i, 19) + name, page === j ? 'chosen' : '')).join('')}</nav>${btn('logout', icon('RotateCcw', 16) + 'Очистить')}</aside><section class="desk"><div class="line"><h1>${tabs[page][0]}</h1>${page === 0 ? btn('refresh', icon('RotateCcw', 16) + 'Обновить', 'secondary') : '<a href="./" >На сайт ' + icon('ArrowUpRight', 16) + '</a>'}</div><p class="notice">Демо-кабинет · Все изменения видны только в этой вкладке. <a href="./">На сайт</a></p><div id="board"></div></section></div>`
  const active = $('.workspace nav .chosen')
  if (active)
    active.parentElement.scrollLeft = Math.max(
      0,
      active.offsetLeft - active.parentElement.offsetWidth / 2 + active.offsetWidth / 2,
    )
  ;[inbox, calendar, staff, analytics, tariffs, settings, telegram][page]()
}
const board = (html) => ($('#board').innerHTML = html)
const empty = (text) => '<p class="empty">' + text + '</p>'
const photoLabel = 'Оценка по фото'
const inboxStages = [...stages, 'Оценена']
function photoRow(o) {
  return `<button data-act="open:${o.id}" class="orderrow">
    <span class="sub">№${o.id}<br>Без записи</span>
    <span><strong class="photo-badge">${photoLabel}</strong>${esc(o.lines[0])}
      <small>${esc(o.district)} · ${esc(o.phone)}</small></span>
    <span class="tag st${o.stage}">${inboxStages[o.stage]}</span>
    <b>${o.offer ? rub(o.offer) : 'Уточнить цену'}</b>${icon('ChevronRight', 18)}
  </button>`
}
function rows(arr) {
  return arr.length
    ? arr
        .map(
          (o) => o.kind === 'estimate' ? photoRow(o) :
            `<button data-act="open:${o.id}" class="orderrow"><span class="sub">№${o.id}<br>${dateLabel(o.date, { day: 'numeric', month: 'short' })} · ${hour(o.hour)}</span><span>${esc(o.lines[0])}<small>${esc(o.name)} · ${esc(o.phone)}</small></span><span class="tag st${o.stage}">${stages[o.stage]}</span><b>${rub(o.price)}</b>${icon('ChevronRight', 18)}</button>`,
        )
        .join('')
    : empty(page === 0 && (term || stage) ? 'Нет заявок по выбранным условиям' : 'Заявок пока нет')
}
function inbox() {
  if (!db.orders.length && location.search.includes('owner')) {
    board('<div class="empty"><h2>Посмотрите, как приходит заявка</h2><p>Запросите оценку по фото или выберите время выезда. Обе заявки появятся здесь в этой вкладке.</p><a class="secondary" href="./">Открыть калькулятор</a></div>')
    return
  }
  board(
    `<div class="pair filters">${field('Поиск', 'q', term, 'search', 'placeholder="Имя, район, номер или услуга"')}${select('Показать', 'stage', [['', 'Все заявки'], ['estimates', 'Оценки по фото'], ...inboxStages.map((v, i) => [i, v])], stage)}</div><div id="results"></div>`,
  )
  function filter() {
    term = $('[name=q]').value
    stage = $('[name=stage]').value
    $('#results').innerHTML = rows(
      db.orders.filter(
        (o) =>
          (!stage || (stage === 'estimates' ? o.kind === 'estimate' : o.stage === +stage)) &&
          [o.name, o.district, o.id, o.phone, ...o.lines]
            .join(' ')
            .toLowerCase()
            .includes(term.toLowerCase().trim()),
      ),
    )
  }
  $('[name=q]').oninput = $('[name=stage]').onchange = filter
  filter()
}
function gallery(o) {
  return '<div class="gallery">' + o.photos.map((i) => {
    const label = o.kind === 'estimate' ? (i === o.overview ? 'Общий вид' : 'Крупный план') : ''
    return `<div><button type="button" data-act="picture:${i}"><img src="${db.images[i]}" alt="${label || 'Фото клиента'}"></button>${btn('drop:' + i, icon('Trash2', 16), 'danger', 'Удалить фото')}${label ? '<small>' + label + '</small>' : ''}</div>`
  }).join('') + '</div>'
}
function photoOrder(o) {
  popup(
    photoLabel + ' №' + o.id,
    `<p>${o.lines.map(esc).join(' · ')}</p>
    <p>Район: ${esc(o.district)}<br>${icon('Phone', 16)} ${esc(o.phone)}</p>
    ${o.comment ? '<p>' + esc(o.comment) + '</p>' : ''}
    ${gallery(o)}
    <form id="edit" data-id="${o.id}" data-estimate>
      ${field('Предварительная цена, ₽', 'offer', o.offer ?? '', 'number', 'min="1" step="1" inputmode="numeric" placeholder="Ещё не оценено"')}
      ${area('Заметка для команды', 'note', o.note)}
      <small>Без записи. Мастер согласует цену и время отдельно. Демо не отправит сообщение клиенту.</small>
      <div class="line">${btn('remove:' + o.id, icon('Trash2', 17) + 'Удалить', 'danger')}${save.split('<div')[0]}</div>
      <div role="alert"></div>
    </form>`,
    true,
  )
}
function order(id) {
  const o = db.orders.find((o) => o.id === id)
  if (o.kind === 'estimate') return photoOrder(o)
  popup(
    'Заявка №' + id,
    `
 <div class="line"><h3>${rub(o.price)} · ${duration(o.min)}</h3><span>${esc(o.name)}</span></div>
 <p>${o.lines.map(esc).join(' · ')}</p>
 <a href="tel:${esc(o.phone)}">${icon('Phone', 16)} ${esc(o.phone)}</a>
 <p>${esc(o.address)}<br>${esc(o.comment)}</p>
 ${gallery(o)}
 <form id="edit" data-id="${id}">
 <div class="pair">${select(
   'Статус',
   'stage',
   stages.map((v, i) => [i, v]),
   o.stage,
 )}${select('Сотрудник', 'worker', [[0, 'Не назначен'], ...db.crew.map((w) => [w.id, w.name])], o.worker)}</div>
 <div class="pair">${field('Дата', 'date', o.date, 'date')}${select(
   'Начало, ' + zone(c),
   'hour',
   Array.from({ length: 24 }, (_, i) => [i, hour(i)]),
   o.hour,
 )}</div>
 ${area('Заметка для команды', 'note', o.note)}
 <small>Telegram · ${{ off: 'отключён', pending: 'отправляется', sent: 'доставлено', error: 'ошибка отправки' }[o.telegram]}</small>
 <div class="line">${btn('remove:' + id, icon('Trash2', 17) + 'Удалить', 'danger')}${save.split('<div')[0]}</div><div role="alert"></div></form>`,
    true,
  )
}
function calendar() {
  const offset = (new Date(month + 'T12:00:00').getDay() + 6) % 7
  const bookings = db.orders.filter((o) => o.kind !== 'estimate' && o.stage !== 4).sort((a, b) => a.hour - b.hour)
  board(`<div class="line months">${btn('month:-1', icon('ChevronLeft'), 'secondary', 'Назад')}<h2>${dateLabel(month, { month: 'long', year: 'numeric' })}</h2>${btn('month:1', icon('ChevronRight'), 'secondary', 'Вперёд')}</div>
 <div class="gridcal">${'Пн Вт Ср Чт Пт Сб Вс'
   .split(' ')
   .map((d) => '<small>' + d + '</small>')
   .join('')}
 ${Array.from({ length: 42 }, (_, i) => {
   const d = dayPlus(month, i - offset),
     count = bookings.filter((o) => o.date === d).length
   return btn(
     'day:' + d,
     '<span>' + Number(d.slice(-2)) + '</span>' + (count ? '<b>' + count + '</b>' : ''),
     (d === day ? 'selected ' : '') +
       (c.closed.includes(d) ? 'nonwork ' : d === db.today ? 'today ' : '') +
       (d.slice(0, 7) !== month.slice(0, 7) ? 'faded' : ''),
   )
 }).join(
   '',
 )}</div><div class="line datebar"><h2>${dateLabel(day)}</h2>${day > db.today ? btn('block', c.closed.includes(day) ? 'Открыть запись' : 'Закрыть запись', 'secondary') : ''}</div>${c.closed.includes(day) ? '<p>Запись закрыта. Уже принятые заявки остаются в календаре.</p>' : ''}${rows(bookings.filter((o) => o.date === day))}`)
}
function staff() {
  board(
    btn('staff:0', icon('Plus') + 'Добавить сотрудника', 'secondary') +
      db.crew
        .map((a) =>
          btn(
            'staff:' + a.id,
            esc(a.name) + '<small>' + esc(a.phone) + '</small>' + icon('ChevronRight', 18),
            'person',
          ),
        )
        .join('') +
      (db.crew.length ? '' : empty('Добавьте сотрудника, чтобы назначать ему заявки.')),
  )
}
function worker(id) {
  const a = db.crew.find((w) => w.id === id) || {}
  popup(
    id ? 'Сотрудник' : 'Новый сотрудник',
    `<form id="crew" data-id="${id}">${field('Имя', 'name', a.name)}${field('Телефон', 'phone', a.phone, 'tel')}${save}${id ? btn('fire:' + id, 'Удалить сотрудника', 'danger') : ''}</form>`,
  )
}
function analytics() {
  if (!db.orders.length) {
    board(empty('После первой заявки здесь появится статистика по услугам и выполненным заказам.'))
    return
  }
  const done = db.orders.filter((o) => o.kind !== 'estimate' && o.stage === 3),
    sum = done.reduce((a, b) => a + b.price, 0)
  const stats = [
    ['Всего заявок', db.orders.length],
    ['Выполнено', done.length],
    ['Сумма выполненных', rub(sum)],
    ['Средний чек', done.length ? rub(sum / done.length) : '—'],
  ]
  const counts = new Map()
  for (const o of db.orders) counts.set(o.lines[0], (counts.get(o.lines[0]) || 0) + 1)
  board(
    '<p>За всё время · в том числе запросов оценки по фото: ' +
      db.orders.filter((o) => o.kind === 'estimate').length + '</p><div class="stats">' +
      stats.map(([a, b]) => '<div><small>' + a + '</small><h2>' + b + '</h2></div>').join('') +
      '</div><h2>Спрос по услугам</h2>' +
      ([...counts]
        .sort((a, b) => b[1] - a[1])
        .map(
          ([a, b]) =>
            '<div class="metric"><div class="line">' +
            esc(a) +
            '<b>' +
            b +
            '</b></div><meter min="0" max="' +
            db.orders.length +
            '" value="' +
            b +
            '"></meter></div>',
        )
        .join('') || empty('Здесь появится распределение заявок по услугам.')),
  )
}
function extra(a) {
  return `<fieldset class="extra">${toggle('Доступна', 'on', a.on)}${field('Название', 'name', a.name)}${select('Показывать для', 'scope', [['all', 'Все услуги'], ['fabric', 'Вся химчистка'], ['cleaning', 'Уборка и окна'], ...c.services.map((v) => [v.id, v.name])], a.scope || 'all')}<div class="pair">${numeric('Цена, ₽', 'price', a.price)}${numeric('Минут', 'min', a.min, 0, 300)}</div>${btn('delExtra', 'Удалить', 'danger')}</fieldset>`
}
function tariffs() {
  board(`<form id="prices"><p>Базовые цены и время указаны за одну единицу работы. Нажмите на услугу для редактирования.</p>
 ${c.services
   .map(
     (
       v,
       i,
     ) => `<details class="rate"><summary>${esc(v.name)} · ${v.on ? rub(v.price) + ' / ' + v.unit : 'скрыто'}${icon('Plus')}</summary>
 <fieldset>${toggle('Показывать на сайте', 'on', v.on)}${field('Название', 'name', v.name)}<div class="pair">${numeric('Цена, ₽', 'price', v.price, 1)}${numeric('Минут', 'min', v.min, 1, 600)}</div>${area('Состав услуги', 'desc', v.desc, 800)}
 <details><summary>Тексты и подсказки</summary><p>Оставьте поле пустым, чтобы скрыть текст.</p>
 ${Object.entries(fields(v.id)).map(([k,label])=>area(label,'copy_'+k,guide(v)[k],500)).join('')}</details></fieldset></details>`,
   )
   .join('')}
 <h2>Надбавки, %</h2><p>Проценты складываются и применяются к стоимости и времени. Длительность округляется вверх до пяти минут.</p>
 <div class="rates">${[...forms, ...fabrics, ...dirt].map((n, i) => numeric(n, 'r' + i, c.rates[i], 0, 300)).join('')}</div>
 <h2>Дополнительные услуги</h2><div id="extras">${c.extras.map(extra).join('')}</div>
 ${btn('addExtra', icon('Plus') + 'Добавить услугу', 'secondary')}${save}</form>`)
}
function settings() {
  pendingLogo = c.logo
  board(`<form id="settings"><div class="pair">${field('Название компании', 'brand', c.brand, 'text', 'required maxlength="38"')}${field('Город', 'city', c.city)}</div>
 <div class="pair">${field('Телефон', 'phone', c.phone, 'tel', '')}${field('Эл. почта', 'email', c.email, 'email', '')}</div>
 <h2>Расписание</h2><div class="pair">${numeric('Начало работы, ч', 'start', c.start, 0, 22)}${numeric('Конец работы, ч', 'end', c.end, 1, 24)}</div>
 <div class="pair">${numeric('Бригад одновременно', 'capacity', c.capacity, 1, 50)}${numeric('Дорога между выездами, мин', 'travel', c.travel, 0, 240)}</div>
 ${select(
   'Часовой пояс выезда',
   'utc',
   Array.from({ length: 11 }, (_, i) => [i + 2, 'UTC+' + (i + 2) + (i === 1 ? ' · Москва' : '')]),
   c.utc,
 )}
 <small>Часы относятся к местному времени. Смена часового пояса не сдвигает существующие записи. Отдельные выходные можно закрыть в календаре.</small>
 <h2>Стиль сайта</h2>
 <div class="pair">${field('Фирменный цвет', 'accent', c.accent, 'color')}${field('Фон студии', 'bg', c.bg, 'color')}</div>
 <div id="sample">${brand(c)}<span class="primary">Выбрать дату</span></div><div class="line"><label class="upload">${icon('ImagePlus')}Логотип<input id="logo" type="file" accept="image/png,image/webp,image/jpeg"></label>${btn('clear', 'Убрать логотип', 'secondary')}</div>
 ${area('Условия обработки данных', 'policy', c.policy, 5000)}${save}</form>`)
  $('#settings').oninput = previewLogo
  $('#logo').onchange = async (e) => {
    try {
      pendingLogo = await fileData(e.target.files[0])
      previewLogo()
    } catch (e) {
      toast(e.message)
    }
  }
}
function previewLogo() {
  const form = $('#settings')
  const name = form.elements.brand.value.trim() || c.brand
  const sample = $('#sample')
  sample.style.backgroundColor = form.elements.bg.value
  sample.innerHTML = brand({ ...c, brand: name, logo: pendingLogo }) + '<span class="primary">Выбрать дату</span>'
  sample.querySelector('.primary').style.backgroundColor = form.elements.accent.value
}
function telegram(){board('<p>В полной версии бот присылает номер заявки, услугу, время и стоимость. В публичной демонстрации Telegram отключён. Контакты и фотографии остаются в этой вкладке.</p>')}
actions(async (k, v, b) => {
  const id = Number(v)
  if (k === 'tab') {
    page = id
    await load()
    scrollTo(0, 0)
  }
  if (k === 'refresh') await load()
  if (k === 'logout') {
    if(confirm('Удалить все тестовые заявки и вернуть начальные настройки этой вкладки?')){
      await api('logout',{})
      location.href='./'
    }
  }
  if(k==='picture'){
    const img=modal.querySelector('[data-act="picture:'+id+'"] img')
    img.classList.toggle('large')
  }
  if (k === 'open') order(id)
  if (k === 'staff') worker(id)
  if (k === 'day') {
    day = v
    calendar()
  }
  if (k === 'block') {
    const closed = c.closed.includes(day) ? c.closed.filter((d) => d !== day) : [...c.closed, day]
    await api('settings', { ...c, closed })
    await load()
    toast(closed.includes(day) ? 'Новые заявки на эту дату закрыты' : 'Запись открыта')
  }
  if (k === 'month') {
    month = (id < 0 ? dayPlus(month, -1) : dayPlus(month, 32)).slice(0, 7) + '-01'
    day = month
    calendar()
  }
  if (k === 'addExtra')
    $('#extras').insertAdjacentHTML('beforeend', extra({ name: '', price: 0, min: 0, on: true }))
  if (k === 'delExtra') b.closest('fieldset').remove()
  if (k === 'clear') {
    pendingLogo = ''
    previewLogo()
  }
  if (k === 'test') {
    await api('test', {})
    toast('Проверочное сообщение отправлено')
  }
  if (['drop', 'fire', 'remove'].includes(k) && confirm('Удалить без возможности восстановления?')) {
    const oid = $('#edit')?.dataset.id
    try {
      await api(k === 'fire' ? 'crew' : k, { remove: true, id })
      modal.close()
      await load()
      if (k === 'drop') order(+oid)
    } catch (e) {
      modal.querySelector('[role=alert]').textContent = e.message
    }
  }
})
document.addEventListener(
  'invalid',
  (e) => {
    const el = e.target.closest('details')
    if (el) el.open = true
  },
  true,
)
document.addEventListener('submit', async (e) => {
  e.preventDefault()
  const f = e.target,
    t = f.id,
    p = Object.fromEntries(new FormData(f)),
    id = +f.dataset.id
  const submit = f.querySelector('button.primary')
  submit.disabled = true
  try {
    if (t === 'login') await api('login', p)
    else if (t === 'edit' && f.hasAttribute('data-estimate'))
      await api('estimate-edit', { id, offer: p.offer, note: p.note })
    else if (t === 'edit')
      await api('edit', { ...p, id, worker: +p.worker, stage: +p.stage, hour: +p.hour })
    else if (t === 'crew') await api('crew', { ...p, id })
    else {
      const next = { ...c }
      if (t === 'settings')
        Object.assign(next, p, {
          start: +p.start,
          end: +p.end,
          capacity: +p.capacity,
          travel: +p.travel,
          utc: +p.utc,
          logo: pendingLogo,
        })
      if (t === 'telegram') Object.assign(next, { chat: p.chat, tg: !!p.tg })
      if (t === 'prices') {
        function read(set) {
          const a = set.elements
          return {
            scope: a.namedItem('scope')?.value,
            name: a.namedItem('name').value,
            on: a.namedItem('on').checked,
            price: +a.namedItem('price').value,
            min: +a.namedItem('min').value,
            desc: a.namedItem('desc')?.value,
            guide: Object.fromEntries([...set.querySelectorAll('textarea[name^="copy_"]')].map(el=>[el.name.slice(5),el.value.trim()])),
          }
        }
        next.services = [...f.querySelectorAll('.rate fieldset')].map(read)
        next.extras = [...f.querySelectorAll('.extra')].map(read)
        next.rates = c.rates.map((_, i) => +p['r' + i])
      }
      await api('settings', next)
    }
    modal.close()
    await load()
    if (t !== 'login') toast('Сохранено')
  } catch (e) {
    submit.disabled = false
    f.querySelector('[role=alert]').textContent = e.message
    if (e.status === 401 && t !== 'login') login()
  }
})
await load()
