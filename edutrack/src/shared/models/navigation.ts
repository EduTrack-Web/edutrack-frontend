export type NavigationIcon = 'dashboard' | 'calendar' | 'notes' | 'chat' | 'account' | 'admin'

export interface NavigationItem {
  label: string
  icon: NavigationIcon
  to: string
  available: boolean
  badge?: number
  badgeLabel?: string
}
