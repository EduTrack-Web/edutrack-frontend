import type { InterfaceLanguage } from '@/modules/i18n/models/i18n.types'
import { translate } from '@/modules/i18n/services/translator'

export const NOTE_DEFAULT_TITLE = 'Ghi chú không tiêu đề'
export const NOTE_TITLE_MAX_LENGTH = 200

export const toEditableNoteTitle = (value: string): string =>
  value === NOTE_DEFAULT_TITLE ? '' : value

export const resolveNoteDisplayTitle = (
  value: string | null | undefined,
  untitledLabel: string,
): string => (!value || value === NOTE_DEFAULT_TITLE ? untitledLabel : value)
export const NOTE_AUTOSAVE_INTERVAL_MS = 5_000
export const NOTE_LEAVE_SAVE_TIMEOUT_MS = 10_000
export const NOTE_TAG_NAME_MAX_LENGTH = 50
export const NOTE_FOLDER_NAME_MAX_LENGTH = 60
export const NOTE_FOLDER_MAX_DEPTH = 5
export const NOTE_BULK_MAX_COUNT = 200
export const NOTE_TAG_MAX_PER_NOTE = 10
export const NOTE_TAG_GROUP_MIN_SHOWN = 6

export const NOTE_TAG_COLOR_OPTIONS = [
  '#d81b60',
  '#e67c73',
  '#d50000',
  '#f4511e',
  '#ef6c00',
  '#f09300',
  '#f6bf26',
  '#e4c441',
  '#c0ca33',
  '#7cb342',
  '#33b679',
  '#0b8043',
  '#009688',
  '#039be5',
  '#4285f4',
  '#3f51b5',
  '#7986cb',
  '#7e57c2',
  '#8e24aa',
  '#b39ddb',
  '#795548',
  '#616161',
  '#9e9e9e',
] as const

export const NOTE_CELL_COLOR_OPTIONS = [
  '#e4f3ff', '#e2f4ef', '#fff4c7', '#ffe8ed', '#eee9ff', '#e5e7eb',
  '#1f3864', '#2e75b6', '#2f7d5b', '#c65911', '#b3261e', '#5b3f9e',
] as const

export const NOTE_IMAGE_MAX_SIZE_MB = 10
export const NOTE_IMAGE_MAX_SIZE_BYTES = NOTE_IMAGE_MAX_SIZE_MB * 1024 * 1024
export const NOTE_IMAGE_ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const NOTE_IMAGE_FILE_ACCEPT = NOTE_IMAGE_ACCEPTED_MIME_TYPES.join(',')

export const NOTE_IMAGE_ERROR_MESSAGES = {
  tooLarge: `Dung lượng ảnh không được vượt quá ${NOTE_IMAGE_MAX_SIZE_MB} MB.`,
  unsupportedType: 'Ảnh phải có định dạng JPEG, PNG hoặc WebP.',
} as const

export const validateNoteImageFile = (
  file: File,
  language: InterfaceLanguage = 'VI',
): string | undefined => {
  if (file.size > NOTE_IMAGE_MAX_SIZE_BYTES) {
    return translate(language, 'notes.image.tooLarge', { size: NOTE_IMAGE_MAX_SIZE_MB })
  }
  if (!NOTE_IMAGE_ACCEPTED_MIME_TYPES.includes(file.type as (typeof NOTE_IMAGE_ACCEPTED_MIME_TYPES)[number])) {
    return translate(language, 'notes.image.unsupportedType')
  }
  return undefined
}

export const NOTE_FILE_MAX_SIZE_MB = 10
export const NOTE_FILE_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.xlsx', '.mp4', '.webm'] as const
export const NOTE_FILE_ACCEPT = NOTE_FILE_EXTENSIONS.join(',')

export const validateNoteFile = (file: File, language: InterfaceLanguage = 'VI'): string | undefined => {
  if (!NOTE_FILE_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))) {
    return translate(language, 'notes.files.unsupportedType')
  }
  if (file.size > NOTE_FILE_MAX_SIZE_MB * 1024 * 1024) {
    return translate(language, 'notes.files.tooLarge', { size: NOTE_FILE_MAX_SIZE_MB })
  }
  return undefined
}

export const NOTE_BACKGROUND_VALUES = ['default', 'white', 'navy', 'blue', 'mint', 'yellow', 'rose', 'lavender'] as const
export type NoteBackground = (typeof NOTE_BACKGROUND_VALUES)[number]

export const NOTE_BACKGROUND_OPTIONS: readonly {
  value: NoteBackground
  label: string
  labelKey:
    | 'notes.background.default'
    | 'notes.background.white'
    | 'notes.background.navy'
    | 'notes.background.blue'
    | 'notes.background.mint'
    | 'notes.background.yellow'
    | 'notes.background.rose'
    | 'notes.background.lavender'
  editorClass: string
  cardClass: string
  swatchClass: string
}[] = [
  { value: 'default', label: 'Theo giao diện', labelKey: 'notes.background.default', editorClass: 'bg-white/90 dark:bg-[#0b1424]/95', cardClass: 'bg-white/85 dark:bg-[#0b1424]/90', swatchClass: 'bg-[linear-gradient(135deg,#ffffff_50%,#0b1424_50%)]' },
  { value: 'white', label: 'Trắng', labelKey: 'notes.background.white', editorClass: 'note-light bg-white', cardClass: 'note-light bg-white', swatchClass: 'bg-white' },
  { value: 'navy', label: 'Xanh navy', labelKey: 'notes.background.navy', editorClass: 'dark note-dark bg-[#0b1424]', cardClass: 'dark note-dark bg-[#0b1424]', swatchClass: 'bg-[#0b1424]' },
  { value: 'blue', label: 'Xanh lam', labelKey: 'notes.background.blue', editorClass: 'bg-[#e4f3ff] dark:bg-[#16396b]', cardClass: 'bg-[#e4f3ff] dark:bg-[#16396b]', swatchClass: 'bg-[#c1e8ff] dark:bg-[#16396b]' },
  { value: 'mint', label: 'Xanh bạc hà', labelKey: 'notes.background.mint', editorClass: 'bg-[#e2f4ef] dark:bg-[#12473f]', cardClass: 'bg-[#e2f4ef] dark:bg-[#12473f]', swatchClass: 'bg-[#b8e2d8] dark:bg-[#12473f]' },
  { value: 'yellow', label: 'Vàng nhạt', labelKey: 'notes.background.yellow', editorClass: 'bg-[#fff4c7] dark:bg-[#5c5210]', cardClass: 'bg-[#fff4c7] dark:bg-[#5c5210]', swatchClass: 'bg-[#ffe58a] dark:bg-[#5c5210]' },
  { value: 'rose', label: 'Hồng nhạt', labelKey: 'notes.background.rose', editorClass: 'bg-[#ffe8ed] dark:bg-[#5e2038]', cardClass: 'bg-[#ffe8ed] dark:bg-[#5e2038]', swatchClass: 'bg-[#ffc4d0] dark:bg-[#5e2038]' },
  { value: 'lavender', label: 'Tím nhạt', labelKey: 'notes.background.lavender', editorClass: 'bg-[#eee9ff] dark:bg-[#3c2f73]', cardClass: 'bg-[#eee9ff] dark:bg-[#3c2f73]', swatchClass: 'bg-[#d9ceff] dark:bg-[#3c2f73]' },
]

export const getNoteBackgroundOption = (value: NoteBackground) =>
  NOTE_BACKGROUND_OPTIONS.find((option) => option.value === value) ?? NOTE_BACKGROUND_OPTIONS[0]!
