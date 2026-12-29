export const NOTIFICATIONS_REFRESH_EVENT = 'edutrack-notifications-refresh'

export const requestNotificationsRefresh = (): void => {
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_REFRESH_EVENT))
}
