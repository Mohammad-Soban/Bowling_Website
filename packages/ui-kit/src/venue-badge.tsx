import React from 'react'

export interface VenueBadgeProps {
  verified: boolean
  className?: string
}

export function VenueBadge({ verified, className = '' }: VenueBadgeProps) {
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '3px 7px',
        borderRadius: '5px',
        fontSize: '10px',
        fontWeight: 700,
        letterSpacing: '0.2px',
        backgroundColor: verified ? '#edf3ed' : '#f6f0e7',
        color: verified ? '#3f6a46' : '#9c7656',
      }}
    >
      <span aria-hidden="true">{verified ? '✓' : '•'}</span>
      {verified ? 'Venue Verified' : 'Remote / Unverified'}
    </span>
  )
}
