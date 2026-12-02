import { createParamDecorator, ExecutionContext } from '@nestjs/common'

export interface AuthUserPayload {
  userId: string
  phoneNumber: string
  role: string
  isPlusMember: boolean
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUserPayload | null => {
    const request = ctx.switchToHttp().getRequest<{ user?: AuthUserPayload }>()
    return request.user ?? null
  },
)
