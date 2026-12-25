import { Controller, Delete, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { UserService } from './user.service.js';
import { Auth } from '../../common/decorators/auth.decorator.js';
import { Roles } from '../../common/decorators/role.decorator.js';
import { USER_ROLE } from './user.interface.js';
import { CurrentUser } from '../../common/decorators/user.decorator.js';

@Auth()
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Roles([USER_ROLE.ADMIN])
  @Get('/all')
  getUsers(@CurrentUser('id') userId: string) {
    return this.userService.getUsers(userId);
  }

  @Get('/profile')
  getProfile(@CurrentUser('id') userId: string) {
    return this.userService.getProfile(userId);
  }

  @Roles([USER_ROLE.ADMIN])
  @Delete('/:id')
  forceDeleteUser(@Param('id') userId: string) {
    return this.userService.forceDeleteUser(userId);
  }

  @Delete()
  deleteUser(@CurrentUser('id') userId: string) {
    return this.userService.deleteUser(userId);
  }
}
