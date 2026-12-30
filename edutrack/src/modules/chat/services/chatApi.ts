import { shrinkImage } from '@/shared/media/shrinkImage'
import { API_BASE_URL, request } from '@/shared/api/httpClient'
import type { ApiSuccess } from '@/modules/auth/models/AuthUser'
import type {
  BlockedUserItem,
  ChatArchiveResponse,
  ChatChannel,
  ChatConversationClearedEvent,
  ChatGroupDetail,
  ChatGroupUpdateInput,
  ChatGroupInvitePreview,
  ChatGroupInviteResult,
  ChatGroupRole,
  ChatGroupSummary,
  ChatMessage,
  ChatMessagePage,
  ChatMessageReactionEmoji,
  ChatMessageReactionUpdatedEvent,
  ChatMessageSearchResult,
  ChatPinnedMessageItem,
  ChatPreferences,
  ChatReportReasonCategory,
  ChatReportSubjectType,
  ChatReportTargetType,
  ChatUserProfileDetail,
  ChatUserSummary,
  CreateChatGroupInput,
  DirectChatMessage,
  DirectChatMessagePage,
  DirectConversationSummary,
  DirectMessageReactionUpdatedEvent,
  FriendRequestItem,
  FriendSearchResult,
  IncomingChatGroupInvitationItem,
} from '@/modules/chat/models/chat.types'

const appendAttachments = (formData: FormData, files: readonly File[]) => {
  const field = files.length > 1 ? 'files' : 'file'
  for (const file of files) formData.append(field, file)
}

export const chatApi = {
  searchMessages: (query: string) =>
    request<ApiSuccess<{ messages: ChatMessageSearchResult[] }>>(
      `/chat/messages?q=${encodeURIComponent(query)}`,
    ),
  getDirectConversations: () =>
    request<ApiSuccess<{ conversations: DirectConversationSummary[] }>>('/chat/direct-conversations'),
  openSelfDirectConversation: () =>
    request<ApiSuccess<{ conversation: DirectConversationSummary }>>('/chat/direct-conversations/self', {
      method: 'POST',
    }),
  getDirectConversation: (conversationId: string) =>
    request<ApiSuccess<{ conversation: DirectConversationSummary }>>(`/chat/direct-conversations/${conversationId}`),
  getDirectConversationMessages: (conversationId: string, cursor?: string, anchor?: string) =>
    request<ApiSuccess<DirectChatMessagePage>>(
      `/chat/direct-conversations/${conversationId}/messages${cursor
        ? `?cursor=${encodeURIComponent(cursor)}`
        : anchor ? `?anchor=${encodeURIComponent(anchor)}` : ''}`,
    ),
  sendDirectConversationMessage: (
    conversationId: string,
    content: string,
    clientMessageId: string,
    options?: { replyToMessageId?: string; files?: readonly File[] },
  ) => {
    if (options?.files?.length) {
      const formData = new FormData()
      formData.append('content', content)
      formData.append('clientMessageId', clientMessageId)
      if (options.replyToMessageId) formData.append('replyToMessageId', options.replyToMessageId)
      appendAttachments(formData, options.files)
      return request<ApiSuccess<{ message: DirectChatMessage; messages?: DirectChatMessage[] }>>(
        `/chat/direct-conversations/${conversationId}/messages`,
        {
          method: 'POST',
          body: formData,
        },
      )
    }
    return request<ApiSuccess<{ message: DirectChatMessage; messages?: DirectChatMessage[] }>>(
      `/chat/direct-conversations/${conversationId}/messages`,
      {
        method: 'POST',
        body: JSON.stringify({
          content,
          clientMessageId,
          ...(options?.replyToMessageId ? { replyToMessageId: options.replyToMessageId } : {}),
        }),
      },
    )
  },
  editDirectConversationMessage: (conversationId: string, messageId: string, content: string) =>
    request<ApiSuccess<{ message: DirectChatMessage }>>(
      `/chat/direct-conversations/${conversationId}/messages/${messageId}`,
      { method: 'PATCH', body: JSON.stringify({ content }) },
    ),
  recallDirectConversationMessage: (conversationId: string, messageId: string) =>
    request<ApiSuccess<{ message: DirectChatMessage }>>(
      `/chat/direct-conversations/${conversationId}/messages/${messageId}`,
      { method: 'DELETE' },
    ),
  deleteDirectConversationMessageForMe: (conversationId: string, messageId: string) =>
    request<ApiSuccess<{ messageId: string }>>(
      `/chat/direct-conversations/${conversationId}/messages/${messageId}/me`,
      { method: 'DELETE' },
    ),
  clearConversationHistory: (conversationType: 'group' | 'direct', conversationId: string) =>
    request<ApiSuccess<ChatConversationClearedEvent>>(
      `/chat/${conversationType === 'group' ? 'groups' : 'direct-conversations'}/${conversationId}/history/me`,
      { method: 'DELETE' },
    ),
  getDirectConversationPinnedMessages: (conversationId: string) =>
    request<ApiSuccess<{ pinnedMessages: ChatPinnedMessageItem[] }>>(
      `/chat/direct-conversations/${conversationId}/pinned-messages`,
    ),
  pinDirectConversationMessage: (conversationId: string, messageId: string) =>
    request<ApiSuccess<{ pinnedMessage: ChatPinnedMessageItem }>>(
      `/chat/direct-conversations/${conversationId}/messages/${messageId}/pin`,
      { method: 'POST' },
    ),
  unpinDirectConversationMessage: (conversationId: string, messageId: string) =>
    request<ApiSuccess<{ messageId: string }>>(
      `/chat/direct-conversations/${conversationId}/messages/${messageId}/pin`,
      { method: 'DELETE' },
    ),
  getDirectConversationArchive: (conversationId: string) =>
    request<ApiSuccess<ChatArchiveResponse>>(`/chat/direct-conversations/${conversationId}/archive`),
  toggleDirectConversationMessageReaction: (
    conversationId: string,
    messageId: string,
    emoji: ChatMessageReactionEmoji,
  ) =>
    request<ApiSuccess<DirectMessageReactionUpdatedEvent>>(
      `/chat/direct-conversations/${conversationId}/messages/${messageId}/reaction`,
      {
        method: 'PUT',
        body: JSON.stringify({ emoji }),
      },
    ),
  markDirectConversationAsRead: (conversationId: string) =>
    request<ApiSuccess<{ readAt: string }>>(`/chat/direct-conversations/${conversationId}/read`, {
      method: 'POST',
    }),
  getGroups: () => request<ApiSuccess<{ groups: ChatGroupSummary[] }>>('/chat/groups'),
  createGroup: (input: CreateChatGroupInput) =>
    request<ApiSuccess<{ group: ChatGroupDetail; invite: ChatGroupInviteResult }>>('/chat/groups', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  getGroup: (groupId: string) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}`),
  updateGroup: (
    groupId: string,
    input: ChatGroupUpdateInput,
  ) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  uploadGroupAvatar: async (groupId: string, file: File) => {
    const formData = new FormData()
    formData.append('avatar', await shrinkImage(file))
    return request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}/avatar`, {
      method: 'PUT',
      body: formData,
    })
  },
  addGroupMembers: (groupId: string, participantIds: string[]) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify({ participantIds }),
    }),
  updateGroupMemberRole: (groupId: string, memberId: string, role: ChatGroupRole) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}/members/${memberId}`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  removeGroupMember: (groupId: string, memberId: string) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}/members/${memberId}`, {
      method: 'DELETE',
    }),
  leaveGroup: (groupId: string) =>
    request<ApiSuccess<null>>(`/chat/groups/${groupId}/members/me`, {
      method: 'DELETE',
    }),
  markGroupAsRead: (groupId: string) =>
    request<ApiSuccess<{ readAt: string }>>(`/chat/groups/${groupId}/read`, {
      method: 'POST',
    }),
  createGroupInviteLink: (groupId: string) =>
    request<ApiSuccess<{ invite: ChatGroupInviteResult }>>(`/chat/groups/${groupId}/invite-links`, {
      method: 'POST',
    }),
  previewGroupInvite: (token: string) =>
    request<ApiSuccess<{ invite: ChatGroupInvitePreview }>>(`/chat/group-invitations/${encodeURIComponent(token)}`),
  getGroupInvitations: () =>
    request<ApiSuccess<{ invitations: IncomingChatGroupInvitationItem[] }>>('/chat/group-invitations'),
  acceptGroupInvitation: (invitationId: string) =>
    request<ApiSuccess<{ group: ChatGroupSummary }>>(
      `/chat/group-invitations/${encodeURIComponent(invitationId)}/acceptance`,
      { method: 'POST' },
    ),
  declineGroupInvitation: (invitationId: string) =>
    request<ApiSuccess<null>>(`/chat/group-invitations/${encodeURIComponent(invitationId)}`, {
      method: 'DELETE',
    }),
  joinGroupByInvite: (token: string, answers?: Array<{ question: string; answer: string }>) =>
    request<ApiSuccess<{ pendingApproval?: boolean; group: ChatGroupSummary }>>(
      `/chat/group-invitations/${encodeURIComponent(token)}/membership`,
      {
        method: 'POST',
        ...(answers && answers.length > 0 ? { body: JSON.stringify({ answers }) } : {}),
      },
    ),
  cancelGroupInvitation: (groupId: string, invitationId: string) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}/invitations/${invitationId}`, {
      method: 'DELETE',
    }),
  approveGroupJoinRequest: (groupId: string, requestId: string) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}/join-requests/${requestId}/approve`, {
      method: 'POST',
    }),
  rejectGroupJoinRequest: (groupId: string, requestId: string) =>
    request<ApiSuccess<{ group: ChatGroupDetail }>>(`/chat/groups/${groupId}/join-requests/${requestId}/reject`, {
      method: 'POST',
    }),
  getChannels: () => request<ApiSuccess<{ channels: ChatChannel[] }>>('/chat/channels'),
  getGroupMessages: (groupId: string, cursor?: string, anchor?: string) =>
    request<ApiSuccess<ChatMessagePage>>(
      `/chat/groups/${groupId}/messages${cursor
        ? `?cursor=${encodeURIComponent(cursor)}`
        : anchor ? `?anchor=${encodeURIComponent(anchor)}` : ''}`,
    ),
  sendGroupMessage: (
    groupId: string,
    content: string,
    clientMessageId: string,
    options?: {
      replyToMessageId?: string
      mentionUserIds?: string[]
      poll?: { question: string; allowsMultiple: boolean; options: string[] }
      files?: readonly File[]
    },
  ) => {
    if (options?.files?.length) {
      const formData = new FormData()
      formData.append('content', content)
      formData.append('clientMessageId', clientMessageId)
      if (options.replyToMessageId) formData.append('replyToMessageId', options.replyToMessageId)
      for (const userId of options.mentionUserIds ?? []) formData.append('mentionUserIds[]', userId)
      appendAttachments(formData, options.files)
      return request<ApiSuccess<{ message: ChatMessage; messages?: ChatMessage[] }>>(`/chat/groups/${groupId}/messages`, {
        method: 'POST',
        body: formData,
      })
    }
    return request<ApiSuccess<{ message: ChatMessage; messages?: ChatMessage[] }>>(`/chat/groups/${groupId}/messages`, {
      method: 'POST',
      body: JSON.stringify({
        content,
        clientMessageId,
        ...(options?.replyToMessageId ? { replyToMessageId: options.replyToMessageId } : {}),
        ...(options?.mentionUserIds && options.mentionUserIds.length > 0
          ? { mentionUserIds: options.mentionUserIds }
          : {}),
        ...(options?.poll ? { poll: options.poll } : {}),
      }),
    })
  },
  getAttachmentUrl: (attachmentId: string, download = false) =>
    `${API_BASE_URL}/chat/attachments/${encodeURIComponent(attachmentId)}${download ? '?download=1' : ''}`,
  voteGroupPoll: (groupId: string, messageId: string, optionIds: string[]) =>
    request<ApiSuccess<{ groupId: string; messageId: string; poll: ChatMessage['poll'] }>>(
      `/chat/groups/${groupId}/messages/${messageId}/poll/votes`,
      {
        method: 'PUT',
        body: JSON.stringify({ optionIds }),
      },
    ),
  closeGroupPoll: (groupId: string, messageId: string) =>
    request<ApiSuccess<{ groupId: string; messageId: string; poll: ChatMessage['poll'] }>>(
      `/chat/groups/${groupId}/messages/${messageId}/poll/close`,
      {
        method: 'POST',
      },
    ),
  editGroupMessage: (groupId: string, messageId: string, content: string) =>
    request<ApiSuccess<{ message: ChatMessage }>>(`/chat/groups/${groupId}/messages/${messageId}`, {
      method: 'PATCH',
      body: JSON.stringify({ content }),
    }),
  recallGroupMessage: (groupId: string, messageId: string) =>
    request<ApiSuccess<{ message: ChatMessage }>>(`/chat/groups/${groupId}/messages/${messageId}`, {
      method: 'DELETE',
    }),
  deleteGroupMessageForMe: (groupId: string, messageId: string) =>
    request<ApiSuccess<{ messageId: string }>>(`/chat/groups/${groupId}/messages/${messageId}/me`, {
      method: 'DELETE',
    }),
  getGroupPinnedMessages: (groupId: string) =>
    request<ApiSuccess<{ pinnedMessages: ChatPinnedMessageItem[] }>>(`/chat/groups/${groupId}/pinned-messages`),
  pinGroupMessage: (groupId: string, messageId: string) =>
    request<ApiSuccess<{ pinnedMessage: ChatPinnedMessageItem }>>(
      `/chat/groups/${groupId}/messages/${messageId}/pin`,
      { method: 'POST' },
    ),
  unpinGroupMessage: (groupId: string, messageId: string) =>
    request<ApiSuccess<{ messageId: string }>>(
      `/chat/groups/${groupId}/messages/${messageId}/pin`,
      { method: 'DELETE' },
    ),
  getGroupArchive: (groupId: string) =>
    request<ApiSuccess<ChatArchiveResponse>>(`/chat/groups/${groupId}/archive`),
  toggleGroupMessageReaction: (
    groupId: string,
    messageId: string,
    emoji: ChatMessageReactionEmoji,
  ) =>
    request<ApiSuccess<ChatMessageReactionUpdatedEvent>>(
      `/chat/groups/${groupId}/messages/${messageId}/reaction`,
      {
        method: 'PUT',
        body: JSON.stringify({ emoji }),
      },
    ),
  getFriends: (query = '') =>
    request<ApiSuccess<{ friends: ChatUserSummary[] }>>(`/chat/friendships${query ? `?q=${encodeURIComponent(query)}` : ''}`),
  searchUsers: (query: string) =>
    request<ApiSuccess<{ users: FriendSearchResult[] }>>(`/chat/friend-candidates?q=${encodeURIComponent(query)}`),
  getUserProfile: (userId: string) =>
    request<ApiSuccess<{ profile: ChatUserProfileDetail }>>(`/chat/users/${encodeURIComponent(userId)}/profile`),
  getUnseenRequestCount: () =>
    request<ApiSuccess<{ unseenCount: number }>>('/chat/requests/unseen-count'),
  markRequestsSeen: () =>
    request<ApiSuccess<{ unseenCount: number }>>('/chat/requests/seen', { method: 'POST' }),
  getFriendRequests: () =>
    request<ApiSuccess<{ requests: FriendRequestItem[] }>>('/chat/friend-requests'),
  sendFriendRequest: (identifier: string) =>
    request<ApiSuccess<{ request: FriendRequestItem }>>('/chat/friend-requests', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),
  acceptFriendRequest: (requestId: string) =>
    request<ApiSuccess<{ friend: ChatUserSummary }>>(`/chat/friend-requests/${requestId}/acceptance`, {
      method: 'POST',
    }),
  declineFriendRequest: (requestId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/chat/received-friend-requests/${requestId}`, {
      method: 'DELETE',
    }),
  revokeFriendRequest: (requestId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/chat/sent-friend-requests/${requestId}`, {
      method: 'DELETE',
    }),
  getBlockedUsers: () =>
    request<ApiSuccess<{ users: BlockedUserItem[] }>>('/chat/blocked-users'),
  blockUser: (userId: string) =>
    request<ApiSuccess<{ user: BlockedUserItem }>>('/chat/blocked-users', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),
  unblockUser: (userId: string) =>
    request<ApiSuccess<Record<string, never>>>(`/chat/blocked-users/${userId}`, {
      method: 'DELETE',
    }),
  reportMessage: (input: {
    targetType: ChatReportTargetType
    messageId: string
    reasonCategory: ChatReportReasonCategory
    description?: string
  }) =>
    request<ApiSuccess<{ reportId: string; reportCount: number }>>('/chat/messages/report', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  reportSubject: (input: {
    targetType: ChatReportSubjectType
    targetId: string
    reasonCategory: ChatReportReasonCategory
    description?: string
  }) =>
    request<ApiSuccess<{ reportId: string; reportCount: number }>>('/chat/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  getPreferences: () =>
    request<ApiSuccess<{ preferences: ChatPreferences; composerGuideSeen?: boolean }>>('/chat/preferences'),
  markComposerGuideSeen: () =>
    request<ApiSuccess<{ composerGuideSeen: boolean }>>('/chat/composer-guide/seen', { method: 'POST' }),
  updatePreferences: (input: Partial<ChatPreferences>) =>
    request<ApiSuccess<{ preferences: ChatPreferences }>>('/chat/preferences', {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
}
