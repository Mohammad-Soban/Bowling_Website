export type Coordinates = {
  latitude: number
  longitude: number
}

export const VENUE_VERIFICATION_RADIUS_METERS = 150

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180
}

export function haversineDistanceMeters(origin: Coordinates, destination: Coordinates): number {
  for (const [name, point] of [
    ['origin', origin],
    ['destination', destination],
  ] as const) {
    if (!Number.isFinite(point.latitude) || point.latitude < -90 || point.latitude > 90) {
      throw new RangeError(`${name} latitude must be between -90 and 90 degrees.`)
    }
    if (!Number.isFinite(point.longitude) || point.longitude < -180 || point.longitude > 180) {
      throw new RangeError(`${name} longitude must be between -180 and 180 degrees.`)
    }
  }
  const earthRadiusMeters = 6_371_000
  const latitudeDelta = toRadians(destination.latitude - origin.latitude)
  const longitudeDelta = toRadians(destination.longitude - origin.longitude)
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(toRadians(origin.latitude)) *
      Math.cos(toRadians(destination.latitude)) *
      Math.sin(longitudeDelta / 2) ** 2
  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function isVenueVerified(
  origin: Coordinates,
  alley: Coordinates,
  radiusMeters = VENUE_VERIFICATION_RADIUS_METERS,
): boolean {
  if (!Number.isFinite(radiusMeters) || radiusMeters < 0) {
    throw new RangeError('Verification radius must be a non-negative number.')
  }
  return haversineDistanceMeters(origin, alley) <= radiusMeters
}
