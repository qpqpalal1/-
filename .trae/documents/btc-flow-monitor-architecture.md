## 1. 架构设计
```mermaid
flowchart LR
    A["交易所 WebSocket / REST"] --> B["数据接入层"]
    B --> C["标准化与缓存层"]
    C --> D["实时分析引擎"]
    D --> E["信号与建议服务"]
    E --> F["WebSocket 推送网关"]
    F --> G["React Web 前端"]
    C --> H["时序存储 / 内存窗口"]
    D --> H
```

## 2. 技术描述
- 前端：React 18 + TypeScript + Vite + Tailwind CSS + Recharts。
- 初始化工具：Vite。
- 后端：Node.js + Express 4 + `ws`，负责统一对外 WebSocket 推送与配置接口。
- 数据处理：内存滑动窗口 + 轻量缓存，优先保证低延迟；如后续需要回溯可接入 TimescaleDB 或 ClickHouse。
- 外部服务：交易所实时行情 WebSocket 与必要的 REST 快照接口，优先接入 Binance，架构上预留 OKX、Bybit 扩展点。

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| / | 实时总览仪表盘，展示四个币种的核心状态与事件摘要 |
| /flow | 订单流分析页，展示逐笔成交、盘口失衡与异常行为检测 |
| /advice | 策略建议页，展示多因子评分、建议解释和订阅配置 |

## 4. API 定义
### 4.1 REST 接口
```ts
type SymbolKey = "BTCUSDT" | "ETHUSDT" | "SOLUSDT" | "AAVEUSDT";

interface SnapshotResponse {
  symbol: SymbolKey;
  price: number;
  change24h: number;
  volume24h: number;
  buySellRatio1m: number;
  volumeSpikeScore: number;
  orderBookImbalance: number;
  icebergScore: number;
  marketMakerBias: "long" | "short" | "neutral";
  recommendation: "偏多" | "偏空" | "观望";
  confidence: number;
  updatedAt: string;
}

interface SubscriptionConfig {
  symbols: SymbolKey[];
  minConfidence: number;
  enabledSignals: Array<"volume_spike" | "iceberg" | "sweep" | "market_maker_bias" | "recommendation">;
}
```

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/snapshot/:symbol | 获取单个币种当前聚合快照 |
| GET | /api/history/:symbol | 获取短周期历史序列，用于图表初始化 |
| POST | /api/subscription | 保存推送订阅配置 |

### 4.2 WebSocket 消息
```ts
type WsMessage =
  | TickerUpdateMessage
  | TradeFlowMessage
  | SignalAlertMessage
  | RecommendationMessage
  | SystemStatusMessage;

interface TickerUpdateMessage {
  type: "ticker_update";
  symbol: SymbolKey;
  payload: {
    price: number;
    volume1m: number;
    volume5m: number;
    buySellRatio: number;
    orderBookImbalance: number;
    ts: number;
  };
}

interface TradeFlowMessage {
  type: "trade_flow";
  symbol: SymbolKey;
  payload: {
    side: "buy" | "sell";
    price: number;
    quantity: number;
    isAggressive: boolean;
    bucketDelta: number;
    ts: number;
  };
}

interface SignalAlertMessage {
  type: "signal_alert";
  symbol: SymbolKey;
  payload: {
    signal:
      | "volume_spike"
      | "iceberg_suspected"
      | "bid_sweep"
      | "ask_sweep"
      | "market_maker_long_bias"
      | "market_maker_short_bias";
    score: number;
    summary: string;
    details: string[];
    ts: number;
  };
}

interface RecommendationMessage {
  type: "recommendation";
  symbol: SymbolKey;
  payload: {
    bias: "偏多" | "偏空" | "观望";
    confidence: number;
    reasons: string[];
    invalidation: string;
    riskNote: string;
    ts: number;
  };
}

interface SystemStatusMessage {
  type: "system_status";
  payload: {
    latencyMs: number;
    connectedExchanges: string[];
    droppedMessages: number;
    ts: number;
  };
}
```

## 5. 服务端架构图
```mermaid
flowchart TD
    A["ExchangeConnector"] --> B["MarketDataService"]
    B --> C["NormalizationService"]
    C --> D["AnalyticsEngine"]
    D --> E["SignalService"]
    E --> F["RecommendationService"]
    F --> G["WebSocketGateway"]
    B --> H["SnapshotController"]
```

## 6. 数据模型
### 6.1 数据模型定义
```mermaid
erDiagram
    SYMBOL_SNAPSHOT {
        string symbol
        float price
        float volume_1m
        float volume_5m
        float buy_sell_ratio
        float order_book_imbalance
        float iceberg_score
        string market_maker_bias
        string recommendation
        float confidence
        datetime updated_at
    }

    SIGNAL_EVENT {
        string id
        string symbol
        string signal_type
        float score
        string summary
        datetime created_at
    }

    TRADE_BUCKET {
        string symbol
        datetime bucket_time
        float aggressive_buy_volume
        float aggressive_sell_volume
        int trade_count
        float sweep_score
    }

    SYMBOL_SNAPSHOT ||--o{ SIGNAL_EVENT : "generates"
    SYMBOL_SNAPSHOT ||--o{ TRADE_BUCKET : "aggregates"
```

### 6.2 数据定义说明
- `SYMBOL_SNAPSHOT` 保存每个币种的当前分析快照，可缓存在内存并按秒更新。
- `SIGNAL_EVENT` 保存推送事件，供前端事件流和后续告警系统使用。
- `TRADE_BUCKET` 保存按秒或按 5 秒聚合的成交量与主动买卖数据，用于计算量能变化和扫单特征。

## 7. 分析引擎设计
- 成交量异常检测：计算 `1m / 5m / 15m` 成交量与历史滑动均值、标准差的偏离，产出 `volumeSpikeScore`。
- 主动买卖强度：基于逐笔成交方向累计主动买量和主动卖量，生成短周期 `buySellRatio`。
- 盘口失衡：读取最优档或前五档买卖盘数量，计算 `orderBookImbalance`，评估是否一侧流动性显著不足。
- 冰山订单识别：观察同价位高频成交、盘口在被吃掉后快速补量、真实成交远大于可见挂单等模式，输出疑似评分而非绝对判断。
- 扫货/砸盘识别：识别短时间内连续主动买单上穿多档卖盘或主动卖单击穿多档买盘的事件，并结合价格响应评估是否有效推进。
- 做市商偏向分析：结合双边挂单回补速度、报价中心偏移、主动成交吸收效果与净库存压力，给出 `long`、`short` 或 `neutral` 偏向。
- 建议生成：将量能、订单流、盘口、异常事件和波动率输入评分模型，输出 `偏多 / 偏空 / 观望` 与置信度、失效条件、风险提示。

## 8. 实施原则
- 第一阶段使用模拟数据与可替换的数据接入适配器，先完成前后端联调和实时体验。
- 第二阶段接入真实交易所 WebSocket，并对消息节流、重连、异常恢复和延迟监控做完整处理。
- 所有“冰山订单”“做市商做多/做空”判断均以“疑似”表达，前端必须展示依据和置信度，避免误导为确定性结论。
- 系统默认只提供研究与辅助建议，不直接自动下单。
