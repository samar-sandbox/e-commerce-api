import {
  Body,
  Controller,
  Delete,
  FileTypeValidator,
  Get,
  Param,
  ParseBoolPipe,
  ParseFilePipe,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { UserService } from './user.service.js';
import { Auth } from '../../common/decorators/auth.decorator.js';
import { Roles } from '../../common/decorators/role.decorator.js';
import { USER_ROLE } from './user.interface.js';
import { CurrentUser } from '../../common/decorators/user.decorator.js';
import { FileInterceptor } from '@nestjs/platform-express';
import { getMulterOptions } from '../../common/helpers/multer.helper.js';
import { PresignedUploadDTO } from './user.dto.js';
import type { TFile } from '../../common/interfaces/multer.interface.js';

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

  @UseInterceptors(FileInterceptor('image', getMulterOptions()))
  @Post('/upload')
  upload(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new FileTypeValidator({ fileType: /^image\/(png|jpg|jpeg)$/ }),
        ],
      }),
    )
    file: TFile,
    @CurrentUser('id') userId: string,
    @Query('multipart', new ParseBoolPipe({ optional: true }))
    multipart: boolean,
  ) {
    return this.userService.uploadImage(userId, file, multipart);
  }

  @Get('/upload')
  presignedUpload(
    @CurrentUser('id') userId: string,
    @Body() data: PresignedUploadDTO,
  ) {
    return this.userService.presignedUpload(userId, data);
  }
}
