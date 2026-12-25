import { createParamDecorator, UnauthorizedException } from '@nestjs/common';
import type { AuthRequest } from '../interfaces/auth.interface.js';

export const CurrentUser = createParamDecorator<string>((data, context) => {
  const request = context.switchToHttp().getRequest<AuthRequest>();

  const user = request.user;

  if (!user) {
    throw new UnauthorizedException('User not authenticated');
  }

  return data ? user[data] : user;
});
