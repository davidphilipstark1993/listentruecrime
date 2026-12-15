'use client'
import { openConsentSettings } from '@/lib/consent/client'

export function ConsentSettingsButton({ className, children = 'Cookie settings' }: { className?: string; children?: React.ReactNode }) {
  return <button type="button" onClick={openConsentSettings} className={className}>{children}</button>
}
