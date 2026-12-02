export const ROLLCALL_TOKENS = {
  colors: {
    background: '#f7f7f5',
    surface: '#ffffff',
    forest: '#2e4b3d',
    forestHover: '#254331',
    forestSoft: '#edf2ed',
    copper: '#c67d4b',
    cream: '#f5f2eb',
    sand: '#e9d3bd',
    ink: '#20241f',
    muted: '#858a83',
    border: '#e9eae5',
    verifiedBg: '#edf3ed',
    verifiedFg: '#527357',
    remoteBg: '#f6f0e7',
    remoteFg: '#9c7656',
  },
} as const

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}
