export const CHAT_MESSAGE_REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const
export type ChatMessageReactionEmoji = (typeof CHAT_MESSAGE_REACTION_EMOJIS)[number]

export interface ChatChannel {
  id: string
  name: string
  description?: string
  isPrivate?: boolean
}

export interface ChatMessageAttachment {
  id: string
  originalName: string
  mimeType: string
  sizeBytes: number
  kind: 'image' | 'file'
}

export interface ChatMessageReplyPreview {
  id: string
  sender?: ChatUserSummary
  contentPreview?: string
  attachment?: ChatAttachmentPreview
  isUnavailable: boolean
}

export interface ChatMessageReactionItem {
  emoji: ChatMessageReactionEmoji
  count: number
  userIds: string[]
}

export interface ChatMessageReactionUpdatedEvent {
  groupId: string
  messageId: string
  reactions: ChatMessageReactionItem[]
}

export interface DirectMessageReactionUpdatedEvent {
  conversationId: string
  messageId: string
  reactions: ChatMessageReactionItem[]
}

export interface ChatConversationUpdatedEvent {
  conversationType: 'group' | 'direct'
  conversationId: string
  conversationName?: string
  lastMessage: ChatConversationLastMessage
  updatedAt: string
  mentionedUserIds?: string[]
}

export interface ChatConversationReadEvent {
  conversationType: 'group' | 'direct'
  conversationId: string
  userId: string
  readAt: string
}

export interface ChatConversationClearedEvent {
  conversationType: 'group' | 'direct'
  conversationId: string
  clearedAt: string
}

export interface ChatTypingEvent {
  conversationType: 'group' | 'direct'
  conversationId: string
  userId: string
  fullName: string
  isTyping: boolean
}

export type ChatProfileVisibility = 'everyone' | 'friends' | 'private'

export interface ChatPreferences {
  showActivityStatus: boolean
  showReadReceipts: boolean
  soundEnabled: boolean
  messageBannerEnabled: boolean
  emailVisibility: ChatProfileVisibility
  phoneVisibility: ChatProfileVisibility
  genderVisibility: ChatProfileVisibility
  dateOfBirthVisibility: ChatProfileVisibility
}

export interface ChatMessagePollOption {
  id: string
  text: string
  voterIds: string[]
}

export interface ChatMessagePoll {
  question: string
  allowsMultiple: boolean
  isClosed: boolean
  options: ChatMessagePollOption[]
}

export interface CreateChatMessagePollInput {
  question: string
  allowsMultiple: boolean
  options: string[]
}

export interface ChatMessagePollUpdatedEvent {
  groupId: string
  messageId: string
  poll: ChatMessagePoll
}

export interface ChatMessage {
  id: string
  groupId: string
  clientMessageId: string
  content: string
  attachment?: ChatMessageAttachment
  poll?: ChatMessagePoll
  isDeletedByAdmin?: boolean
  isRecalled?: boolean
  recalledAt?: string
  isEdited?: boolean
  editedAt?: string
  isPinned?: boolean
  pinnedAt?: string
  pinnedBy?: ChatUserSummary
  replyTo?: ChatMessageReplyPreview
  mentions?: ChatUserSummary[]
  reactions?: ChatMessageReactionItem[]
  sender: ChatUserSummary
  createdAt: string
}

export interface ChatMessagePage {
  messages: ChatMessage[]
  nextCursor: string | null
}

export interface ChatUserSummary {
  id: string
  fullName: string
  username: string
  avatarUrl?: string
}

export type FriendshipSearchRelation = 'self' | 'none' | 'friend' | 'incoming' | 'outgoing'

export interface FriendSearchResult extends ChatUserSummary {
  relation: FriendshipSearchRelation
  exactMatch: boolean
}

export interface ChatUserProfileDetail extends ChatUserSummary {
  userType?: 'student' | 'pupil' | 'worker' | 'teacher' | 'other'
  organization?: string
  fieldOfStudy?: string
  email?: string
  phone?: string
  gender?: 'male' | 'female' | 'other'
  dateOfBirth?: string
  relation: FriendshipSearchRelation
  conversationId?: string
}

export interface FriendRequestItem {
  id: string
  direction: 'incoming' | 'outgoing'
  user: ChatUserSummary
  createdAt: string
}

export interface BlockedUserItem extends ChatUserSummary {
  blockedAt: string
}

export type ChatAttachmentPreview = Pick<ChatMessageAttachment, 'kind' | 'originalName'>

export interface ChatConversationLastMessage {
  id: string
  content: string
  invitedGroupName?: string
  attachment?: ChatAttachmentPreview
  sender: ChatUserSummary
  isOwn: boolean
  createdAt: string
}

export interface DirectConversationSummary {
  id: string
  participant: ChatUserSummary & {
    isDeleted?: boolean
    isOnline: boolean
    lastActiveAt?: string
  }
  isStranger?: boolean
  isHidden?: boolean
  friendRequest?: { id: string; direction: 'incoming' | 'outgoing' }
  unreadCount: number
  participantLastReadAt?: string
  lastMessage?: ChatConversationLastMessage
  createdAt: string
  updatedAt: string
}

export interface ChatPresence {
  userId: string
  isOnline: boolean
  lastActiveAt?: string
}

export interface ChatGroupInvitationCard {
  id: string
  groupId: string
  groupName: string
  groupAvatarUrl?: string
  status: 'pending' | 'accepted' | 'unavailable'
}

export interface ChatRequestsChangedEvent {
  kind: 'friend' | 'group'
  action: 'sent' | 'accepted' | 'declined' | 'revoked'
}

export interface DirectChatMessage {
  id: string
  conversationId: string
  clientMessageId: string
  content: string
  attachment?: ChatMessageAttachment
  isDeletedByAdmin?: boolean
  isRecalled?: boolean
  recalledAt?: string
  isEdited?: boolean
  editedAt?: string
  isPinned?: boolean
  pinnedAt?: string
  pinnedBy?: ChatUserSummary
  replyTo?: ChatMessageReplyPreview
  reactions?: ChatMessageReactionItem[]
  groupInvitation?: ChatGroupInvitationCard
  sender: ChatUserSummary
  createdAt: string
}

export type ChatReportTargetType = 'group_message' | 'direct_message'
export type ChatReportSubjectType = 'user' | 'group'
export type ChatReportReasonCategory = 'spam' | 'harassment' | 'inappropriate' | 'other'

export interface DirectChatMessagePage {
  messages: DirectChatMessage[]
  nextCursor: string | null
}

export type ChatSearchConversationType = 'direct' | 'group'

export interface ChatMessageSearchResult {
  messageId: string
  conversationId: string
  conversationType: ChatSearchConversationType
  conversationName: string
  content: string
  sender: ChatUserSummary
  createdAt: string
}

export type ChatFriendsTab = 'friends' | 'requests' | 'sent' | 'blocked'

export type ChatGroupRole = 'owner' | 'manager' | 'member'
export type ChatGroupHistoryVisibility = 'from_join' | 'all'

export interface ChatGroupMemberPermissions {
  editName: boolean
  editAvatar: boolean
  shareLink: boolean
}

export interface ChatGroupUpdatedEvent {
  groupId: string
  name?: string
  description?: string
  avatarUrl?: string
  memberCount?: number
}

export interface ChatGroupSummary {
  id: string
  name: string
  description: string
  avatarUrl?: string
  role: ChatGroupRole
  memberCount: number
  pendingInvitationCount: number
  unreadCount: number
  unreadMentionCount: number
  historyVisibility: ChatGroupHistoryVisibility
  inviteLinksEnabled: boolean
  lastMessage?: ChatConversationLastMessage
  createdAt: string
  updatedAt: string
}

export interface ChatGroupMemberItem {
  role: ChatGroupRole
  joinedAt: string
  user: ChatUserSummary
}

export interface ChatGroupInvitationItem {
  id: string
  createdAt: string
  user: ChatUserSummary
}

export interface ChatGroupJoinAnswer {
  question: string
  answer: string
}

export interface ChatGroupJoinRequestItem {
  id: string
  createdAt: string
  user: ChatUserSummary
  answers: ChatGroupJoinAnswer[]
}

export interface IncomingChatGroupInvitationItem {
  id: string
  createdAt: string
  group: Pick<ChatGroupSummary, 'id' | 'name' | 'description' | 'avatarUrl' | 'memberCount' | 'historyVisibility'>
  invitedBy: ChatUserSummary
}

export interface ChatGroupDetail extends ChatGroupSummary {
  requireJoinApproval: boolean
  joinQuestions: string[]
  members: ChatGroupMemberItem[]
  invitations: ChatGroupInvitationItem[]
  joinRequests: ChatGroupJoinRequestItem[]
  canManageInvites: boolean
  canManagePins: boolean
  canManageMembers: boolean
  canManageSettings: boolean
  canEditName: boolean
  canEditAvatar: boolean
  canShareLink: boolean
  canManagePermissions: boolean
  memberPermissions: ChatGroupMemberPermissions
}

export interface ChatGroupUpdateInput {
  name?: string
  description?: string
  inviteLinksEnabled?: boolean
  historyVisibility?: ChatGroupHistoryVisibility
  requireJoinApproval?: boolean
  joinQuestions?: string[]
  memberPermissions?: Partial<ChatGroupMemberPermissions>
}

export interface ChatPinnedMessageItem {
  id: string
  content: string
  attachment?: ChatAttachmentPreview
  sender: ChatUserSummary
  createdAt: string
  pinnedAt: string
  pinnedBy?: ChatUserSummary
}

export interface ChatArchiveLinkItem {
  messageId: string
  url: string
  isSharedEvent: boolean
  sender: ChatUserSummary
  createdAt: string
}

export interface ChatArchiveAttachmentItem {
  messageId: string
  attachment: ChatMessageAttachment
  sender: ChatUserSummary
  createdAt: string
}

export interface ChatArchiveResponse {
  links: ChatArchiveLinkItem[]
  images: ChatArchiveAttachmentItem[]
  files: ChatArchiveAttachmentItem[]
}

export interface ChatMessageUpdatedEvent {
  conversationType: 'group' | 'direct'
  conversationId: string
  message: ChatMessage | DirectChatMessage
}

export interface ChatMessagePinUpdatedEvent {
  conversationType: 'group' | 'direct'
  conversationId: string
  messageId: string
  isPinned: boolean
  actor?: ChatUserSummary
  pinnedMessage?: ChatPinnedMessageItem
}

export interface ChatGroupMembershipRemovedEvent {
  groupId: string
  userId: string
}

export interface ChatGroupMembershipAddedEvent {
  group: ChatGroupSummary
  userId: string
}

export interface ChatGroupInvitationReceivedEvent {
  invitation: IncomingChatGroupInvitationItem
  inviteeId: string
}

export interface ChatGroupInviteResult {
  url: string
  expiresAt: string
}

export interface ChatGroupInvitePreview {
  group: Pick<ChatGroupSummary, 'id' | 'name' | 'description' | 'avatarUrl' | 'memberCount' | 'historyVisibility'>
  alreadyMember: boolean
  invitedDirectly: boolean
  requireJoinApproval: boolean
  joinQuestions: string[]
  hasPendingJoinRequest: boolean
}

export interface CreateChatGroupInput {
  name: string
  description: string
  participantIds: string[]
  historyVisibility: ChatGroupHistoryVisibility
}

