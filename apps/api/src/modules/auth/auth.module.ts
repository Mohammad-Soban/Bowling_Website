import { Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { loadAppConfig } from '../../config/app.config'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'

const config = loadAppConfig()

@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: config.jwtSecret,
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
