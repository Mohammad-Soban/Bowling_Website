import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import type { AuthUserPayload } from '../decorators/current-user.decorator'

@Injectable()
export class PlusMemberGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ user?: AuthUserPayload }>()
    if (!request.user?.isPlusMember) {
      throw new ForbiddenException('Rollcall Plus membership is required for this feature.')
    }
    return true
  }
}
