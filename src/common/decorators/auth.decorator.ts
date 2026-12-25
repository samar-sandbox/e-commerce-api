import { applyDecorators, UseGuards } from '@nestjs/common';
import { TOKEN_TYPE } from '../interfaces/auth.interface.js';
import { USER_ROLE } from '../../modules/user/user.interface.js';
import { TokenType } from './token-type.decorator.js';
import { Roles } from './role.decorator.js';
import { AuthGuard } from '../guards/auth.guard.js';
import { RolesGuard } from '../guards/role.guard.js';

export function Auth(tokenType?: TOKEN_TYPE, roles?: USER_ROLE[]) {
  return applyDecorators(
    TokenType(tokenType),
    Roles(roles),
    UseGuards(AuthGuard, RolesGuard),
  );
}
