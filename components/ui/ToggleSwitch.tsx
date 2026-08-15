'use client'

import type { CSSProperties } from 'react'
import { useLanguage } from '@/lib/LanguageContext'

interface ToggleSwitchProps {
  checked: boolean
  onChange: () => void
  /** ON color (track background when checked). Defaults to brand green. */
  color?: string
  disabled?: boolean
  /** Shows a spinner inside the knob (e.g. while saving). */
  loading?: boolean
  ariaLabel?: string
  title?: string
  /** Stop click propagation — needed when the switch sits inside a clickable row. */
  stopPropagation?: boolean
  className?: string
}

/**
 * Unified on/off switch used across the dashboard. Single source of truth so
 * every toggle looks and behaves identically (size, knob, motion, focus ring,
 * RTL travel, a11y). Matches the dashboard Settings email toggle.
 */
export function ToggleSwitch({
  checked,
  onChange,
  color = '#22B14C',
  disabled = false,
  loading = false,
  ariaLabel,
  title,
  stopPropagation = false,
  className = '',
}: ToggleSwitchProps) {
  const { dir } = useLanguage()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      title={title}
      disabled={disabled}
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation()
        onChange()
      }}
      className={`group relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      style={{
        backgroundColor: checked ? color : '#cbd5e1',
        '--tw-ring-color': color,
      } as CSSProperties & Record<string, string>}
    >
      <span
        className="inline-flex h-6 w-6 items-center justify-center transform rounded-full bg-white shadow-md transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-active:scale-95"
        style={{
          transform: checked
            ? `translateX(${dir === 'rtl' ? '-20px' : '20px'})`
            : 'translateX(0)',
        }}
      >
        {loading && (
          <span
            className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300"
            style={{ borderTopColor: color }}
          />
        )}
      </span>
    </button>
  )
}
