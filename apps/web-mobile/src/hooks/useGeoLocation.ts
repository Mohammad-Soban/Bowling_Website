'use client'

import { useCallback, useState } from 'react'

export interface GeoCoords {
  latitude: number
  longitude: number
  source: 'browser' | 'simulated'
}

export function useGeoLocation() {
  const [coords, setCoords] = useState<GeoCoords | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const requestBrowserLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setError('Geolocation is unavailable in this browser.')
      return
    }
    setLoading(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          source: 'browser',
        })
        setLoading(false)
      },
      (err) => {
        setError(err.message || 'Location access denied.')
        setLoading(false)
      },
      { enableHighAccuracy: true, timeout: 6000 },
    )
  }, [])

  const simulateLocation = useCallback((latitude: number, longitude: number) => {
    setError(null)
    setCoords({ latitude, longitude, source: 'simulated' })
  }, [])

  return { coords, loading, error, requestBrowserLocation, simulateLocation }
}
