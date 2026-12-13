(() => {
  const $ = (selector, root = document) => root.querySelector(selector)
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]

  function tickCountdown() {
    $$('[data-countdown]').forEach((node) => {
      const target = new Date(node.getAttribute('data-target')).getTime()
      if (!Number.isFinite(target)) return
      let remaining = Math.max(0, target - Date.now())
      const days = Math.floor(remaining / 86_400_000)
      remaining -= days * 86_400_000
      const hours = Math.floor(remaining / 3_600_000)
      remaining -= hours * 3_600_000
      const minutes = Math.floor(remaining / 60_000)
      remaining -= minutes * 60_000
      const seconds = Math.floor(remaining / 1000)
      const set = (name, value) => {
        const el = $(`[data-${name}]`, node)
        if (el) el.textContent = value
      }
      set('days', String(days))
      set('hours', String(hours).padStart(2, '0'))
      set('minutes', String(minutes).padStart(2, '0'))
      set('seconds', String(seconds).padStart(2, '0'))
    })
  }

  tickCountdown()
  window.setInterval(tickCountdown, 1000)

  const modal = $('#wish-modal')
  const form = $('#wish-form')
  const nameInput = $('[data-wish-name]')
  const contentInput = $('[data-wish-content]')
  const counter = $('[data-wish-count]')
  let lastFocused = null

  function openModal() {
    if (!modal) return
    lastFocused = document.activeElement
    modal.classList.add('is-open')
    modal.setAttribute('aria-hidden', 'false')
    document.body.classList.add('modal-open')
    window.setTimeout(() => nameInput?.focus(), 220)
  }

  function closeModal() {
    if (!modal) return
    modal.classList.remove('is-open')
    modal.setAttribute('aria-hidden', 'true')
    document.body.classList.remove('modal-open')
    if (lastFocused instanceof HTMLElement) lastFocused.focus()
  }

  $$('[data-open-wish]').forEach((button) => button.addEventListener('click', openModal))
  $$('[data-close-wish]').forEach((button) => button.addEventListener('click', closeModal))

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal?.classList.contains('is-open')) closeModal()
  })

  if (nameInput) {
    try {
      const remembered = localStorage.getItem('noel_wish_name')
      if (remembered && !nameInput.value) nameInput.value = remembered
    } catch {
      /* localStorage can be unavailable */
    }
  }

  function updateCount() {
    if (!contentInput || !counter) return
    counter.textContent = String([...contentInput.value].length)
  }

  contentInput?.addEventListener('input', updateCount)
  updateCount()

  form?.addEventListener('submit', (event) => {
    if (!nameInput?.value.trim() || !contentInput?.value.trim()) {
      event.preventDefault()
      window.showToast?.('还差一点点，称呼和祝福都要写哦。')
      return
    }
    try {
      localStorage.setItem('noel_wish_name', nameInput.value.trim())
    } catch {
      /* ignore */
    }
    const button = $('button[type="submit"]', form)
    if (button) {
      button.disabled = true
      button.innerHTML = '正在挂上… <span>✧</span>'
    }
  })

  $$('.tree-ornament.is-interactive').forEach((ornament) => {
    const reveal = () => {
      const index = Number(ornament.getAttribute('data-ornament'))
      const card = $(`[data-message-card][data-index="${index}"]`)
      if (!card) {
        window.showToast?.('这盏灯还在雪里，再找找看。')
        return
      }
      card.scrollIntoView({ behavior: 'smooth', block: 'center' })
      card.classList.remove('is-highlighted')
      void card.offsetWidth
      card.classList.add('is-highlighted')
      window.setTimeout(() => card.classList.remove('is-highlighted'), 2200)
    }
    ornament.addEventListener('click', reveal)
    ornament.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        reveal()
      }
    })
  })
})()
