import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ethers } from 'ethers';
import { WhitelistService } from './whitelist.service';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private whitelistService: WhitelistService,
  ) {}

  /**
   * 验证 Web3 签名并生成 JWT Token
   */
  async verifySignatureAndLogin(
    address: string,
    message: string,
    signature: string,
  ): Promise<{ accessToken: string; address: string }> {
    try {
      // 1. 验证签名
      const recoveredAddress = ethers.verifyMessage(message, signature);

      // 2. 检查恢复的地址是否与声称的地址匹配
      if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
        throw new UnauthorizedException('签名验证失败');
      }

      // 3. 检查地址是否在白名单中
      if (!this.whitelistService.isWhitelisted(address)) {
        throw new UnauthorizedException('该地址不在白名单中');
      }

      // 4. 验证消息的时间戳（防止重放攻击）
      const timestamp = this.extractTimestamp(message);
      if (!this.isValidTimestamp(timestamp)) {
        throw new UnauthorizedException('签名消息已过期');
      }

      // 5. 生成 JWT Token
      const payload = { address: recoveredAddress.toLowerCase() };
      const accessToken = this.jwtService.sign(payload);

      return {
        accessToken,
        address: recoveredAddress.toLowerCase(),
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('认证失败: ' + error.message);
    }
  }

  /**
   * 生成登录消息
   */
  generateLoginMessage(address: string): string {
    const timestamp = Date.now();
    return `欢迎登录币安期货交易系统\n\n地址: ${address}\n时间戳: ${timestamp}\n\n请签名此消息以验证您的身份。`;
  }

  /**
   * 从消息中提取时间戳
   */
  private extractTimestamp(message: string): number {
    const match = message.match(/时间戳: (\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  }

  /**
   * 验证时间戳是否有效（5分钟内）
   */
  private isValidTimestamp(timestamp: number): boolean {
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;
    return now - timestamp < fiveMinutes;
  }

  /**
   * 验证 JWT Token
   */
  async validateToken(token: string): Promise<any> {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new UnauthorizedException('无效的令牌');
    }
  }
}
