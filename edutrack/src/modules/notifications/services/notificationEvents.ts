export const NOTIFICATIONS_REFRESH_EVENT = 'edutrack-notifications-refresh'

export type NotificationsRefreshSource = 'bell' | 'page'

export const requestNotificationsRefresh = (source?: NotificationsRefreshSource): void => {
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_REFRESH_EVENT, { detail: source }))
}
