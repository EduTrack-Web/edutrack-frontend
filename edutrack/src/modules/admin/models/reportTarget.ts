import type { ReportTargetType } from '@/modules/admin/models/admin.types'

export const REPORT_TARGET_LABEL_KEYS = {
  group_message: 'admin.reports.modal.groupMsg',
  direct_message: 'admin.reports.modal.directMsg',
  user: 'admin.reports.modal.userTarget',
  group: 'admin.reports.modal.groupTarget',
} as const satisfies Record<ReportTargetType, string>
