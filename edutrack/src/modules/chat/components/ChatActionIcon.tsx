import {
  Activity,
  Ban,
  BarChart3,
  BellRing,
  Calendar,
  Camera,
  ContactRound,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Ellipsis,
  Flag,
  FileText,
  FolderOpen,
  Image,
  Info,
  Link,
  LogOut,
  MessageCircle,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Reply,
  RotateCcw,
  Search,
  Send,
  Settings,
  Shield,
  SmilePlus,
  StickyNote,
  Trash2,
  UserPlus,
  UserRoundPlus,
  Users,
  UsersRound,
  Volume2,
  X,
  type LucideIcon,
} from 'lucide-react'

type ChatActionIconName =
  | 'search'
  | 'friends'
  | 'contacts'
  | 'requests'
  | 'block'
  | 'send'
  | 'refresh'
  | 'reply'
  | 'smile'
  | 'pin'
  | 'pinOff'
  | 'pencil'
  | 'undo'
  | 'archive'
  | 'barChart'
  | 'calendar'
  | 'camera'
  | 'stickyNote'
  | 'userPlus'
  | 'logOut'
  | 'shield'
  | 'flag'
  | 'trash'
  | 'group'
  | 'groupPlus'
  | 'plus'
  | 'copy'
  | 'back'
  | 'chevronDown'
  | 'chevronRight'
  | 'info'
  | 'image'
  | 'file'
  | 'link'
  | 'message'
  | 'more'
  | 'settings'
  | 'activity'
  | 'volume'
  | 'bell'
  | 'close'

interface ChatActionIconProps {
  name: ChatActionIconName
  className?: string
}

const icons: Record<Exclude<ChatActionIconName, 'groupPlus'>, LucideIcon> = {
  search: Search,
  friends: Users,
  contacts: ContactRound,
  requests: UserRoundPlus,
  block: Ban,
  send: Send,
  refresh: RefreshCw,
  reply: Reply,
  smile: SmilePlus,
  pin: Pin,
  pinOff: PinOff,
  pencil: Pencil,
  undo: RotateCcw,
  archive: FolderOpen,
  barChart: BarChart3,
  calendar: Calendar,
  camera: Camera,
  stickyNote: StickyNote,
  userPlus: UserPlus,
  logOut: LogOut,
  shield: Shield,
  flag: Flag,
  trash: Trash2,
  group: UsersRound,
  plus: Plus,
  copy: Copy,
  back: ChevronLeft,
  chevronDown: ChevronDown,
  chevronRight: ChevronRight,
  info: Info,
  image: Image,
  file: FileText,
  link: Link,
  message: MessageCircle,
  more: Ellipsis,
  settings: Settings,
  activity: Activity,
  volume: Volume2,
  bell: BellRing,
  close: X,
}

function GroupPlusIcon({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.85}
      viewBox="0 0 24 24"
    >
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0Z" />
      <circle cx="16.3" cy="11.3" r="2.1" />
      <path d="M14.5 18.5h5.2a3.2 3.2 0 0 0-4.4-3" />
      <path d="M18.2 4v4.8" />
      <path d="M15.8 6.4h4.8" />
    </svg>
  )
}

export function ChatActionIcon({ name, className = 'size-5' }: ChatActionIconProps) {
  if (name === 'groupPlus') {
    return <GroupPlusIcon className={className} />
  }

  const Icon = icons[name]

  return <Icon aria-hidden="true" className={className} strokeWidth={1.8} />
}
