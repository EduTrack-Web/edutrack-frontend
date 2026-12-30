const ERROR_SELECTOR = '[aria-invalid="true"], [data-form-error]'
const FOCUSABLE_SELECTOR = 'input, textarea, select, button, [tabindex]'
const WATCH_TIMEOUT_MS = 30_000

let stopCurrentWatch: (() => void) | null = null

const findFirstError = (container: HTMLElement): HTMLElement | null =>
  [...container.querySelectorAll<HTMLElement>(ERROR_SELECTOR)].find((element) => element.getClientRects().length > 0) ?? null

const revealError = (element: HTMLElement): void => {
  if (!element.matches(FOCUSABLE_SELECTOR)) element.tabIndex = -1
  if (document.activeElement !== element) element.focus({ preventScroll: true })
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  element.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' })
}

export const focusFirstFormError = (container: HTMLElement): void => {
  stopCurrentWatch?.()

  const stop = () => {
    observer.disconnect()
    window.clearTimeout(firstCheck)
    window.clearTimeout(timeout)
    for (const type of ['pointerdown', 'keydown', 'wheel']) window.removeEventListener(type, stop, true)
    if (stopCurrentWatch === stop) stopCurrentWatch = null
  }
  const check = () => {
    if (!container.isConnected) return stop()
    const target = findFirstError(container)
    if (!target) return
    stop()
    revealError(target)
  }

  const observer = new MutationObserver(check)
  const timeout = window.setTimeout(stop, WATCH_TIMEOUT_MS)
  const firstCheck = window.setTimeout(() => {
    observer.observe(container, { attributeFilter: ['aria-invalid', 'data-form-error'], childList: true, subtree: true })
    check()
  }, 50)
  for (const type of ['pointerdown', 'keydown', 'wheel']) window.addEventListener(type, stop, true)
  stopCurrentWatch = stop
}

export const installFormErrorFocus = (): void => {
  document.addEventListener('submit', (event) => {
    if (event.target instanceof HTMLFormElement) focusFirstFormError(event.target)
  }, true)
}
