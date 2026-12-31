import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'

import { router } from '@/app/router'
import { AuthProvider } from '@/modules/auth/viewmodels/AuthProvider'
import { LanguageProvider } from '@/modules/i18n/viewmodels/LanguageProvider'
import { ThemeProvider } from '@/shared/viewmodels/ThemeProvider'
import { ToastProvider } from '@/shared/viewmodels/ToastProvider'
import { installFormErrorFocus } from '@/shared/utils/formErrorFocus'
import '@/index.css'

installFormErrorFocus()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <RouterProvider router={router} />
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
)
