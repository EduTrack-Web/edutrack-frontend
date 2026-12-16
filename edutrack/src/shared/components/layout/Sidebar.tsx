import { NavLink } from 'react-router-dom'

import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import type { NavigationItem } from '@/shared/models/navigation'
import { Icon } from '@/shared/components/Icon'
import { Logo } from '@/shared/components/layout/Logo'

interface SidebarProps {
  collapsed: boolean
  items: readonly NavigationItem[]
  mobileOpen: boolean
  onCloseMobile: () => void
  onToggleCollapsed: () => void
}

export function Sidebar({ collapsed, items, mobileOpen, onCloseMobile, onToggleCollapsed }: SidebarProps) {
  const { t } = useTranslation()

  return (
    <>
      {mobileOpen && <button aria-label={t('common.sidebar.closeMobileAria')} className="fixed inset-0 z-40 bg-palette-950/30 backdrop-blur-[2px] md:hidden" type="button" onClick={onCloseMobile} />}
      <aside className={`glass-sidebar fixed inset-y-3 left-3 z-50 flex w-70 max-w-[calc(100vw-1.5rem)] flex-col rounded-[28px] px-3 py-4 transition-[transform,width] duration-300 ease-out ${mobileOpen ? 'translate-x-0' : '-translate-x-[calc(100%+1.5rem)]'} md:translate-x-0 ${collapsed ? 'md:w-20' : 'md:w-70'}`}>
        <div className={`flex min-h-12 items-center ${collapsed ? 'justify-center' : 'justify-between px-1'}`}>
          <Logo compact={collapsed} to="/dashboard" onClick={onCloseMobile} />
        </div>

        <nav aria-label={t('common.sidebar.mainNavAria')} className="mt-8 flex-1">
          {!collapsed && <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-palette-950/60 dark:text-palette-100/70">{t('common.sidebar.sectionTitle')}</p>}
          <ul className="space-y-2">
            {items.map((item) => (
              <li key={item.to ?? item.label}>
                {item.available ? (
                  <NavLink className={({ isActive }) => `sidebar-link relative ${isActive ? 'sidebar-link-active' : ''} ${collapsed ? 'justify-center px-0' : ''}`} to={item.to} title={collapsed ? item.label : undefined} onClick={onCloseMobile}>
                    <span className="relative inline-flex shrink-0">
                      <Icon className="size-5 shrink-0" name={item.icon} />
                      {collapsed && (item.badge ?? 0) > 0 && (
                        <span
                          aria-label={t('common.sidebar.unreadAria', { count: item.badge ?? 0 })}
                          className="absolute -top-2 -right-2.5 grid min-w-4.5 place-items-center rounded-full bg-red-600 px-1 text-[10px] leading-4 font-extrabold text-white shadow-xs"
                        >
                          {(item.badge ?? 0) > 99 ? '99+' : item.badge}
                        </span>
                      )}
                    </span>
                    {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
                    {!collapsed && (item.badge ?? 0) > 0 && (
                      <span
                        aria-label={t('common.sidebar.unreadAria', { count: item.badge ?? 0 })}
                        className="ml-auto grid min-w-5 place-items-center rounded-full bg-red-600 px-1.5 text-[11px] leading-5 font-extrabold text-white shadow-xs"
                      >
                        {(item.badge ?? 0) > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </NavLink>
                ) : (
                  <div className={`sidebar-link cursor-default opacity-65 ${collapsed ? 'justify-center px-0' : ''}`} title={collapsed ? t('common.sidebar.comingSoonTitle', { label: item.label }) : undefined}>
                    <Icon className="size-5 shrink-0" name={item.icon} />
                    {!collapsed && <><span>{item.label}</span><span className="ml-auto rounded-full bg-palette-950/10 px-2 py-0.5 text-[9px] font-bold uppercase dark:bg-white/10">{t('common.sidebar.comingSoonBadge')}</span></>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <button className={`sidebar-link ${collapsed ? 'justify-center px-0' : ''}`} type="button" aria-label={collapsed ? t('common.sidebar.expandAria') : t('common.sidebar.collapseAria')} onClick={onToggleCollapsed}>
          <Icon name={collapsed ? 'expand' : 'collapse'} />
          {!collapsed && <span>{t('common.sidebar.collapse')}</span>}
        </button>
      </aside>
    </>
  )
}
