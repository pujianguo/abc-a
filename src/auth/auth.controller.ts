import { Controller, Post, Body, Get, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { WhitelistService } from './whitelist.service';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { LoginDto } from './dto/login.dto';
import { GetNonceDto } from './dto/get-nonce.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private whitelistService: WhitelistService,
  ) {}

  /**
   * 获取登录随机数（nonce）
   */
  @Post('nonce')
  getNonce(@Body() getNonceDto: GetNonceDto) {
    const message = this.authService.generateLoginMessage(getNonceDto.address);
    return {
      message,
      timestamp: Date.now(),
    };
  }

  /**
   * Web3 签名登录
   */
  @Post('login')
  async login(@Body() loginDto: LoginDto) {
    const result = await this.authService.verifySignatureAndLogin(
      loginDto.address,
      loginDto.message,
      loginDto.signature,
    );

    return {
      success: true,
      data: result,
      message: '登录成功',
    };
  }

  /**
   * 验证当前用户（需要认证）
   */
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getProfile(@Request() req) {
    return {
      success: true,
      data: {
        address: req.user.address,
      },
    };
  }

  /**
   * 检查地址是否在白名单中（公开接口）
   */
  @Post('check-whitelist')
  checkWhitelist(@Body() body: { address: string }) {
    const isWhitelisted = this.whitelistService.isWhitelisted(body.address);
    return {
      success: true,
      data: {
        address: body.address,
        whitelisted: isWhitelisted,
      },
    };
  }
}
