(() => {
  const $ = (selector, root = document) => root.querySelector(selector)
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]

  let toastTimer = null
  window.showToast = (message) => {
    if (!message) return
    const toast = $('#toast')
    if (!toast) return
    toast.textContent = message
    toast.classList.add('is-visible')
    clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 3600)
  }

  async function copyText(text) {
    if (!text) return false
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()
      const ok = document.execCommand('copy')
      area.remove()
      return ok
    }
  }

  document.addEventListener('click', async (event) => {
    const copyButton = event.target.closest('[data-copy]')
    if (copyButton) {
      event.preventDefault()
      const ok = await copyText(copyButton.getAttribute('data-copy'))
      window.showToast(ok ? '链接已经复制好了。' : '复制失败，请手动选择链接。')
      return
    }

    const shareButton = event.target.closest('[data-share-native]')
    if (shareButton) {
      event.preventDefault()
      const context = shareButton.closest('[data-share-url]')
      const url = context?.getAttribute('data-share-url') || window.location.href
      const title = context?.getAttribute('data-share-title') || document.title
      const image = context?.getAttribute('data-share-image')
      try {
        if (navigator.share) {
          const shareData = {
            title,
            text: `来给「${title}」挂一份圣诞祝福吧。`,
            url,
          }
          if (image && navigator.canShare) {
            try {
              const response = await fetch(image)
              const blob = await response.blob()
              const file = new File([blob], 'noel-tree.png', { type: blob.type || 'image/png' })
              if (navigator.canShare({ files: [file] })) shareData.files = [file]
            } catch {
              /* text-only share still works */
            }
          }
          await navigator.share(shareData)
        } else {
          const ok = await copyText(url)
          window.showToast(ok ? '链接已经复制，去分享给朋友吧。' : '请手动复制地址栏链接。')
        }
      } catch (error) {
        if (error?.name !== 'AbortError') {
          const ok = await copyText(url)
          window.showToast(ok ? '链接已经复制好了。' : '分享没有完成。')
        }
      }
    }
  })

  const toast = $('#toast')
  if (toast?.dataset.toast) window.showToast(toast.dataset.toast)

  function startSnow() {
    const canvas = $('#snow-canvas')
    if (!canvas) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let width = 0
    let height = 0
    let dpr = 1
    let flakes = []
    let frame = null

    const makeFlake = (randomY = false) => ({
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -20 - Math.random() * 80,
      r: 0.7 + Math.random() * 2.2,
      speed: 0.18 + Math.random() * 0.55,
      drift: (Math.random() - 0.5) * 0.35,
      alpha: 0.18 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    })

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const target = Math.max(28, Math.min(82, Math.round((width * height) / 22000)))
      flakes = Array.from({ length: target }, () => makeFlake(true))
      if (reduceMotion) draw(0)
    }

    const draw = (time) => {
      ctx.clearRect(0, 0, width, height)
      for (const flake of flakes) {
        if (!reduceMotion) {
          flake.y += flake.speed
          flake.x += flake.drift + Math.sin(time / 2400 + flake.phase) * 0.12
          if (flake.y > height + 12) Object.assign(flake, makeFlake(false))
          if (flake.x < -12) flake.x = width + 12
          if (flake.x > width + 12) flake.x = -12
        }
        ctx.beginPath()
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(248, 241, 226, ${flake.alpha})`
        ctx.fill()
      }
    }

    const loop = (time) => {
      draw(time)
      frame = window.requestAnimationFrame(loop)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })
    if (!reduceMotion) frame = window.requestAnimationFrame(loop)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && frame) {
        window.cancelAnimationFrame(frame)
        frame = null
      } else if (!document.hidden && !frame && !reduceMotion) {
        frame = window.requestAnimationFrame(loop)
      }
    })
  }

  startSnow()
})()
