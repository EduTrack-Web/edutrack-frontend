export const GOOGLE_CALENDAR_OFFER_KEY = 'edutrack.offerGoogleCalendar'

export function requestGoogleCalendarOffer(): void {
  sessionStorage.setItem(GOOGLE_CALENDAR_OFFER_KEY, '1')
  window.dispatchEvent(new Event(GOOGLE_CALENDAR_OFFER_KEY))
}

export const hasGoogleCalendarOffer = (): boolean => sessionStorage.getItem(GOOGLE_CALENDAR_OFFER_KEY) === '1'

export const clearGoogleCalendarOffer = (): void => sessionStorage.removeItem(GOOGLE_CALENDAR_OFFER_KEY)

export function captureGoogleCalendarOfferFromUrl(search: string = window.location.search): void {
  if (new URLSearchParams(search).get('offerGoogleCalendar') === '1') sessionStorage.setItem(GOOGLE_CALENDAR_OFFER_KEY, '1')
}
