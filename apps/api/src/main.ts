import 'dotenv/config'
import 'reflect-metadata'
import { NestFactory } from '@nestjs/core'
import compression from 'compression'
import helmet from 'helmet'
import { AppModule } from './app.module'
import { loadAppConfig } from './config/app.config'

async function bootstrap() {
  const config = loadAppConfig()
  const app = await NestFactory.create(AppModule)

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
  app.use(compression())
  app.enableCors({
    origin: config.corsOrigin.split(',').map((o) => o.trim()),
    credentials: true,
  })

  await app.listen(config.port)
  console.log(`Rollcall NestJS API listening on http://localhost:${config.port}`)
}

bootstrap()
