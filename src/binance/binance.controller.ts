import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { BinanceService } from './binance.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { ClosePositionDto } from './dto/close-position.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('binance')
@UseGuards(JwtAuthGuard)  // 保护所有 Binance API
export class BinanceController {
  constructor(private readonly binanceService: BinanceService) {}

  /**
   * 获取账户余额
   */
  @Get('balance')
  async getBalance() {
    return this.binanceService.getAccountBalance();
  }

  /**
   * 获取账户信息
   */
  @Get('account')
  async getAccount() {
    return this.binanceService.getAccountInfo();
  }

  /**
   * 获取当前持仓
   */
  @Get('positions')
  async getPositions(@Query('symbol') symbol?: string) {
    return this.binanceService.getPositions(symbol);
  }

  /**
   * 开仓
   */
  @Post('open')
  async openPosition(@Body() createOrderDto: CreateOrderDto) {
    return this.binanceService.openPosition(createOrderDto);
  }

  /**
   * 平仓
   */
  @Post('close')
  async closePosition(@Body() closePositionDto: ClosePositionDto) {
    return this.binanceService.closePosition(closePositionDto);
  }

  /**
   * 获取订单历史
   */
  @Get('orders')
  async getOrders(
    @Query('symbol') symbol?: string,
    @Query('limit') limit?: number,
  ) {
    return this.binanceService.getOrderHistory(symbol, limit || 50);
  }

  /**
   * 获取交易对价格
   */
  @Get('price')
  async getPrice(@Query('symbol') symbol: string) {
    if (!symbol) {
      return this.binanceService.getAllPrices();
    }
    return this.binanceService.getSymbolPrice(symbol);
  }

  /**
   * 设置杠杆
   */
  @Post('leverage')
  async setLeverage(
    @Body('symbol') symbol: string,
    @Body('leverage') leverage: number,
  ) {
    return this.binanceService.setLeverage(symbol, leverage);
  }
}
