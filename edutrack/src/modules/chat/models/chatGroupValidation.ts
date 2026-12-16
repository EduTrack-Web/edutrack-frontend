import { translate, type InterfaceLanguage } from '@/modules/i18n/services/translator'

export const CHAT_GROUP_NAME_MIN_LENGTH = 1
export const CHAT_GROUP_NAME_MAX_LENGTH = 100
export const CHAT_GROUP_DESCRIPTION_MAX_LENGTH = 500
export const CHAT_GROUP_MIN_SELECTED_USERS = 2

export interface ChatGroupFormValues {
  name: string
  description: string
  participantIds: string[]
}

export const validateChatGroupForm = (
  values: ChatGroupFormValues,
  language: InterfaceLanguage = 'VI',
): Readonly<Record<string, string>> => {
  const fieldErrors: Record<string, string> = {}
  const name = values.name.trim().replace(/\s+/gu, ' ')
  const description = values.description.trim().replace(/\s+/gu, ' ')
  if (name.length < CHAT_GROUP_NAME_MIN_LENGTH || name.length > CHAT_GROUP_NAME_MAX_LENGTH) {
    fieldErrors.name = translate(language, 'chat.validation.groupNameRange', {
      min: CHAT_GROUP_NAME_MIN_LENGTH,
      max: CHAT_GROUP_NAME_MAX_LENGTH,
    })
  }
  if (description.length > CHAT_GROUP_DESCRIPTION_MAX_LENGTH) {
    fieldErrors.description = translate(language, 'chat.validation.groupDescMax', {
      max: CHAT_GROUP_DESCRIPTION_MAX_LENGTH,
    })
  }
  if (new Set(values.participantIds).size < CHAT_GROUP_MIN_SELECTED_USERS) {
    fieldErrors.participantIds = translate(language, 'chat.validation.groupMinMembers', {
      min: CHAT_GROUP_MIN_SELECTED_USERS,
    })
  }
  return fieldErrors
}
