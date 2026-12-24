import { useState } from 'react'

/** Ảnh đại diện của tài khoản Google; không có hoặc tải lỗi thì dùng logo Google. */
export function GoogleAccountAvatar({ avatarUrl, className = 'size-4' }: { avatarUrl?: string; className?: string }) {
  const [failedUrl, setFailedUrl] = useState('')
  const src = avatarUrl && avatarUrl !== failedUrl ? avatarUrl : '/google-g-logo.png'
  return (
    <img
      alt=""
      className={`shrink-0 rounded-full object-cover ${className}`}
      onError={() => setFailedUrl(src)}
      referrerPolicy="no-referrer"
      src={src}
    />
  )
}
