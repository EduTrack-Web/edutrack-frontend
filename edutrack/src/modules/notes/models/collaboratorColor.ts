const COLLABORATOR_COLORS = [
  '#2563EB',
  '#DB2777',
  '#059669',
  '#D97706',
  '#7C3AED',
  '#0891B2',
  '#DC2626',
  '#4F46E5',
] as const

export const getCollaboratorColor = (userId: string): string => {
  let hash = 0
  for (let index = 0; index < userId.length; index += 1) {
    hash = (hash * 31 + userId.charCodeAt(index)) >>> 0
  }
  return COLLABORATOR_COLORS[hash % COLLABORATOR_COLORS.length] ?? COLLABORATOR_COLORS[0]
}
