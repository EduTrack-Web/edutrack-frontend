import { Outlet } from 'react-router-dom'

import { ChatPresenceProvider } from '@/modules/chat/viewmodels/ChatPresenceProvider'
import { ChatUnreadProvider } from '@/modules/chat/viewmodels/ChatUnreadProvider'
import { AppShell } from '@/shared/components/layout/AppShell'
import { OverlayScrollbarIndicator } from '@/shared/components/OverlayScrollbarIndicator'

export function App() {
  return (
    <ChatPresenceProvider>
      <ChatUnreadProvider>
        <AppShell>
          <Outlet />
        </AppShell>
        <OverlayScrollbarIndicator />
      </ChatUnreadProvider>
    </ChatPresenceProvider>
  )
}
