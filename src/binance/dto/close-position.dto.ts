export class ClosePositionDto {
  symbol: string;          // 交易对
  positionSide?: 'LONG' | 'SHORT' | 'BOTH'; // 持仓方向
  quantity?: number;       // 平仓数量（不填则全部平仓）
}
