// Cờ "mời liên kết Google Lịch" giữ trong sessionStorage để sống qua bước onboarding.
export const GOOGLE_CALENDAR_OFFER_KEY = 'edutrack.offerGoogleCalendar'

export function requestGoogleCalendarOffer(): void {
  sessionStorage.setItem(GOOGLE_CALENDAR_OFFER_KEY, '1')
  window.dispatchEvent(new Event(GOOGLE_CALENDAR_OFFER_KEY))
}

export const hasGoogleCalendarOffer = (): boolean => sessionStorage.getItem(GOOGLE_CALENDAR_OFFER_KEY) === '1'

export const clearGoogleCalendarOffer = (): void => sessionStorage.removeItem(GOOGLE_CALENDAR_OFFER_KEY)

/** Gọi lúc ứng dụng khởi động: máy chủ chuyển tài khoản Google mới về `/onboarding?offerGoogleCalendar=1`. */
export function captureGoogleCalendarOfferFromUrl(search: string = window.location.search): void {
  if (new URLSearchParams(search).get('offerGoogleCalendar') === '1') sessionStorage.setItem(GOOGLE_CALENDAR_OFFER_KEY, '1')
}
