type Point = { x: number; y: number }

export function attachZoom(viewport: HTMLElement, sheet: HTMLElement, onScale: (scale: number) => void) {
  const lifetime = new AbortController()
  const { signal } = lifetime
  const pointers = new Map<number, Point>()
  let moved = false
  let scale = 1
  let x = 0
  let y = 0
  let width = viewport.clientWidth
  let height = viewport.clientHeight

  function place(left: number, top: number) {
    x = Math.max(width * (1 - scale), Math.min(0, left))
    y = Math.max(height * (1 - scale), Math.min(0, top))
    sheet.style.transform = `translate(${x}px, ${y}px) scale(${scale})`
  }

  // Keep the same point on the map under the mouse or the moving pinch midpoint.
  function zoomAt(factor: number, anchor: Point, destination = anchor) {
    const previous = scale
    scale = Math.max(1, Math.min(4, scale * factor))
    place(destination.x - (anchor.x - x) * scale / previous, destination.y - (anchor.y - y) * scale / previous)
    if (previous !== scale) onScale(scale)
  }

  function zoom(factor: number) {
    zoomAt(factor, { x: width / 2, y: height / 2 })
  }

  function point(event: MouseEvent) {
    const rect = viewport.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function gesture() {
    const [a, b] = pointers.values()
    if (!b) return { center: a, distance: 1 }
    const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    return { center, distance: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)) }
  }

  viewport.addEventListener('dragstart', event => event.preventDefault(), { signal })
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !(event.target instanceof Element)) return
    // Capturing on the original target preserves native button activation on taps.
    event.target.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, point(event))
    moved = pointers.size > 1
  }, { signal })

  viewport.addEventListener('pointermove', event => {
    const start = pointers.get(event.pointerId)
    if (!start) return
    const next = point(event)
    if (!moved && Math.hypot(next.x - start.x, next.y - start.y) < 5) return
    moved = true
    const before = gesture()
    pointers.set(event.pointerId, next)
    const after = gesture()
    zoomAt(after.distance / before.distance, before.center, after.center)
  }, { signal })

  function finish(event: PointerEvent) {
    pointers.delete(event.pointerId)
  }
  viewport.addEventListener('pointerup', finish, { signal })
  viewport.addEventListener('pointercancel', finish, { signal })
  viewport.addEventListener('lostpointercapture', finish, { signal })
  viewport.addEventListener('click', event => {
    if (!moved || event.detail === 0) return
    event.preventDefault()
    event.stopPropagation()
  }, { capture: true, signal })

  viewport.addEventListener('wheel', event => {
    event.preventDefault()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1
    zoomAt(Math.exp(-event.deltaY * unit * .002), point(event))
  }, { passive: false, signal })
  viewport.addEventListener('dblclick', event => {
    if (moved || (event.target instanceof Element && event.target.closest('button'))) return
    zoomAt(scale > 1 ? 1 / scale : 2, point(event))
  }, { signal })

  function reveal(node: HTMLElement) {
    // Some browsers scroll overflow-hidden containers on keyboard focus.
    viewport.scrollLeft = viewport.scrollTop = 0
    const bounds = viewport.getBoundingClientRect()
    const box = node.getBoundingClientRect()
    if (box.left >= bounds.left && box.right <= bounds.right && box.top >= bounds.top && box.bottom <= bounds.bottom) return
    place(x + bounds.left + (width - box.width) / 2 - box.left, y + bounds.top + (height - box.height) / 2 - box.top)
  }

  const observer = new ResizeObserver(() => {
    const nextWidth = viewport.clientWidth
    const nextHeight = viewport.clientHeight
    if (!nextWidth || !nextHeight) return
    const left = width ? x * nextWidth / width : 0
    const top = height ? y * nextHeight / height : 0
    width = nextWidth
    height = nextHeight
    place(left, top)
  })
  observer.observe(viewport)
  onScale(scale)

  return {
    zoom, reveal,
    reset: () => zoom(1 / scale),
    destroy() {
      lifetime.abort()
      observer.disconnect()
      pointers.clear()
      sheet.style.removeProperty('transform')
    },
  }
}
