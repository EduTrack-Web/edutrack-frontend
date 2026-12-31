import { Outlet, useMatch, useNavigate } from 'react-router-dom'

import { BlockUserDialog } from '@/modules/chat/components/BlockUserDialog'
import { ChatGroupSidebar } from '@/modules/chat/components/ChatGroupSidebar'
import { ClearHistoryDialog } from '@/modules/chat/components/ClearHistoryDialog'
import { CreateChatGroupDialog } from '@/modules/chat/components/CreateChatGroupDialog'
import { chatApi } from '@/modules/chat/services/chatApi'
import { useChatViewModel } from '@/modules/chat/viewmodels/useChatViewModel'
import { useTranslation } from '@/modules/i18n/viewmodels/useTranslation'
import { useToast } from '@/shared/viewmodels/useToast'

export function ChatLayout() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const directConversationMatch = useMatch('/chat/conversations/:conversationId')
  const groupMatch = useMatch('/chat/groups/:groupId')
  const vm = useChatViewModel({
    groupId: groupMatch?.params.groupId,
    directConversationId: directConversationMatch?.params.conversationId,
  })
  const contactsMatch = useMatch('/chat/contacts')
  const requestsMatch = useMatch('/chat/requests')
  const settingsMatch = useMatch('/chat/settings')
  const isContentOpen = Boolean(directConversationMatch || groupMatch || contactsMatch || requestsMatch || settingsMatch)

  const handleOpenSelfChat = async () => {
    try {
      const response = await chatApi.openSelfDirectConversation()
      vm.recordDirectConversation(response.data.conversation)
      navigate(`/chat/conversations/${response.data.conversation.id}`)
    } catch {
      showToast(t('chat.vm.selfChatError'), 'error')
    }
  }

  const handleConfirmBlock = async () => {
    const targetId = vm.blockTarget?.id
    const openConversation = vm.directConversations.find((item) => item.id === directConversationMatch?.params.conversationId)
    if (await vm.confirmBlock() && openConversation?.participant.id === targetId) navigate('/chat', { replace: true })
  }

  const handleConfirmClear = async () => {
    const cleared = await vm.confirmClear()
    if (cleared?.conversationType === 'direct' && cleared.conversationId === directConversationMatch?.params.conversationId) {
      navigate('/chat', { replace: true })
    }
  }

  return (
    <>
      <div className="content-card flex h-full min-h-0 w-full max-w-none flex-col overflow-hidden lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] 2xl:grid-cols-[22rem_minmax(0,1fr)] dark:border-white/10 dark:bg-[#070e1b]">
        <div className={isContentOpen ? 'hidden min-h-0 lg:block' : 'flex min-h-0 flex-1 flex-col lg:block'}>
          <ChatGroupSidebar
            blockActions={vm.blockActions}
            currentDirectConversationId={directConversationMatch?.params.conversationId}
            currentGroupId={groupMatch?.params.groupId}
            currentUserId={vm.currentUserId}
            directConversations={vm.directConversations}
            groupInvitationCount={vm.groupInvitationCount}
            groups={vm.groups}
            isLoading={vm.isLoading}
            incomingRequestCount={vm.incomingRequestCount}
            onClearHistory={vm.requestClear}
            onCreateGroup={vm.openCreateGroup}
            onFriendRequestSent={vm.silentReload}
            onOpenSelfChat={handleOpenSelfChat}
          />
        </div>

        <div className={isContentOpen ? 'h-full min-h-0 min-w-0 flex-1' : 'hidden min-h-0 min-w-0 lg:block lg:h-full'}>
          <Outlet context={{ vm }} key={vm.clearedCount} />
        </div>
      </div>

      {vm.blockTarget && (
        <BlockUserDialog
          isSaving={vm.busyId === vm.blockTarget.id}
          onCancel={vm.cancelBlock}
          onConfirm={() => void handleConfirmBlock()}
          user={vm.blockTarget}
        />
      )}
      {vm.clearTarget && (
        <ClearHistoryDialog
          isSaving={vm.busyId === vm.clearTarget.conversationId}
          onCancel={vm.cancelClear}
          onConfirm={() => void handleConfirmClear()}
          target={vm.clearTarget}
        />
      )}
      {vm.isCreateGroupOpen && (
        <CreateChatGroupDialog
          friends={vm.friends}
          onClose={vm.closeCreateGroup}
          onCreated={vm.handleGroupCreated}
        />
      )}
    </>
  )
}
