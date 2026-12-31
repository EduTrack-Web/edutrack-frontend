import { useEffect, useEffectEvent } from 'react'

import { applyUserProfile, type UserProfileUpdate } from '@/shared/models/userProfilePatch'

const USER_PROFILE_EVENT = 'edutrack:user-profile-updated'

type Patch = <T>(state: T) => T

export const notifyUserProfileUpdated = (update: UserProfileUpdate): void => {
  window.dispatchEvent(new CustomEvent(USER_PROFILE_EVENT, { detail: update }))
}

export function useUserProfilePatch(apply: (patch: Patch) => void): void {
  const onUpdate = useEffectEvent(apply)
  useEffect(() => {
    const handleUpdate = (event: Event) => {
      const update = (event as CustomEvent<UserProfileUpdate>).detail
      onUpdate((state) => applyUserProfile(state, update))
    }
    window.addEventListener(USER_PROFILE_EVENT, handleUpdate)
    return () => window.removeEventListener(USER_PROFILE_EVENT, handleUpdate)
  }, [])
}
