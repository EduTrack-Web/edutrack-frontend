import { useEffect, useState } from 'react'

import { ApiError } from '@/shared/api/httpClient'
import { useToast } from '@/shared/viewmodels/useToast'
import { ChatActionIcon } from '@/modules/chat/components/ChatActionIcon'
import { ChatUserCard } from '@/modules/chat/components/ChatUserCard'
import type { ChatPreferences, ChatProfileVisibility } from '@/modules/chat/models/chat.types'
import { chatApi } from '@/modules/chat/services/chatApi'
import { playChatNotificationSound } from '@/modules/chat/services/chatNotificationSound'
import { useChatLayout } from '@/modules/chat/viewmodels/useChatLayout'
import { useChatPrivacyState } from '@/modules/chat/viewmodels/useChatPresence'
import { ChatEmptyState, ChatSectionHeader } from '@/modules/chat/views/ChatPage'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { ThemeSelect } from '@/shared/components/ThemeSelect'

const secondaryButtonClass = 'inline-flex min-h-9 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#343740] dark:bg-[#27292E] dark:text-white dark:hover:bg-[#30333A]'

const VISIBILITY_OPTIONS: Array<{ value: ChatProfileVisibility; label: string }> = [
  { value: 'everyone', label: 'Mọi người' },
  { value: 'friends', label: 'Bạn bè' },
  { value: 'private', label: 'Riêng tư' },
]

export function ChatSettingsPage() {
  const { vm } = useChatLayout()
  const { showToast } = useToast()
  const { t } = useTranslation()
  const { updatePrivacyState } = useChatPrivacyState()
  const [preferences, setPreferences] = useState<ChatPreferences>({
    showActivityStatus: true,
    showReadReceipts: true,
    soundEnabled: true,
    messageBannerEnabled: true,
    emailVisibility: 'friends',
    phoneVisibility: 'friends',
    genderVisibility: 'friends',
    dateOfBirthVisibility: 'friends',
  })
  const [isLoadingPrefs, setIsLoadingPrefs] = useState(true)
  const [savingKey, setSavingKey] = useState<keyof ChatPreferences | null>(null)

  useEffect(() => {
    let active = true
    void chatApi.getPreferences()
      .then((res) => {
        if (active) setPreferences(res.data.preferences)
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setIsLoadingPrefs(false)
      })
    return () => {
      active = false
    }
  }, [])

  const updatePreference = async <K extends keyof ChatPreferences>(key: K, nextValue: ChatPreferences[K]) => {
    if (savingKey) return
    const previousValue = preferences[key]
    setSavingKey(key)
    setPreferences((current) => ({ ...current, [key]: nextValue }))
    if (key === 'showActivityStatus' || key === 'showReadReceipts' || key === 'soundEnabled' || key === 'messageBannerEnabled') {
      updatePrivacyState({ [key]: nextValue })
    }
    try {
      const res = await chatApi.updatePreferences({ [key]: nextValue })
      setPreferences(res.data.preferences)
      updatePrivacyState({
        showActivityStatus: res.data.preferences.showActivityStatus,
        showReadReceipts: res.data.preferences.showReadReceipts,
        soundEnabled: res.data.preferences.soundEnabled,
        messageBannerEnabled: res.data.preferences.messageBannerEnabled,
      })
    } catch (error) {
      setPreferences((current) => ({ ...current, [key]: previousValue }))
      if (key === 'showActivityStatus' || key === 'showReadReceipts' || key === 'soundEnabled' || key === 'messageBannerEnabled') {
        updatePrivacyState({ [key]: previousValue })
      }
      showToast(error instanceof ApiError ? error.message : 'Không thể cập nhật cài đặt.', 'error')
    } finally {
      setSavingKey(null)
    }
  }

  return (
    <main className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-slate-50/70 dark:bg-[#141416]">
      <ChatSectionHeader description="Quản lý quyền riêng tư và người dùng đã chặn" icon="settings" title="Cài đặt trò chuyện" />

      <div className="auto-hide-scrollbar min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-2.5 sm:p-5">
        <div className="w-full min-w-0 space-y-5">
          {/* Nhóm 1: Hoạt động & Trạng thái */}
          <section className="space-y-2" id="activity">
            <h2 className="px-1 text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-white/70">
              Trạng thái trò chuyện
            </h2>
            <div className="divide-y divide-slate-200/75 rounded-xl border border-slate-200/80 bg-white px-4 dark:divide-[#2C2E33] dark:border-[#2C2E33] dark:bg-[#1C1D20]">
              <PrivacyToggleRow
                checked={preferences.showActivityStatus}
                description={t('chat.settings.activityDescription')}
                disabled={isLoadingPrefs || savingKey === 'showActivityStatus'}
                icon="activity"
                onToggle={() => void updatePreference('showActivityStatus', !preferences.showActivityStatus)}
                title={t('chat.settings.activityTitle')}
              />
              <PrivacyToggleRow
                checked={preferences.showReadReceipts}
                description={t('chat.settings.readReceiptsDescription')}
                disabled={isLoadingPrefs || savingKey === 'showReadReceipts'}
                icon="message"
                onToggle={() => void updatePreference('showReadReceipts', !preferences.showReadReceipts)}
                title={t('chat.settings.readReceiptsTitle')}
              />
            </div>
          </section>

          {/* Nhóm 2: Thông báo & Âm thanh */}
          <section className="space-y-2" id="notifications">
            <h2 className="px-1 text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-white/70">
              Thông báo & Âm thanh
            </h2>
            <div className="divide-y divide-slate-200/75 rounded-xl border border-slate-200/80 bg-white px-4 dark:divide-[#2C2E33] dark:border-[#2C2E33] dark:bg-[#1C1D20]">
              <PrivacyToggleRow
                actionExtra={
                  <button
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-palette-900 transition hover:bg-palette-50 dark:border-[#343740] dark:bg-[#27292E] dark:text-white dark:hover:bg-[#30333A]"
                    onClick={playChatNotificationSound}
                    type="button"
                  >
                    Nghe thử
                  </button>
                }
                checked={preferences.soundEnabled}
                description="Phát chuông nhẹ khi có tin nhắn mới đến từ cuộc trò chuyện bạn chưa mở."
                disabled={isLoadingPrefs || savingKey === 'soundEnabled'}
                icon="volume"
                onToggle={() => void updatePreference('soundEnabled', !preferences.soundEnabled)}
                title="Âm thanh tin nhắn đến"
              />
              <PrivacyToggleRow
                checked={preferences.messageBannerEnabled}
                description="Hiển thị thẻ thông báo nổi ở góc trên bên phải khi có tin nhắn đến lúc bạn đang ở trang khác hoặc cuộc trò chuyện khác."
                disabled={isLoadingPrefs || savingKey === 'messageBannerEnabled'}
                icon="bell"
                onToggle={() => void updatePreference('messageBannerEnabled', !preferences.messageBannerEnabled)}
                title="Thanh báo khi có tin nhắn đến"
              />
            </div>
          </section>

          {/* Nhóm 3: Hiển thị thông tin cá nhân */}
          <section className="space-y-2" id="profile-privacy">
            <h2 className="px-1 text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-white/70">
              Hiển thị thông tin cá nhân
            </h2>
            <div className="divide-y divide-slate-200/75 rounded-xl border border-slate-200/80 bg-white px-4 dark:divide-[#2C2E33] dark:border-[#2C2E33] dark:bg-[#1C1D20]">
              <VisibilitySelectRow
                description="Chọn đối tượng được xem địa chỉ email trong hộp thoại thông tin của bạn."
                disabled={isLoadingPrefs || savingKey === 'emailVisibility'}
                onChange={(val) => void updatePreference('emailVisibility', val)}
                title="Địa chỉ Email"
                value={preferences.emailVisibility}
              />
              <VisibilitySelectRow
                description="Chọn đối tượng được xem số điện thoại trong hộp thoại thông tin của bạn."
                disabled={isLoadingPrefs || savingKey === 'phoneVisibility'}
                onChange={(val) => void updatePreference('phoneVisibility', val)}
                title="Số điện thoại"
                value={preferences.phoneVisibility}
              />
              <VisibilitySelectRow
                description="Chọn đối tượng được xem giới tính của bạn."
                disabled={isLoadingPrefs || savingKey === 'genderVisibility'}
                onChange={(val) => void updatePreference('genderVisibility', val)}
                title="Giới tính"
                value={preferences.genderVisibility}
              />
              <VisibilitySelectRow
                description="Chọn đối tượng được xem ngày sinh của bạn."
                disabled={isLoadingPrefs || savingKey === 'dateOfBirthVisibility'}
                onChange={(val) => void updatePreference('dateOfBirthVisibility', val)}
                title="Ngày sinh"
                value={preferences.dateOfBirthVisibility}
              />
            </div>
          </section>

          {/* Nhóm 3: Danh sách chặn */}
          <section className="space-y-2" id="blocked">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-extrabold tracking-wide text-slate-600 uppercase dark:text-white/70">
                Danh sách chặn ({vm.blockedUsers.length})
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 dark:border-[#2C2E33] dark:bg-[#1C1D20]">
              {vm.isLoading ? (
                <div className="space-y-2">{[0, 1].map((item) => <div className="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" key={item} />)}</div>
              ) : vm.blockedUsers.length > 0 ? (
                <div className="grid gap-2 xl:grid-cols-2">
                  {vm.blockedUsers.map((user) => (
                    <ChatUserCard
                      actions={
                        <button
                          className={secondaryButtonClass}
                          disabled={Boolean(vm.busyId)}
                          onClick={() => void vm.unblock(user)}
                          type="button"
                        >
                          Bỏ chặn
                        </button>
                      }
                      key={user.id}
                      user={user}
                    />
                  ))}
                </div>
              ) : (
                <ChatEmptyState icon="block" message="Bạn chưa chặn người dùng nào." />
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  )
}

function PrivacyToggleRow({
  icon,
  title,
  description,
  checked,
  disabled,
  actionExtra,
  onToggle,
}: {
  icon: 'activity' | 'message' | 'volume' | 'bell'
  title: string
  description: string
  checked: boolean
  disabled: boolean
  actionExtra?: React.ReactNode
  onToggle: () => void
}) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3 py-3 sm:items-center sm:gap-4">
      <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
        <ChatActionIcon className="mt-0.5 size-5 shrink-0 text-slate-700 dark:text-white/85" name={icon} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-[#052659] dark:text-white">{title}</h3>
            {actionExtra}
          </div>
          <p className="mt-0.5 break-words text-xs leading-4.5 text-slate-500 dark:text-white/55">{description}</p>
        </div>
      </div>
      <button
        aria-checked={checked}
        aria-label={title}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-palette-700 disabled:opacity-50 sm:mt-0 ${
          checked ? 'bg-palette-900 dark:bg-palette-500' : 'bg-slate-300 dark:bg-white/20'
        }`}
        disabled={disabled}
        onClick={onToggle}
        role="switch"
        type="button"
      >
        <span
          className={`size-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}

function VisibilitySelectRow({
  title,
  description,
  value,
  disabled,
  onChange,
}: {
  title: string
  description: string
  value: ChatProfileVisibility
  disabled: boolean
  onChange: (value: ChatProfileVisibility) => void
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold text-[#052659] dark:text-white">{title}</h3>
        <p className="mt-0.5 text-xs leading-4.5 text-slate-500 dark:text-white/55">{description}</p>
      </div>
      <ThemeSelect
        ariaLabel={title}
        disabled={disabled}
        onChange={onChange}
        options={VISIBILITY_OPTIONS}
        size="compact"
        value={value}
      />
    </div>
  )
}
