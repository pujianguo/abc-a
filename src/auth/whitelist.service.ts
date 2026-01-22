import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class WhitelistService {
  private whitelist: Set<string>;

  constructor(private configService: ConfigService) {
    // 从环境变量加载白名单，多个地址用逗号分隔
    const whitelistStr = this.configService.get<string>('WHITELIST_ADDRESSES') || '';
    this.whitelist = new Set(
      whitelistStr
        .split(',')
        .map((addr) => addr.trim().toLowerCase())
        .filter((addr) => addr.length > 0),
    );

    // 如果没有配置白名单，添加一个默认地址用于测试
    if (this.whitelist.size === 0) {
      console.warn('⚠️  警告: 未配置白名单地址，请在 .env 文件中设置 WHITELIST_ADDRESSES');
      // 添加一个示例地址（请在生产环境中删除）
      this.whitelist.add('0x0000000000000000000000000000000000000000');
    }

    console.log(`✅ 白名单已加载，共 ${this.whitelist.size} 个地址`);
  }

  /**
   * 检查地址是否在白名单中
   */
  isWhitelisted(address: string): boolean {
    return this.whitelist.has(address.toLowerCase());
  }

  /**
   * 添加地址到白名单
   */
  addAddress(address: string): void {
    this.whitelist.add(address.toLowerCase());
    console.log(`✅ 地址已添加到白名单: ${address}`);
  }

  /**
   * 从白名单中移除地址
   */
  removeAddress(address: string): void {
    this.whitelist.delete(address.toLowerCase());
    console.log(`❌ 地址已从白名单移除: ${address}`);
  }

  /**
   * 获取所有白名单地址
   */
  getAll(): string[] {
    return Array.from(this.whitelist);
  }

  /**
   * 批量添加地址
   */
  addBatch(addresses: string[]): void {
    addresses.forEach((addr) => {
      this.whitelist.add(addr.toLowerCase());
    });
    console.log(`✅ 批量添加 ${addresses.length} 个地址到白名单`);
  }
}
