import { Reflector } from '@nestjs/core';
import { USER_ROLE } from '../../modules/user/user.interface.js';

export const Roles = Reflector.createDecorator<USER_ROLE[]>({
  transform: (roles) => roles ?? [],
});
