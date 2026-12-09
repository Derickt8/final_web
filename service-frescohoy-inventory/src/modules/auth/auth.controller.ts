import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from './decorators/public.decorator';
import { AuthService } from './auth.service';
import { SignInDto } from './dto/signin.dto';

@ApiTags('Authentication')
@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('signing')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Sign in with identification or email and password',
  })
  @ApiResponse({ status: HttpStatus.OK, description: 'Authenticated session' })
  async signIn(@Body() dto: SignInDto) {
    return this.authService.signIn(dto);
  }
}
