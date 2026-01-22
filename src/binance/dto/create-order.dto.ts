export class CreateOrderDto {
  symbol: string;          // 交易对，例如 'BTCUSDT'
  side: 'BUY' | 'SELL';   // 买入或卖出
  type: 'LIMIT' | 'MARKET'; // 限价单或市价单
  quantity: number;        // 数量
  price?: number;          // 价格（市价单不需要）
  leverage?: number;       // 杠杆倍数（1-125）
  positionSide?: 'LONG' | 'SHORT' | 'BOTH'; // 持仓方向
}
