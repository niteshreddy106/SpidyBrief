import { useEffect, useRef } from 'react'

/**
 * Subtle, interactive SpidyBrief neural-web background canvas.
 * Gently drifts ambient node particles and draws delicate cyan/indigo web
 * filaments toward the user's cursor without distracting from the UI.
 */
export function InteractiveWebBg() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let w = (canvas.width = window.innerWidth)
    let h = (canvas.height = window.innerHeight)

    const mouse = { x: w * 0.5, y: h * 0.45, active: false }
    const count = Math.min(64, Math.max(28, Math.floor((w * h) / 26000)))
    const colors = ['rgba(56,189,248,', 'rgba(129,140,248,', 'rgba(52,211,153,', 'rgba(192,132,252,']

    const nodes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      r: 0.9 + Math.random() * 1.4,
      color: colors[i % colors.length],
      alpha: 0.22 + Math.random() * 0.38,
    }))

    const onResize = () => {
      w = canvas.width = window.innerWidth
      h = canvas.height = window.innerHeight
    }
    const onMove = (e) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      mouse.active = true
    }
    const onLeave = () => {
      mouse.active = false
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mouseleave', onLeave)

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      // Subtle cursor halo glow
      if (mouse.active) {
        const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 260)
        grad.addColorStop(0, 'rgba(56, 189, 248, 0.065)')
        grad.addColorStop(0.5, 'rgba(129, 140, 248, 0.025)')
        grad.addColorStop(1, 'transparent')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        if (!prefersReduced) {
          n.x += n.vx
          n.y += n.vy
          if (n.x < 0 || n.x > w) n.vx *= -1
          if (n.y < 0 || n.y > h) n.vy *= -1
        }

        // Faint web links between nearby background nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j]
          const dx = n.x - m.x
          const dy = n.y - m.y
          const dist = Math.hypot(dx, dy)
          if (dist < 130) {
            const opacity = (1 - dist / 130) * 0.09
            ctx.strokeStyle = `rgba(148, 163, 184, ${opacity.toFixed(3)})`
            ctx.lineWidth = 0.7
            ctx.beginPath()
            ctx.moveTo(n.x, n.y)
            ctx.lineTo(m.x, m.y)
            ctx.stroke()
          }
        }

        // Interactive cursor filament pull
        if (mouse.active) {
          const dx = mouse.x - n.x
          const dy = mouse.y - n.y
          const dist = Math.hypot(dx, dy)
          if (dist < 190) {
            const opacity = (1 - dist / 190) * 0.24
            ctx.strokeStyle = `rgba(56, 189, 248, ${opacity.toFixed(3)})`
            ctx.lineWidth = 0.85
            ctx.beginPath()
            ctx.moveTo(n.x, n.y)
            ctx.lineTo(mouse.x, mouse.y)
            ctx.stroke()
          }
        }

        // Node particle
        ctx.fillStyle = `${n.color}${n.alpha.toFixed(2)})`
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
        ctx.fill()
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw)
      }
    }

    draw()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-90"
    />
  )
}
