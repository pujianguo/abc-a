# Binance Futures Backend

币安合约交易系统后端服务

## 技术栈

- NestJS
- TypeScript
- Axios
- Binance Futures API

## 安装

```bash
npm install
```

## 配置

复制 `.env.example` 到 `.env` 并填写配置：

```bash
cp .env.example .env
```

编辑 `.env`：

```env
BINANCE_API_KEY=your_api_key_here
BINANCE_SECRET_KEY=your_secret_key_here
PORT=3001
CORS_ORIGIN=http://localhost:3000
```

## 运行

### 开发模式

```bash
npm run start:dev
```

### 生产模式

```bash
npm run build
npm run start:prod
```

## API 端点

### 账户相关

- `GET /binance/balance` - 获取账户余额
- `GET /binance/account` - 获取账户信息
- `GET /binance/positions?symbol=BTCUSDT` - 获取持仓信息

### 交易相关

- `POST /binance/open` - 开仓
- `POST /binance/close` - 平仓
- `POST /binance/leverage` - 设置杠杆

### 其他

- `GET /binance/orders?symbol=BTCUSDT&limit=50` - 获取订单历史
- `GET /binance/price?symbol=BTCUSDT` - 获取价格

## 注意事项

1. 确保 API 密钥具有合约交易权限
2. 不要启用提现权限
3. 建议使用 IP 白名单
4. 测试时使用小额资金
