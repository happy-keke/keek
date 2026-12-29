import { onBeforeUnmount, readonly, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'

interface FitOptions {
  /** CSS custom property that controls the item size. */
  property: string
  max: number
  min: number
}

/** Picks the largest item size (px) at which the container does not overflow, and returns it. */
export function useFitSize(
  target: MaybeRefOrGetter<HTMLElement | null>,
  content: MaybeRefOrGetter<unknown>,
  { property, max, min }: FitOptions,
): Readonly<Ref<number>> {
  const fitted = ref(max)

  function fit(): void {
    const element = toValue(target)
    if (!element) return
    for (let size = max; size >= min; size -= 3) {
      element.style.setProperty(property, `${size}px`)
      fitted.value = size
      if (element.scrollHeight <= element.clientHeight && element.scrollWidth <= element.clientWidth) return
    }
  }

  const observer = new ResizeObserver(fit)

  watch(
    () => toValue(target),
    (element, previous) => {
      if (previous) observer.unobserve(previous)
      if (element) observer.observe(element)
    },
    { flush: 'post', immediate: true },
  )
  watch(() => toValue(content), fit, { flush: 'post' })
  onBeforeUnmount(() => observer.disconnect())

  return readonly(fitted)
}
