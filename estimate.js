import { api, esc, field, fileData, icon, modal, popup } from './boot.js'
import { fabrics, photoFields, variants } from './calc.js'
import { photoAccept, photoLimit } from './demo.js'

// Each slot has a distinct purpose. Replacing a file is atomic: leave the old
// preview and every other field intact until the new file has decoded.
function slot(title, index) {
  return `<div class="photo-slot">
    <label class="upload">
      <img alt="" hidden>
      <span class="slot-action">${icon('ImagePlus', 22)}<b>${esc(title)}</b></span>
      <small>${index ? 'По желанию' : 'Обязательное фото'}</small>
      <input type="file" id="photo-${index}" accept="${photoAccept}" aria-label="${esc(title)}"
        ${index ? '' : 'aria-required="true"'} aria-describedby="photo-limit photo-error">
    </label>
    <button type="button" class="round" aria-label="Удалить: ${esc(title)}" hidden>${icon('X', 18)}</button>
  </div>`
}

export function estimate(c, service, selection) {
  const [whole, quantity, material] = photoFields[service.id]
  const closeup = variants.includes(service.id) ? 'Пятно крупно' : 'Сложный участок'
  const isArea = service.unit === 'м²'
  const quantityAttrs = 'max="10000" ' + (isArea
    ? 'min="0.01" step="0.01" inputmode="decimal"'
    : 'min="1" step="1" inputmode="numeric"')
  const qty = selection.pickedQuantity ? selection.seats : ''
  const fabric = selection.pickedMaterial ? fabrics[selection.fabric] : ''
  const details = [quantity, material, 'комментарий'].filter(Boolean).join(', ').toLowerCase()
  popup(
    'Узнать цену по фото',
    `<p class="photo-intro"><strong>${esc(service.name)}.</strong> Точный адрес и дата пока не нужны. Цену и время выезда подтвердит мастер.</p>
    <form id="photo-request" autocomplete="off">
      <div class="photo-grid">
        ${slot(whole, 0)}${slot(closeup, 1)}
      </div>
      <small id="photo-limit">До ${photoLimit} МБ на фото. Не добавляйте снимки с личными данными.</small>
      <div id="photo-error" role="alert"></div>
      <div class="pair">
        ${field('Район', 'district', '', 'text', 'required minlength="2" maxlength="90" placeholder="Без улицы и дома"')}
        ${field('Телефон для связи', 'phone', '+7 000 000-00-00', 'tel', 'required maxlength="25" autocomplete="off"')}
      </div>
      <details class="photo-more" ${qty || fabric ? 'open' : ''}>
        <summary><span>Детали по желанию<small>${esc(details)}</small></span>${icon('ChevronDown', 18)}</summary>
        <div class="${material ? 'pair' : ''}">
          ${field(quantity, 'quantity', qty, 'number', quantityAttrs)}
          ${material ? field(material, 'material', fabric, 'text', 'maxlength="70" placeholder="Если знаете"') : ''}
        </div>
        <label class="field">Комментарий<textarea name="comment" rows="2" maxlength="500" placeholder="Что важно учесть?"></textarea></label>
      </details>
      <div class="notice">
        <label class="agree"><input type="checkbox" required>Использую только тестовые данные</label>
        <small>Демо: запрос и фото останутся в этой вкладке. Мастер их не получит.</small>
      </div>
      <div role="alert" id="request-error"></div>
      <button class="primary" type="submit">Сохранить пробный запрос</button>
    </form>`,
    true,
  )
  const form = modal.querySelector('#photo-request')
  const submit = form.querySelector('[type=submit]')
  const error = form.querySelector('#photo-error')
  const slots = [...form.querySelectorAll('.photo-slot')]
  const images = []
  let pending = 0
  for (const [i, container] of slots.entries()) {
    const input = container.querySelector('input')
    const remove = container.querySelector('button')
    const preview = container.querySelector('img')
    const caption = container.querySelector('small')
    const hint = caption.textContent
    function render(data) {
      images[i] = data
      preview.hidden = remove.hidden = !data
      if (data) preview.src = data
      else preview.removeAttribute('src')
      caption.textContent = data ? 'Заменить фото' : hint
      container.classList.toggle('filled', !!data)
    }
    remove.onclick = () => {
      render(null)
      error.textContent = ''
      input.focus()
    }
    input.onchange = async () => {
      const file = input.files[0]
      if (!file) return
      input.value = ''
      error.textContent = ''
      input.disabled = remove.disabled = submit.disabled = true
      pending++
      caption.textContent = 'Сжимаем…'
      try {
        render(await fileData(file))
      } catch (e) {
        render(images[i])
        error.textContent = e.message
      } finally {
        pending--
        input.disabled = remove.disabled = false
        submit.disabled = pending > 0
        if (form.isConnected && modal.open && document.activeElement === document.body)
          input.focus({ preventScroll: true })
      }
    }
  }
  form.onsubmit = async (e) => {
    e.preventDefault()
    if (pending || submit.disabled) return
    if (!images[0]) {
      error.textContent = 'Добавьте обязательное фото: «' + whole + '».'
      slots[0].querySelector('input').focus()
      return
    }
    submit.disabled = true
    form.inert = true
    modal.dataset.sending = 'true'
    try {
      const { id } = await api('estimate', {
        ...Object.fromEntries(new FormData(form)),
        service: service.id,
        images: images.filter(Boolean),
        rev: c.rev,
        consent: true,
      })
      popup(
        'Запрос на оценку №' + id + ' сохранён',
        `<p>${esc(service.name)} · ${esc(form.elements.district.value.trim())}</p>
        <p>Время не забронировано. Цену и дату согласуют с мастером после оценки фото.</p>
        <p class="notice">Это демо. Запрос виден только в этой вкладке, уведомления не отправляются.</p>
        <a class="primary" href="./?owner">Открыть демо-кабинет</a>`,
      )
      modal.querySelector('a').focus({ preventScroll: true })
    } catch (err) {
      form.inert = false
      submit.disabled = false
      form.querySelector('#request-error').textContent = err.message
      submit.focus()
    } finally {
      delete modal.dataset.sending
    }
  }
}
