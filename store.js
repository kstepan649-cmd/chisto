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
import {
  forms,
  fabrics,
  dirt,
  initial,
  quote,
  applicable,
  zone,
  rub,
  duration,
  hour,
  variants,
  dayPlus,
  slots,
  dateLabel,
} from './calc.js'
const { cfg: c } = await api('public')
const list = c.services.filter((v) => v.on),
  current = () => list.find((v) => v.id === s.id)
let bookingBusy = false
let s = initial(
    list.find((a) => a.id === new URLSearchParams(location.search).get('service')) || list[0],
  ),
  clean = true,
  model,
  previous,
  photos = [],
  schedule,
  date,
  time
const glyph = {
  sofa: 'Sofa',
  chair: 'Armchair',
  mat: 'BedDouble',
  rug: 'Grid2x2',
  deep: 'BrushCleaning',
  regular: 'House',
  repair: 'PaintRoller',
  window: 'PanelsTopLeft',
}
const nav =
  btn('services', 'Услуги ' + icon('ChevronDown', 16)) +
  '<a href="#process">Перед выездом</a>' +
  btn('contacts', 'Контакты')
const login = '<a href="./?owner" class="login">' + icon('UserRound', 18) + 'Демо-кабинет</a>'
const contact = `<div class="contact"><span>${icon('MapPin', 18)}${esc(c.city)}</span>${c.phone ? '<a href="tel:' + esc(c.phone) + '">' + icon('Phone') + esc(c.phone) + '</a>' : ''}${c.email ? '<a href="mailto:' + esc(c.email) + '">' + icon('Mail') + esc(c.email) + '</a>' : ''}</div>`
theme(c)
root.innerHTML = `
<header class="top">${brand(c)}<nav>${nav}</nav><div class="row city">${icon('MapPin', 18)}${esc(c.city)}</div>${login}${btn('menu', icon('Menu', 26), 'mobile', 'Меню')}</header>
<div id="home">
<section id="viewer">
 <div class="title"><h1></h1>${btn('details', icon('Info', 17) + 'Что входит в услугу', 'details')}</div>
 <div id="media"><div id="model" tabindex="0" role="group" aria-label="3D-модель. Стрелки для поворота, плюс и минус для масштаба"></div><div id="alt"></div>
 <div id="hint"><svg width="41" height="23" viewBox="0 0 42 23" fill="none" stroke="currentColor" stroke-width="1.55"><path d="M15 16C-7 14 0 5 11 5M31 5c16 3 12 11-10 11l4-4m-4 4 4 4"/></svg>Вращайте модель</div></div>
 <div class="toolbar"><div id="compare"></div><div class="tools"><div>${btn('zoom:minus', icon('Minus'), '', 'Отдалить')}${btn('zoom:plus', icon('Plus'), '', 'Приблизить')}</div>${btn('expand', icon('Maximize', 19), 'round', 'На весь экран')}</div></div>
</section>
<aside id="panel"></aside>
</div>
<section id="estimate" class="lower"></section>
<section id="catalog" class="lower" ${list.length < 2 ? 'hidden' : ''}>
 <div><h2>Другие услуги</h2><p>Базовые тарифы. Выберите услугу, чтобы рассчитать стоимость для себя.</p></div>
 <div id="tariffs"></div>
</section>
<section id="process" class="lower">
 <div><h2>Перед выездом</h2><p>${esc(c.city)} · с ${hour(c.start)} до ${hour(c.end)} (${zone(c)})</p>
 <p>Оставьте заявку на удобное время. Мастер свяжется с вами и согласует стоимость до начала работы.</p>
 ${btn('visit', 'Выбрать дату' + icon('ArrowRight', 20), 'visit-link')}</div>
 <div id="faq"></div>
</section>
<footer>${brand(c)}${contact}${btn('policy', 'Обработка данных')}<a href="./?owner">Для владельца</a></footer>`
const view = $('#viewer'),
  host = $('#model'),
  alt = $('#alt'),
  panel = $('#panel')
const is3d = () => variants.includes(s.id)
function diagram(i) {
  return `<svg aria-hidden="true" width="60" height="32" viewBox="0 0 64 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="7" y="5" width="50" height="20" rx="4"/><path d="M24 5v10M40 5v10"/><rect x="8" y="15" width="48" height="11" rx="2" fill="var(--fill)"/><path d="M24 15v11m16-11v11M9 26v3m46-3v3"/><g fill="var(--fill)"><rect x="3" y="12" width="7" height="14" rx="2"/><rect x="54" y="12" width="7" height="14" rx="2"/>${i ? '<rect x="40" y="16" width="14" height="15" rx="2"/>' : ''}${i === 2 ? '<rect x="10" y="16" width="14" height="15" rx="2"/>' : ''}</g></svg>`
}
function explain() {
  const v = current(), q = quote(c, s), sofa = s.id === 'sofa'
  const base = v.price * s.seats
  const line = (label, amount) => '<div><dt>' + esc(label) + '</dt><dd>' + amount + '</dd></div>'
  const rates = [[dirt[s.dirt] + ' загрязнение', c.rates[7 + s.dirt]]]
  if (sofa) rates.unshift([forms[s.form] + ' диван', c.rates[s.form]])
  if (sofa || s.id === 'chair') rates.push([fabrics[s.fabric], c.rates[3 + s.fabric]])
  const items = [line(q.lines[1] + ' × ' + rub(v.price), rub(base))]
  let running = 100
  for (const [label, rate] of rates) {
    if (!rate) continue
    const before = Math.round(base * running / 100)
    running += rate
    items.push(line(label + ' (+' + rate + '%)', rub(Math.round(base * running / 100) - before)))
  }
  for (const i of s.extras) items.push(line(c.extras[i].name, rub(c.extras[i].price)))
  const estimate = $('#estimate')
  if (estimate.dataset.service !== s.id) {
    estimate.dataset.service = s.id
    estimate.innerHTML = `<div><h2>Что входит в работу</h2><p>${esc(v.desc)}</p>
      ${sofa ? '<img loading="lazy" src="./process.webp" alt="Насадка экстрактора собирает влагу с обивки">' : ''}</div>
      <div class="bill"><h3>Как складывается цена</h3><dl></dl>
      <p>Надбавки считаются от базовой суммы. Выбранные дополнения уже включены в итог.</p>
      <a href="#home">Изменить расчёт</a></div>`
    $('#tariffs').innerHTML = list.filter(a => a.id !== s.id).map(a =>
      btn('service:' + a.id, '<span>' + esc(a.name) + '</span><span>' + rub(a.price) + ' / ' + esc(a.unit) + '</span>' + icon('ArrowRight',18))).join('')
    const answers = [
      ['Как подготовиться?', {
        sofa:'Снимите пледы, уберите вещи с дивана и освободите проход. Если есть ярлык с составом обивки, покажите его мастеру.',
        chair:'Снимите накидку и освободите место вокруг кресла. Покажите мастеру ярлык с рекомендациями по уходу, если он сохранился.',
        mat:'Снимите постельное бельё и наматрасник. Уточните при записи, если нужно почистить обе стороны.',
        rug:'Измерьте длину и ширину ковра и перемножьте их. Например, для ковра 2 × 3 м укажите 6 м². Сообщите, если на ковре стоит тяжёлая мебель.',
        window:'Освободите подоконники и обеспечьте доступ к окнам. Уточните в комментарии, какие створки не открываются.',
        repair:'Сообщите, закончены ли отделочные работы и остался ли строительный мусор. Укажите, где видны следы краски или клея.',
      }[s.id] || 'Уберите личные вещи с открытых поверхностей и укажите в комментарии, каким комнатам уделить больше внимания.'],
      ['Какие фото приложить?', is3d() ? 'Снимите предмет целиком, затем пятно вблизи при дневном свете. Напишите, когда оно появилось и чем вы уже пробовали его вывести.' : 'Покажите общий вид и участки, которым нужно уделить особое внимание. Снимки можно добавить после выбора даты.'],
      ...(is3d() ? [
        ['Удастся ли вывести пятна полностью?', 'Это зависит от материала, давности пятна и предыдущих попыток его удалить. Режим «После чистки» показывает пример. Состояние ткани мастер оценит на месте.'],
        ['Сколько времени займёт сушка?', 'В расчёте указано время работы мастера. Сушка займёт дополнительное время. Срок зависит от материала и влажности воздуха. Дождитесь полного высыхания поверхности.']
      ] : [['Что указать в комментарии?', 'Отметьте труднодоступные места, особенности отделки и ограничения по доступу. Если есть пропускной режим, укажите, как оформить пропуск.']]),
      ['Как перенести визит?', c.phone ? 'Позвоните по номеру '+c.phone+' и назовите номер заявки.' : 'Назовите удобную дату, когда мастер позвонит подтвердить заявку.']
    ]
    $('#faq').innerHTML = answers.map(([question, answer]) => '<details><summary>'+esc(question)+'</summary><p>'+esc(answer)+'</p></details>').join('')
  }
  $('#estimate dl').innerHTML = items.join('') + line('Итого · ' + duration(q.min), rub(q.price))
}
function updateVisual() {
  explain()
  const show = is3d()
  view.classList.toggle('plain', !show)
  $('#compare').innerHTML =
    btn('before', 'До чистки', clean ? '' : 'active') +
    btn('after', 'После чистки', clean ? 'active' : '')
  host.hidden = !show
  if (show) {
    alt.innerHTML = ''
    if (model) model.update(s, clean)
    const name = s.id === 'sofa' ? s.id + s.seats + s.form : s.id + '20'
    view.style.setProperty('--shot', 'url(./' + name + '.webp)')
    view.style.setProperty(
      '--fabric',
      [
        'none',
        'saturate(.38) hue-rotate(174deg) brightness(1.35)',
        'hue-rotate(-61deg) saturate(.53)',
        'hue-rotate(154deg)',
      ][s.fabric],
    )
    view.classList.toggle('dirty', !clean)
    view.style.setProperty('--strength', 0.4 + s.dirt * 0.29)
  } else
    alt.innerHTML =
      '<div>' +
      icon(glyph[s.id], 44) +
      '<strong>' +
      s.seats +
      ' ' +
      current().unit +
      '</strong><p>' +
      esc(current().desc) +
      '</p></div>'
}
function number(price) {
  const start = previous ?? price,
    t = performance.now()
  previous = price
  const node = $('#price')
  node.animation = t
  function render(now) {
    const k = Math.min(1, (now - t) / 340)
    if (node.animation !== t) return
    node.textContent = rub(price + (start - price) * (1 - k) ** 4)
    if (k < 1 && node.isConnected) requestAnimationFrame(render)
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) node.textContent = rub(price)
  else requestAnimationFrame(render)
}
const swatch = (i) => '<span class="swatch s' + i + '"></span>'
function paint() {
  const focused = document.activeElement?.dataset.act
  const v = current(),
    sofa = s.id === 'sofa',
    fabric = sofa || s.id === 'chair',
    q = quote(c, s)
  $('h1').textContent = v.name
  const choices = (a, key) =>
    a
      .map((n, i) =>
        btn(key + ':' + i, (key === 'form' ? diagram(i) : '') + n, s[key] === i ? 'selected' : ''),
      )
      .join('')
  panel.innerHTML = `<div class="line"><h2>${sofa ? 'Ваш диван' : 'Расчёт услуги'}</h2>${btn('reset', icon('RotateCcw', 16) + 'Сбросить', 'reset')}</div>
 ${sofa ? '<div><h3>Тип дивана</h3><div class="forms">' + choices(forms, 'form') + '</div></div>' : ''}
 <div class="line"><label for="qty">${sofa ? 'Количество мест' : v.unit === 'м²' ? 'Площадь, м²' : s.id === 'window' ? 'Количество створок' : 'Количество, шт.'}</label>
 <div class="counter">${btn('step:-1', icon('Minus', 18), '', 'Уменьшить')}<input id="qty" aria-label="Количество" type="number" value="${s.seats}" min="${sofa ? (s.form === 2 ? 3 : 2) : 1}" max="${sofa ? 5 : 500}">${btn('step:1', icon('Plus', 18), '', 'Увеличить')}</div></div>
 ${fabric ? `<div><h3>Материал обивки</h3>${btn('fabric', swatch(s.fabric) + fabrics[s.fabric] + icon('ChevronDown', 18), 'choose')}</div>` : ''}
 <div><h3>Степень загрязнения</h3><div class="levels">${choices(dirt, 'dirt')}</div><small class="dirt-help">${['Пыль и обычные следы использования','Заметные пятна или засаленные участки','Много пятен или стойкий запах'][s.dirt]}</small></div>
 ${c.extras.some((a) => applicable(a, s.id)) ? btn('extras', icon('Plus', 18) + 'Дополнительные услуги' + (s.extras.length ? ' (' + s.extras.length + ')' : ''), 'extras') : ''}
 <div class="total"><div class="line"><div><small>Предварительная стоимость</small><strong id="price" aria-live="polite">${rub(previous ?? q.price)}</strong></div><span>${icon('Clock3', 19)}${duration(q.min)}</span></div>
 ${btn('book', 'Выбрать дату' + icon('ArrowRight', 22), 'primary')}</div>`
  const qty = $('#qty')
  qty.previousElementSibling.disabled = s.seats <= +qty.min
  qty.nextElementSibling.disabled = s.seats >= +qty.max
  qty.oninput = () => {
    if (!qty.value || !qty.validity.valid) return
    s.seats = +qty.value
    qty.previousElementSibling.disabled = s.seats <= +qty.min
    qty.nextElementSibling.disabled = s.seats >= +qty.max
    const next = quote(c, s)
    number(next.price)
    $('.total span').innerHTML = icon('Clock3', 19) + duration(next.min)
    updateVisual()
  }
  qty.onchange = () => {
    qty.value = Math.max(+qty.min, Math.min(+qty.max, Math.round(+qty.value)))
    qty.oninput()
  }
  number(q.price)
  updateVisual()
  for (const b of document.querySelectorAll('.forms button,.levels button,#compare button'))
    b.setAttribute('aria-pressed', String(b.matches('.active,.selected')))
  if (focused && !modal.open)
    document.querySelector('[data-act="' + focused + '"]')?.focus({ preventScroll: true })
}
paint()
function fallback() {
  model = null
  host.setAttribute('aria-label', 'Предпросмотр без вращения')
  host.tabIndex = -1
  view.classList.add('fallback')
  host.innerHTML = '<div class="still"></div>'
}
import('./studio.js')
  .then(({ studio }) => {
    if (!window.WebGL2RenderingContext) return fallback()
    model = studio(host)
    updateVisual()
    $('canvas').addEventListener('webglcontextlost', fallback)
  })
  .catch(fallback)
host.onkeydown = (e) => {
  let cmd = { ArrowLeft: 'left', ArrowRight: 'right', '+': 'plus', '-': 'minus' }[e.key]
  if (cmd) {
    e.preventDefault()
    model?.control(cmd)
  }
}
function expand() {
  const full = view.classList.toggle('full')
  document.body.classList.toggle('lock', full)
  for (const el of document.querySelectorAll('.top,#panel,.lower,footer')) el.inert = full
  const b = $('[data-act=expand]')
  b.innerHTML = icon(full ? 'Minimize' : 'Maximize', 19)
  b.title = full ? 'Свернуть' : 'На весь экран'
  b.setAttribute('aria-label', b.title)
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && view.classList.contains('full') && !modal.open) expand()
})
function services() {
  popup(
    'Услуги',
    '<div class="options">' +
      list
        .map((v) =>
          btn(
            'service:' + v.id,
            icon(glyph[v.id], 22) + esc(v.name) + icon(s.id === v.id ? 'Check' : 'ChevronRight', 18),
            v.id === s.id ? 'chosen' : '',
          ),
        )
        .join('') +
      '</div>',
  )
}
function extras() {
  popup(
    'Дополнительные услуги',
    '<div class="options">' +
      c.extras
        .map((a, i) =>
          applicable(a, s.id)
            ? btn(
                'extra:' + i,
                icon(s.extras.includes(i) ? 'CircleCheck' : 'Plus') +
                  esc(a.name) +
                  '<span>' +
                  rub(a.price) +
                  '</span>',
                s.extras.includes(i) ? 'chosen' : '',
              )
            : '',
        )
        .join('') +
      '</div>' +
      btn('close', 'Готово · ' + rub(quote(c, s).price), 'primary'),
  )
}
actions(async (k, v) => {
  if (k === 'visit') k = 'book'
  if (k === 'menu') popup('Меню', '<div class="options">' + nav + login + '</div>')
  if (k === 'contacts')
    popup(
      'Контакты',
      contact +
        '<p>Выезды с ' +
        hour(c.start) +
        ' до ' +
        hour(c.end) +
        ' (' +
        zone(c) +
        '). Оставьте заявку, чтобы согласовать визит.</p>' +
        btn('book', 'Выбрать дату', 'primary'),
    )
  if (k === 'policy') popup('Обработка данных', '<p>' + esc(c.policy) + '</p>')
  if (k === 'details')
    popup(
      current().name,
      '<p>' +
        esc(current().desc) +
        '</p><p>Базовый тариф · ' +
        rub(current().price) +
        ' за ' +
        current().unit +
        '</p>' +
        btn('close', 'Понятно', 'primary'),
    )
  if (k === 'services') services()
  if (k === 'fabric')
    popup(
      'Материал обивки',
      '<div class="options">' +
        fabrics
          .map((n, i) =>
            btn(
              'cloth:' + i,
              swatch(i) + n + icon(i === s.fabric ? 'Check' : 'ChevronRight'),
              i === s.fabric ? 'chosen' : '',
            ),
          )
          .join('') +
        '</div>',
    )
  if (k === 'zoom') model?.control(v)
  if (k === 'expand') expand()
  if (k === 'extras') extras()
  if (k === 'book' && !bookingBusy) {
    bookingBusy = true
    try {
      await booking()
    } finally {
      bookingBusy = false
    }
  }
  if (k === 'day') {
    date = v
    time = undefined
    dates()
    $('#days .selected').focus({ preventScroll: true })
  }
  if (k === 'time') {
    time = +v
    dates()
    $('#times .selected').focus({ preventScroll: true })
  }
  if (k === 'unfile') {
    photos.splice(+v, 1)
    showPhotos()
  }
  if (!['service', 'cloth', 'form', 'dirt', 'step', 'reset', 'extra', 'before', 'after'].includes(k))
    return
  if (k === 'service') {
    history.replaceState(null, '', './?service=' + v)
    s = initial(list.find((a) => a.id === v))
    clean = true
    modal.close()
    model?.control('reset')
    scrollTo(0, 0)
    $('h1').tabIndex = -1
    $('h1').focus({preventScroll:true})
  }
  if (k === 'reset') {
    s = initial(current())
    clean = true
    model?.control('reset')
  }
  if (k === 'cloth') {
    s.fabric = +v
    modal.close()
  }
  if (k === 'form') {
    s.form = +v
    if (s.form === 2) s.seats = Math.max(s.seats, 3)
  }
  if (k === 'step') s.seats = Math.max(+$('#qty').min, Math.min(+$('#qty').max, s.seats + +v))
  if (k === 'extra') {
    s.extras = s.extras.includes(+v) ? s.extras.filter((x) => x !== +v) : [...s.extras, +v]
    extras()
  }
  if (k === 'dirt') {
    s.dirt = +v
    clean = false
  }
  if (k === 'before' || k === 'after') clean = k === 'after'
  paint()
})
modal.addEventListener('cancel', (e) => {
  if (modal.dataset.sending) e.preventDefault()
})
modal.addEventListener('close', () => {
  if (!modal.open) {
    photos = []
    modal.replaceChildren()
  }
})
modal.addEventListener('click', (e) => {
  if (e.target.closest('a')) modal.close()
})
function dates() {
  const strip = $('#days'),
    scroll = strip.scrollLeft
  const { min } = quote(c, s),
    open = (d) => slots(c, d, min, schedule.busy)
  strip.innerHTML = Array.from({ length: 60 }, (_, i) => {
    const d = dayPlus(schedule.today, i + 1)
    return `<button type="button" class="${d === date ? 'selected' : ''}" data-act="day:${d}" ${open(d).length ? '' : 'disabled'}>${dateLabel(d, { weekday: 'short' })}<b>${d.slice(-2)}</b>${dateLabel(d, { month: 'short' })}</button>`
  }).join('')
  strip.scrollLeft = scroll
  $('#times').innerHTML = open(date)
    .map((h) => btn('time:' + h, hour(h), h === time ? 'selected' : ''))
    .join('')
  for (const b of document.querySelectorAll('#days button,#times button'))
    b.setAttribute('aria-pressed', String(b.matches('.selected')))
  $('#selection').textContent =
    time === undefined
      ? 'Выберите время начала работы'
      : dateLabel(date) +
        ' · ' +
        hour(time) +
        ' – ' +
        String(Math.floor(time + quote(c, s).min / 60)).padStart(2, '0') +
        ':' +
        String(quote(c, s).min % 60).padStart(2, '0') +
        ' (' +
        zone(c) +
        ')'
  $('#booking-next').disabled = time === undefined
  $('#confirm').disabled = time === undefined || $('#upload').disabled
}
function showPhotos() {
  $('#photos').innerHTML = photos
    .map((p, i) =>
      btn(
        'unfile:' + i,
        '<img alt="Фото ' + (i + 1) + '" src="' + p + '">' + icon('X', 16),
        '',
        'Удалить фото',
      ),
    )
    .join('')
}
async function booking() {
  schedule = await api('public')
  const q = quote(c, s)
  if (schedule.cfg.rev !== c.rev)
    return popup('Тарифы изменились', '<a class="primary" href="./">Обновить расчёт</a>')
  date = Array.from({ length: 60 }, (_, i) => dayPlus(schedule.today, i + 1)).find(
    (d) => slots(c, d, q.min, schedule.busy).length,
  )
  if (!date)
    return popup(
      'Нет свободного окна',
      '<p>За ближайшие 60 дней нет окна на ' +
        duration(q.min) +
        '. Попробуйте уменьшить объём работ или согласовать несколько визитов.</p>' +
        contact,
    )
  time = undefined
  photos = []
  popup(
    'Пробная заявка',
    `<p>${q.lines.map(esc).join(' · ')}</p><p class="notice">Демонстрация без выезда. Заявка появится только в кабинете этой вкладки.</p><form id="order" autocomplete="off">
 <div id="booking-date"><div class="line"><h3>Дата выезда</h3><small>Время · ${zone(c)}</small></div><div id="days"></div><div id="times"></div><small id="selection" aria-live="polite"></small><button type="button" class="primary" id="booking-next" disabled>Указать контакты</button></div><div id="booking-contacts" hidden><button type="button" id="booking-back" class="secondary">Изменить время</button><p id="booking-summary"></p>
 <div class="pair">${field('Имя', 'name', 'Демо', 'text', 'required maxlength="70" autocomplete="off"')}${field('Телефон', 'phone', '+7 000 000-00-00', 'tel', 'required placeholder="+7" autocomplete="off" maxlength="25"')}</div>
 ${field('Адрес', 'address', 'Тестовый адрес', 'text', 'required minlength="4" maxlength="250" autocomplete="off"')}
 <label class="field">Комментарий<textarea name="comment" rows="2" maxlength="1200" placeholder="Например, пятна от кофе"></textarea></label>
 <label class="upload">${icon('ImagePlus')}Добавить фото<input type="file" id="upload" multiple accept="image/png,image/webp,image/jpeg"></label><small>До 3 фото, каждое до 4 МБ</small><div id="photos"></div>
 <details><summary>Как используем данные ${icon('ChevronDown', 16)}</summary><p>${esc(c.policy)}</p></details>
 <label class="agree"><input type="checkbox" required>Использую только тестовые данные</label>
 <div class="line"><b>${rub(q.price)} · ${duration(q.min)}</b><button class="primary" id="confirm">Создать пробную заявку</button></div></div><div role="alert"></div></form>`,
    true,
  )
  const showContacts = (show) => {
    $('#booking-date').hidden = show
    $('#booking-contacts').hidden = !show
    if (show) $('#booking-summary').textContent = $('#selection').textContent + ' · ' + rub(q.price)
    modal.scrollTop = 0
    $(show ? '[name=name]' : '#booking-next').focus({ preventScroll: true })
  }
  $('#booking-next').onclick = () => showContacts(true)
  $('#booking-back').onclick = () => showContacts(false)
  dates()
  $('#days .selected').scrollIntoView({ block: 'nearest', inline: 'nearest' })
  $('#upload').onchange = async (e) => {
    const form = e.target.form
    form.querySelector('[role=alert]').textContent = ''
    e.target.disabled = true
    $('#confirm').disabled = true
    try {
      if (photos.length + e.target.files.length > 3) throw Error('Максимум 3 фотографии')
      const next = await Promise.all([...e.target.files].map(fileData))
      if (form.isConnected && modal.open) {
        photos.push(...next)
        showPhotos()
      }
    } catch (err) {
      form.querySelector('[role=alert]').textContent = err.message
    } finally {
      e.target.value = ''
      e.target.disabled = false
      form.querySelector('#confirm').disabled = time === undefined
    }
  }
  $('#order').onsubmit = async (e) => {
    e.preventDefault()
    const form = e.target,
      b = $('#confirm')
    if (time === undefined || b.disabled) return
    b.disabled = true
    b.textContent = 'Сохраняем…'
    form.inert = true
    modal.dataset.sending = 'true'
    try {
      const r = await api('order', {
        ...Object.fromEntries(new FormData(form)),
        images: photos,
        s,
        rev: c.rev,
        date,
        hour: time,
        consent: true,
      })
      delete modal.dataset.sending
      photos = []
      popup(
        'Пробная заявка №' + r.id + ' сохранена',
        `<p>${esc(current().name)} · ${rub(q.price)}</p><h3>${dateLabel(date)} в ${hour(time)} (${zone(c)})</h3><p>Откройте демо-кабинет в этой вкладке, чтобы назначить сотрудника и изменить статус заявки.</p><a class="primary" href="./?owner">Открыть кабинет</a>`,
      )
    } catch (err) {
      delete modal.dataset.sending
      form.inert = false
      b.disabled = false
      b.textContent = 'Создать пробную заявку'
      form.querySelector('[role=alert]').textContent = err.message
      if (err.status === 409) {
        schedule = await api('public')
        time = undefined
        if (schedule.cfg.rev !== c.rev)
          return popup('Тарифы изменились', '<a class="primary" href="./">Обновить расчёт</a>')
        dates()
        showContacts(false)
      }
    }
  }
}
