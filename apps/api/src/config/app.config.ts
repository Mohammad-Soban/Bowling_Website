export interface AppConfig {
  port: number
  corsOrigin: string
  jwtSecret: string
  jwtRefreshSecret: string
  databaseUrl: string
}

export function loadAppConfig(): AppConfig {
  return {
    port: Number.parseInt(process.env.PORT ?? '4000', 10) || 4000,
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
    jwtSecret: process.env.JWT_SECRET ?? 'rollcall-local-dev-jwt-secret',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET ?? 'rollcall-local-dev-refresh-secret',
    databaseUrl:
      process.env.DATABASE_URL ?? 'file:D:/soft/Personal/Bowling/Bowling-App/data/rollcall.sqlite',
  }
}
