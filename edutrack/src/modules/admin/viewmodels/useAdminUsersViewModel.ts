import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  AdminUserItem,
  AdminUserRole,
  AdminUserRoleFilter,
  AdminUserSortBy,
  AdminUserSortOrder,
  AdminUserStatusFilter,
  AdminUsersPagination,
  AdminUsersSummary,
} from '@/modules/admin/models/admin.types'
import { adminApi } from '@/modules/admin/services/admin.api'
import { ApiError } from '@/shared/api/httpClient'

const DEFAULT_PAGINATION: AdminUsersPagination = {
  page: 1,
  limit: 15,
  totalItems: 0,
  totalPages: 1,
}

const DEFAULT_SUMMARY: AdminUsersSummary = {
  total: 0,
  active: 0,
  pending: 0,
  locked: 0,
}

interface UseAdminUsersViewModelParams {
  enabled: boolean
  showToast: (message: string, type: 'success' | 'error' | 'info' | 'warning') => void
}

export function useAdminUsersViewModel({ enabled, showToast }: UseAdminUsersViewModelParams) {
  const [users, setUsers] = useState<AdminUserItem[]>([])
  const [pagination, setPagination] = useState<AdminUsersPagination>(DEFAULT_PAGINATION)
  const [summary, setSummary] = useState<AdminUsersSummary>(DEFAULT_SUMMARY)
  const [searchInput, setSearchInput] = useState('')
  const [appliedSearch, setAppliedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<AdminUserStatusFilter>('all')
  const [roleFilter, setRoleFilter] = useState<AdminUserRoleFilter>('all')
  const [sortBy, setSortBy] = useState<AdminUserSortBy>('createdAt')
  const [sortOrder, setSortOrder] = useState<AdminUserSortOrder>('desc')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(15)
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [usersError, setUsersError] = useState<string | null>(null)

  const [detailUser, setDetailUser] = useState<AdminUserItem | null>(null)
  const [lockTarget, setLockTarget] = useState<AdminUserItem | null>(null)
  const [lockReason, setLockReason] = useState('')
  const [lockReasonError, setLockReasonError] = useState<string | null>(null)
  const [unlockTarget, setUnlockTarget] = useState<AdminUserItem | null>(null)
  const [roleChangeTarget, setRoleChangeTarget] = useState<{
    user: AdminUserItem
    nextRole: AdminUserRole
  } | null>(null)
  const [revokeSessionsTarget, setRevokeSessionsTarget] = useState<AdminUserItem | null>(null)
  const [isSubmittingAction, setIsSubmittingAction] = useState(false)

  const requestSeqRef = useRef(0)

  const fetchUsers = useCallback(async () => {
    const seq = ++requestSeqRef.current
    setIsLoadingUsers(true)
    setUsersError(null)
    try {
      const response = await adminApi.getUsers({
        page,
        limit,
        search: appliedSearch,
        status: statusFilter,
        role: roleFilter,
        sortBy,
        sortOrder,
      })
      if (seq !== requestSeqRef.current) return
      setUsers(response.data.items)
      setPagination(response.data.pagination)
      setSummary(response.data.summary)
    } catch (error: unknown) {
      if (seq !== requestSeqRef.current) return
      const message = error instanceof ApiError ? error.message : 'Không thể tải danh sách người dùng.'
      setUsersError(message)
    } finally {
      if (seq === requestSeqRef.current) {
        setIsLoadingUsers(false)
      }
    }
  }, [appliedSearch, limit, page, roleFilter, sortBy, sortOrder, statusFilter])

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    void Promise.resolve().then(() => {
      if (!cancelled) void fetchUsers()
    })
    return () => {
      cancelled = true
    }
  }, [enabled, fetchUsers])

  const applySearch = () => {
    setPage(1)
    setAppliedSearch(searchInput.trim())
  }

  const resetFilters = () => {
    setSearchInput('')
    setAppliedSearch('')
    setStatusFilter('all')
    setRoleFilter('all')
    setSortBy('createdAt')
    setSortOrder('desc')
    setPage(1)
  }

  const handleStatusFilterChange = (nextStatus: AdminUserStatusFilter) => {
    setStatusFilter(nextStatus)
    setPage(1)
  }

  const handleRoleFilterChange = (nextRole: AdminUserRoleFilter) => {
    setRoleFilter(nextRole)
    setPage(1)
  }

  const handleSortChange = (nextSortBy: AdminUserSortBy, nextSortOrder: AdminUserSortOrder) => {
    setSortBy(nextSortBy)
    setSortOrder(nextSortOrder)
    setPage(1)
  }

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
  }

  const openLockModal = (target: AdminUserItem) => {
    setLockTarget(target)
    setLockReason('')
    setLockReasonError(null)
  }

  const closeLockModal = () => {
    if (isSubmittingAction) return
    setLockTarget(null)
    setLockReason('')
    setLockReasonError(null)
  }

  const handleLockReasonChange = (value: string) => {
    setLockReason(value)
    if (lockReasonError) {
      setLockReasonError(null)
    }
  }

  const submitLockUser = async () => {
    if (!lockTarget || isSubmittingAction) return
    const trimmed = lockReason.trim()
    if (!trimmed) {
      setLockReasonError('Vui lòng nhập lý do khóa tài khoản.')
      return
    }
    if (trimmed.length < 5 || trimmed.length > 500) {
      setLockReasonError('Lý do khóa tài khoản phải từ 5 đến 500 ký tự.')
      return
    }

    setIsSubmittingAction(true)
    try {
      const response = await adminApi.lockUser(lockTarget.id, trimmed)
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      setSummary((prev) => ({
        ...prev,
        active: Math.max(0, prev.active - 1),
        locked: prev.locked + 1,
      }))
      showToast(response.message ?? 'Đã khóa tài khoản người dùng.', 'success')
      setLockTarget(null)
      setLockReason('')
      setLockReasonError(null)
      if (statusFilter !== 'all') {
        void fetchUsers()
      }
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.fieldErrors?.reason) {
          setLockReasonError(error.fieldErrors.reason)
          return
        }
        showToast(error.message, 'error')
      } else {
        showToast('Không thể khóa tài khoản lúc này.', 'error')
      }
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const submitUnlockUser = async () => {
    if (!unlockTarget || isSubmittingAction) return
    setIsSubmittingAction(true)
    try {
      const response = await adminApi.unlockUser(unlockTarget.id)
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      setSummary((prev) => ({
        ...prev,
        locked: Math.max(0, prev.locked - 1),
        active: prev.active + 1,
      }))
      showToast(response.message ?? 'Đã mở khóa tài khoản thành công.', 'success')
      setUnlockTarget(null)
      if (statusFilter !== 'all') {
        void fetchUsers()
      }
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể mở khóa tài khoản lúc này.',
        'error',
      )
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const submitUpdateUserRole = async () => {
    if (!roleChangeTarget || isSubmittingAction) return
    setIsSubmittingAction(true)
    try {
      const response = await adminApi.updateUserRole(
        roleChangeTarget.user.id,
        roleChangeTarget.nextRole,
      )
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      showToast(response.message ?? 'Đã cập nhật vai trò người dùng.', 'success')
      setRoleChangeTarget(null)
      if (roleFilter !== 'all') {
        void fetchUsers()
      }
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể cập nhật vai trò lúc này.',
        'error',
      )
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const submitRevokeUserSessions = async () => {
    if (!revokeSessionsTarget || isSubmittingAction) return
    setIsSubmittingAction(true)
    try {
      const response = await adminApi.revokeUserSessions(revokeSessionsTarget.id)
      const updatedUser = response.data.user
      setUsers((prev) => prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)))
      if (detailUser?.id === updatedUser.id) {
        setDetailUser(updatedUser)
      }
      showToast(response.message ?? 'Đã thu hồi toàn bộ phiên đăng nhập.', 'success')
      setRevokeSessionsTarget(null)
    } catch (error: unknown) {
      showToast(
        error instanceof ApiError ? error.message : 'Không thể thu hồi phiên lúc này.',
        'error',
      )
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const handleLimitChange = (nextLimit: number) => {
    setLimit(nextLimit)
    setPage(1)
  }

  return {
    users,
    pagination,
    summary,
    searchInput,
    setSearchInput,
    appliedSearch,
    statusFilter,
    roleFilter,
    sortBy,
    sortOrder,
    isLoadingUsers,
    usersError,
    fetchUsers,
    applySearch,
    resetFilters,
    handleStatusFilterChange,
    handleRoleFilterChange,
    handleSortChange,
    setPage: handlePageChange,
    setLimit: handleLimitChange,
    detailUser,
    setDetailUser,
    lockTarget,
    lockReason,
    lockReasonError,
    openLockModal,
    closeLockModal,
    handleLockReasonChange,
    submitLockUser,
    unlockTarget,
    setUnlockTarget,
    submitUnlockUser,
    roleChangeTarget,
    setRoleChangeTarget,
    submitUpdateUserRole,
    revokeSessionsTarget,
    setRevokeSessionsTarget,
    submitRevokeUserSessions,
    isSubmittingAction,
  }
}
