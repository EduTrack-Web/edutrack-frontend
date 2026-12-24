import { GoogleAccountAvatar } from '@/modules/calendar/views/components/GoogleAccountAvatar'
import type { GoogleCalendarIntegrationStatus } from '../../models/calendar.types'

/** Tài khoản Google đã liên kết: ảnh đại diện, tên tài khoản nổi bật và địa chỉ Gmail ở dòng dưới. */
export function GoogleAccountIdentity({ account }: { account: GoogleCalendarIntegrationStatus }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <GoogleAccountAvatar avatarUrl={account.avatarUrl} className="size-9 ring-2 ring-blue-200 dark:ring-blue-800" />
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
          {account.displayName || account.googleEmail}
        </p>
        {account.displayName && (
          <p className="truncate text-xs font-semibold text-blue-700 dark:text-blue-300">{account.googleEmail}</p>
        )}
      </div>
    </div>
  )
}
