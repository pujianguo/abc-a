import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as crypto from 'crypto';
import { CreateOrderDto } from './dto/create-order.dto';
import { ClosePositionDto } from './dto/close-position.dto';

@Injectable()
export class BinanceService {
  private readonly apiKey: string;
  private readonly secretKey: string;
  private readonly baseUrl = 'https://fapi.binance.com'; // 合约API基础URL

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('BINANCE_API_KEY');
    this.secretKey = this.configService.get<string>('BINANCE_SECRET_KEY');
  }

  /**
   * 生成签名
   */
  private generateSignature(queryString: string): string {
    return crypto
      .createHmac('sha256', this.secretKey)
      .update(queryString)
      .digest('hex');
  }

  /**
   * 发送签名请求
   */
  private async sendSignedRequest(
    method: 'GET' | 'POST' | 'DELETE',
    endpoint: string,
    params: any = {},
  ) {
    const timestamp = Date.now();
    const queryString = new URLSearchParams({
      ...params,
      timestamp: timestamp.toString(),
    }).toString();

    const signature = this.generateSignature(queryString);
    const url = `${this.baseUrl}${endpoint}?${queryString}&signature=${signature}`;

    try {
      const response = await axios({
        method,
        url,
        headers: {
          'X-MBX-APIKEY': this.apiKey,
        },
      });
      return response.data;
    } catch (error) {
      throw new HttpException(
        error.response?.data || '请求失败',
        error.response?.status || HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * 获取账户余额
   */
  async getAccountBalance() {
    try {
      const data = await this.sendSignedRequest('GET', '/fapi/v2/balance', {});
      return data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取账户信息
   */
  async getAccountInfo() {
    try {
      const data = await this.sendSignedRequest('GET', '/fapi/v2/account', {});
      return data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取当前持仓
   */
  async getPositions(symbol?: string) {
    try {
      const params = symbol ? { symbol } : {};
      const data = await this.sendSignedRequest(
        'GET',
        '/fapi/v2/positionRisk',
        params,
      );
      return data.filter((pos) => parseFloat(pos.positionAmt) !== 0);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 设置杠杆倍数
   */
  async setLeverage(symbol: string, leverage: number) {
    try {
      const data = await this.sendSignedRequest('POST', '/fapi/v1/leverage', {
        symbol,
        leverage,
      });
      return data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 开仓 - 创建新订单
   */
  async openPosition(createOrderDto: CreateOrderDto) {
    try {
      const { symbol, side, type, quantity, price, leverage, positionSide } =
        createOrderDto;

      // 如果指定了杠杆，先设置杠杆
      if (leverage) {
        await this.setLeverage(symbol, leverage);
      }

      const params: any = {
        symbol,
        side,
        type,
        quantity,
      };

      // 设置持仓方向（双向持仓模式需要）
      if (positionSide) {
        params.positionSide = positionSide;
      }

      // 限价单需要价格
      if (type === 'LIMIT') {
        if (!price) {
          throw new HttpException(
            '限价单必须指定价格',
            HttpStatus.BAD_REQUEST,
          );
        }
        params.price = price;
        params.timeInForce = 'GTC'; // Good Till Cancel
      }

      const data = await this.sendSignedRequest('POST', '/fapi/v1/order', params);
      return data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 平仓 - 反向开单
   */
  async closePosition(closePositionDto: ClosePositionDto) {
    try {
      const { symbol, positionSide, quantity } = closePositionDto;

      // 如果没有指定数量，获取当前持仓数量
      let closeQuantity = quantity;
      if (!closeQuantity) {
        const positions = await this.getPositions(symbol);
        const position = positions.find((pos) => {
          if (positionSide) {
            return pos.positionSide === positionSide;
          }
          return true;
        });

        if (!position || parseFloat(position.positionAmt) === 0) {
          throw new HttpException('没有找到持仓', HttpStatus.BAD_REQUEST);
        }

        closeQuantity = Math.abs(parseFloat(position.positionAmt));
      }

      // 获取当前持仓方向，确定平仓方向
      const positions = await this.getPositions(symbol);
      const position = positions.find((pos) => {
        if (positionSide) {
          return pos.positionSide === positionSide;
        }
        return true;
      });

      if (!position) {
        throw new HttpException('没有找到持仓', HttpStatus.BAD_REQUEST);
      }

      const positionAmt = parseFloat(position.positionAmt);
      const side = positionAmt > 0 ? 'SELL' : 'BUY'; // 多头平仓卖出，空头平仓买入

      const params: any = {
        symbol,
        side,
        type: 'MARKET',
        quantity: closeQuantity,
      };

      if (positionSide) {
        params.positionSide = positionSide;
      }

      const data = await this.sendSignedRequest('POST', '/fapi/v1/order', params);
      return data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取订单历史
   */
  async getOrderHistory(symbol?: string, limit: number = 50) {
    try {
      const params: any = { limit };
      if (symbol) {
        params.symbol = symbol;
      }
      const data = await this.sendSignedRequest(
        'GET',
        '/fapi/v1/allOrders',
        params,
      );
      return data;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取交易对价格
   */
  async getSymbolPrice(symbol: string) {
    try {
      const response = await axios.get(
        `${this.baseUrl}/fapi/v1/ticker/price?symbol=${symbol}`,
      );
      return response.data;
    } catch (error) {
      throw new HttpException(
        '获取价格失败',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  /**
   * 获取所有交易对价格
   */
  async getAllPrices() {
    try {
      const response = await axios.get(`${this.baseUrl}/fapi/v1/ticker/price`);
      return response.data;
    } catch (error) {
      throw new HttpException(
        '获取价格失败',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
