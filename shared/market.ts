export const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "AAVEUSDT"] as const;

export type SymbolKey = (typeof SYMBOLS)[number];

export type RecommendationBias = "偏多" | "偏空" | "观望";
export type MarketMakerBias = "long" | "short" | "neutral";

export interface LevelSnapshot {
  bidPrice: number;
  askPrice: number;
  bidQty: number;
  askQty: number;
}

export interface TradeTick {
  symbol: SymbolKey;
  price: number;
  quantity: number;
  side: "buy" | "sell";
  ts: number;
}

export interface TradeBucket {
  ts: number;
  buyVolume: number;
  sellVolume: number;
  totalVolume: number;
  averagePrice: number;
}

export interface SignalEvent {
  id: string;
  symbol: SymbolKey;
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
}

export interface RecommendationSnapshot {
  bias: RecommendationBias;
  confidence: number;
  reasons: string[];
  invalidation: string;
  riskNote: string;
  ts: number;
}

export interface SymbolSnapshot {
  symbol: SymbolKey;
  price: number;
  change24h: number;
  volume24h: number;
  volume1m: number;
  volume5m: number;
  buySellRatio1m: number;
  volumeSpikeScore: number;
  orderBookImbalance: number;
  icebergScore: number;
  sweepScore: number;
  marketMakerBias: MarketMakerBias;
  recommendation: RecommendationBias;
  confidence: number;
  lastSignalSummary: string;
  updatedAt: string;
  sourceMode: "live" | "mock";
  topLevel: LevelSnapshot;
}

export interface SymbolDashboardState {
  snapshot: SymbolSnapshot;
  recentTrades: TradeTick[];
  recentBuckets: TradeBucket[];
  recentSignals: SignalEvent[];
  recommendationDetail: RecommendationSnapshot;
}

export interface TickerUpdateMessage {
  type: "ticker_update";
  symbol: SymbolKey;
  payload: SymbolSnapshot;
}

export interface TradeFlowMessage {
  type: "trade_flow";
  symbol: SymbolKey;
  payload: TradeTick;
}

export interface SignalAlertMessage {
  type: "signal_alert";
  symbol: SymbolKey;
  payload: SignalEvent;
}

export interface RecommendationMessage {
  type: "recommendation";
  symbol: SymbolKey;
  payload: RecommendationSnapshot;
}

export interface BootstrapMessage {
  type: "bootstrap";
  payload: SymbolDashboardState[];
}

export interface SystemStatusMessage {
  type: "system_status";
  payload: {
    latencyMs: number;
    connectedExchanges: string[];
    droppedMessages: number;
    sourceMode: "live" | "mock";
    ts: number;
  };
}

export type WsMessage =
  | BootstrapMessage
  | TickerUpdateMessage
  | TradeFlowMessage
  | SignalAlertMessage
  | RecommendationMessage
  | SystemStatusMessage;
