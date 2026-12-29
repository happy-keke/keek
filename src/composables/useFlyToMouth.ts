/** Throws a copy of the pressed key's label into the monster's mouth. */
export function useFlyToMouth() {
  function fly(source: HTMLElement, label: string): void {
    const mouth = document.getElementById('mouth')
    if (!mouth || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const from = source.getBoundingClientRect()
    const to = mouth.getBoundingClientRect()
    const startX = from.left + from.width / 2
    const startY = from.top + from.height / 2
    const dx = to.left + to.width / 2 - startX
    const dy = to.top + to.height / 2 - startY

    const node = document.createElement('span')
    node.textContent = label
    node.setAttribute('aria-hidden', 'true')
    node.className = 'pointer-events-none fixed z-40 text-6xl leading-none font-extrabold text-white'
    node.style.left = `${startX}px`
    node.style.top = `${startY}px`
    document.body.append(node)

    const flight = node.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)' },
        {
          transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 90}px)) scale(1.5) rotate(-20deg)`,
        },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.2) rotate(-60deg)` },
      ],
      { duration: 340, easing: 'ease-in-out' },
    )
    flight.onfinish = () => node.remove()
    flight.oncancel = () => node.remove()
  }

  return { fly }
}
