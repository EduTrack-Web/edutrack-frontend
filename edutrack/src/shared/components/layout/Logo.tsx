import { Link } from 'react-router-dom'

import logoUrl from '@/assets/logo/edutrack-logo.svg'
import logoDarkUrl from '@/assets/logo/edutrack-logo-dark.svg'

interface LogoProps { compact?: boolean; inverse?: boolean; to?: string; hideTextOnMobile?: boolean; onClick?: () => void }

export function Logo({ compact = false, inverse = false, to = '/', hideTextOnMobile = false, onClick }: LogoProps) {
  return (
    <Link className="flex min-w-0 items-center gap-3" to={to} aria-label="EduTrack" onClick={onClick}>
      {inverse ? (
        <img alt="" className="size-11 shrink-0" src={logoDarkUrl} />
      ) : (
        <>
          <img alt="" className="size-11 shrink-0 dark:hidden" src={logoUrl} />
          <img alt="" className="hidden size-11 shrink-0 dark:block" src={logoDarkUrl} />
        </>
      )}
      {!compact && <span className={`truncate text-xl font-extrabold tracking-[-0.04em] ${hideTextOnMobile ? 'hidden sm:inline' : ''} ${inverse ? 'text-white' : 'text-palette-950 dark:text-palette-100'}`}>EduTrack</span>}
    </Link>
  )
}
