import { icons } from './icons.js'
export const $ = (q) => document.querySelector(q),
  root = $('#root'),
  modal = $('#modal')
export const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const icon = (name, size = 20) =>
  '<svg aria-hidden="true" width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  icons[name]
    .map(
      ([tag, attr]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attr)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('') +
  '</svg>'
export const btn = (act, html, cls = '', title = '') =>
  `<button type="button" class="${cls}" data-act="${act}" ${title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : ''}>${html}</button>`
export const brand = (c) =>
  `<a href="./" class="brand">${c.logo ? '<img alt="" src="' + c.logo + '">' : '<svg viewBox="0 0 40 40"><path fill="currentColor" d="M37 9a20 20 0 1 0 0 22l-9-6a9.5 9.5 0 1 1 0-10Z"/><path fill="currentColor" d="M30 11q1 8 10 9-9 1-10 9-1-8-10-9 9-1 10-9"/></svg>'}${esc(c.brand)}</a>`
let timeout
export function toast(s) {
  clearTimeout(timeout)
  $('#toast').textContent = s
  $('#toast').className = 'show'
  timeout = setTimeout(() => ($('#toast').className = ''), 4000)
}
export {api,compact as fileData} from './demo.js'
export function popup(title, body, wide = false) {
  modal.className = wide ? 'wide' : ''
  modal.innerHTML =
    `<header><h2>${esc(title)}</h2>${btn('close', icon('X'), 'round', 'Закрыть')}</header>` + body
  modal.setAttribute('aria-label', title)
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
export const field = (title, key, value = '', type = 'text', attrs = 'required') =>
  `<label class="field">${esc(title)}<input name="${key}" value="${esc(value)}" type="${type}" ${attrs}></label>`
export function theme(c) {
  const rgb = (h) =>
    [1, 3, 5]
      .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .reduce(
        (a, v, i) =>
          a + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
        0,
      )
  const css = document.documentElement.style
  css.setProperty('--brand', c.accent)
  css.setProperty('--bg', c.bg)
  css.setProperty('--on', rgb(c.accent) > 0.18 ? '#10131a' : '#fff')
  css.setProperty('--ink', rgb(c.accent) > 0.18 ? '#181c24' : c.accent)
  css.setProperty('--scene', rgb(c.bg) < 0.36 ? '#fff' : '#12151b')
}
export function actions(fn) {
  document.addEventListener('click', async (e) => {
    if (modal.dataset.sending) return
    const el = e.target.closest('[data-act]')
    if (e.target === modal) {
      const r = modal.getBoundingClientRect()
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        modal.close()
    }
    if (!el) return
    const [k, v] = el.dataset.act.split(':')
    if (k === 'close') return modal.close()
    try {
      await fn(k, v, el)
    } catch (e) {
      toast(e.message)
    }
  })
}
import(new URLSearchParams(location.search).has('owner') ? './owner.js' : './store.js').catch((e) => {
  root.textContent = 'Не удалось загрузить страницу. Обновите её.'
  console.error(e)
})
