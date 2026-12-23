import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { LoginDTO, SignupDTO } from './auth.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  signup(@Body() data: SignupDTO) {
    return this.authService.signup(data);
  }

  @Post('login')
  login(@Body() data: LoginDTO) {
    return this.authService.login(data);
  }
}
