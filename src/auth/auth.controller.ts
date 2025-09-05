import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // Recibe { token: "<ID_TOKEN_DE_GOOGLE>" }
  @Post('google')
  async google(@Body('token') token: string) {
    return this.auth.loginWithGoogle(token);
  }
}
