import { randomUUID } from "node:crypto";
import {
  SYMBOLS,
  type RecommendationSnapshot,
  type SignalEvent,
  type SymbolDashboardState,
  type SymbolKey,
  type SymbolSnapshot,
  type TradeBucket,
  type TradeTick,
} from "../../shared/market.js";

type Subscriber = (message: {
  kind: "trade" | "snapshot" | "signal" | "recommendation" | "system";
  symbol?: SymbolKey;
  payload: unknown;
}) => void;

interface InternalSymbolState {
  symbol: SymbolKey;
  basePrice: number;
  price: number;
  previousPrice: number;
  volume24h: number;
  recentTrades: TradeTick[];
  recentBuckets: TradeBucket[];
  recentSignals: SignalEvent[];
  topBidQty: number;
  topAskQty: number;
  lastRecommendation: RecommendationSnapshot;
  lastSnapshot: SymbolSnapshot;
}

const BASE_PRICES: Record<SymbolKey, number> = {
  BTCUSDT: 108420,
  ETHUSDT: 5920,
  SOLUSDT: 246,
  AAVEUSDT: 418,
};

const SIGNAL_LABELS: Record<SignalEvent["signal"], string> = {
  volume_spike: "量能放大",
  iceberg_suspected: "疑似冰山订单",
  bid_sweep: "主动扫卖盘",
  ask_sweep: "主动砸买盘",
  market_maker_long_bias: "疑似做市偏多",
  market_maker_short_bias: "疑似做市偏空",
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function toFixedNumber(value: number, digits = 2) {
  return Number(value.toFixed(digits));
}

function sumVolume(trades: TradeTick[], predicate?: (trade: TradeTick) => boolean) {
  return trades.reduce((acc, trade) => {
    if (!predicate || predicate(trade)) {
      return acc + trade.quantity;
    }
    return acc;
  }, 0);
}

function buildRecommendation(
  snapshot: SymbolSnapshot,
  latestSignal: SignalEvent | undefined,
): RecommendationSnapshot {
  const directionalScore =
    snapshot.buySellRatio1m * 28 +
    snapshot.orderBookImbalance * 24 +
    snapshot.volumeSpikeScore * 0.24 +
    (snapshot.marketMakerBias === "long" ? 12 : snapshot.marketMakerBias === "short" ? -12 : 0) +
    snapshot.sweepScore * 10;

  let bias: RecommendationSnapshot["bias"] = "观望";
  if (directionalScore > 18) bias = "偏多";
  if (directionalScore < -18) bias = "偏空";

  const confidence = clamp(Math.abs(directionalScore) * 2.1 + snapshot.icebergScore * 12, 18, 96);
  const reasons = [
    `近 1 分钟主动买卖比为 ${snapshot.buySellRatio1m.toFixed(2)}，显示短线${snapshot.buySellRatio1m >= 1 ? "买方" : "卖方"}更强。`,
    `盘口失衡值为 ${snapshot.orderBookImbalance.toFixed(2)}，说明挂单重心${snapshot.orderBookImbalance >= 0 ? "偏向买盘" : "偏向卖盘"}。`,
    `量能脉冲分数为 ${snapshot.volumeSpikeScore.toFixed(1)}，代表当前成交活跃度${snapshot.volumeSpikeScore >= 70 ? "明显高于常态" : "处于中性区间"}。`,
  ];

  if (latestSignal) {
    reasons.push(`最新异常事件为“${SIGNAL_LABELS[latestSignal.signal]}”，评分 ${latestSignal.score.toFixed(0)}。`);
  }

  const invalidation =
    bias === "偏多"
      ? "若主动买卖比快速跌破 0.9 且盘口重新转空，则本轮偏多判断失效。"
      : bias === "偏空"
        ? "若主动卖压减弱且盘口失衡回到正值，则本轮偏空判断失效。"
        : "若量能脉冲与扫单事件同步放大，则观望状态可能结束。";

  const riskNote =
    snapshot.symbol === "AAVEUSDT" || snapshot.symbol === "SOLUSDT"
      ? "该币种在突发波动时滑点风险更高，建议缩小仓位并避免追单。"
      : "高波动阶段需结合止损纪律，不建议把单一信号视为确定性方向。";

  return {
    bias,
    confidence: toFixedNumber(confidence, 1),
    reasons,
    invalidation,
    riskNote,
    ts: Date.now(),
  };
}

function createInitialState(symbol: SymbolKey): InternalSymbolState {
  const basePrice = BASE_PRICES[symbol];
  const initialSnapshot: SymbolSnapshot = {
    symbol,
    price: basePrice,
    change24h: 0,
    volume24h: basePrice * 230,
    volume1m: 0,
    volume5m: 0,
    buySellRatio1m: 1,
    volumeSpikeScore: 24,
    orderBookImbalance: 0,
    icebergScore: 12,
    sweepScore: 0,
    marketMakerBias: "neutral",
    recommendation: "观望",
    confidence: 24,
    lastSignalSummary: "等待实时数据",
    updatedAt: new Date().toISOString(),
    sourceMode: "mock",
    topLevel: {
      bidPrice: basePrice - basePrice * 0.0005,
      askPrice: basePrice + basePrice * 0.0005,
      bidQty: 100,
      askQty: 100,
    },
  };

  return {
    symbol,
    basePrice,
    price: basePrice,
    previousPrice: basePrice,
    volume24h: initialSnapshot.volume24h,
    recentTrades: [],
    recentBuckets: [],
    recentSignals: [],
    topBidQty: 100,
    topAskQty: 100,
    lastRecommendation: buildRecommendation(initialSnapshot, undefined),
    lastSnapshot: initialSnapshot,
  };
}

export class MarketDataService {
  private readonly states = new Map<SymbolKey, InternalSymbolState>();

  private readonly subscribers = new Set<Subscriber>();

  private tradeTimer?: NodeJS.Timeout;

  private systemTimer?: NodeJS.Timeout;

  private sourceMode: "live" | "mock" = "mock";

  constructor() {
    SYMBOLS.forEach((symbol) => this.states.set(symbol, createInitialState(symbol)));
  }

  start() {
    if (!this.tradeTimer) {
      this.tradeTimer = setInterval(() => this.tick(), 900);
    }
    if (!this.systemTimer) {
      this.systemTimer = setInterval(() => {
        this.publish({
          kind: "system",
          payload: {
            latencyMs: Math.round(18 + Math.random() * 35),
            connectedExchanges: ["Binance"],
            droppedMessages: 0,
            sourceMode: this.sourceMode,
            ts: Date.now(),
          },
        });
      }, 2000);
    }
  }

  stop() {
    if (this.tradeTimer) clearInterval(this.tradeTimer);
    if (this.systemTimer) clearInterval(this.systemTimer);
  }

  subscribe(subscriber: Subscriber) {
    this.subscribers.add(subscriber);
    return () => this.subscribers.delete(subscriber);
  }

  getAllStates(): SymbolDashboardState[] {
    return SYMBOLS.map((symbol) => this.getState(symbol));
  }

  getState(symbol: SymbolKey): SymbolDashboardState {
    const state = this.states.get(symbol);
    if (!state) {
      throw new Error(`Unknown symbol: ${symbol}`);
    }

    return {
      snapshot: state.lastSnapshot,
      recentTrades: [...state.recentTrades].slice(-36).reverse(),
      recentBuckets: [...state.recentBuckets].slice(-24),
      recentSignals: [...state.recentSignals].slice(-12).reverse(),
      recommendationDetail: state.lastRecommendation,
    };
  }

  private publish(message: {
    kind: "trade" | "snapshot" | "signal" | "recommendation" | "system";
    symbol?: SymbolKey;
    payload: unknown;
  }) {
    this.subscribers.forEach((subscriber) => subscriber(message));
  }

  private tick() {
    for (const symbol of SYMBOLS) {
      const state = this.states.get(symbol);
      if (!state) continue;

      const tradeCount = 1 + Math.floor(Math.random() * 4);
      for (let index = 0; index < tradeCount; index += 1) {
        const trade = this.generateTrade(state);
        state.recentTrades.push(trade);
        if (state.recentTrades.length > 240) state.recentTrades.shift();
        this.publish({ kind: "trade", symbol, payload: trade });
      }

      const snapshot = this.recomputeState(state);
      this.publish({ kind: "snapshot", symbol, payload: snapshot });
      this.publish({ kind: "recommendation", symbol, payload: state.lastRecommendation });
    }
  }

  private generateTrade(state: InternalSymbolState): TradeTick {
    const side: TradeTick["side"] = Math.random() > 0.49 ? "buy" : "sell";
    const drift =
      side === "buy"
        ? 0.0005 + Math.random() * 0.0024
        : -(0.0005 + Math.random() * 0.0024);

    const meanShift = Math.sin(Date.now() / 12000 + state.basePrice / 1000) * 0.0012;
    const newPrice = Math.max(state.basePrice * 0.3, state.price * (1 + drift + meanShift));

    const quantityBase = state.symbol === "BTCUSDT" ? 2.1 : state.symbol === "ETHUSDT" ? 16 : state.symbol === "SOLUSDT" ? 220 : 58;
    const quantity = quantityBase * (0.12 + Math.random() * 0.9);

    state.previousPrice = state.price;
    state.price = toFixedNumber(newPrice, state.symbol === "BTCUSDT" ? 2 : 3);
    state.volume24h += quantity * state.price;

    state.topBidQty = clamp(state.topBidQty + (side === "sell" ? -quantity * 0.2 : quantity * 0.08) + (Math.random() - 0.5) * 30, 40, 1600);
    state.topAskQty = clamp(state.topAskQty + (side === "buy" ? -quantity * 0.2 : quantity * 0.08) + (Math.random() - 0.5) * 30, 40, 1600);

    return {
      symbol: state.symbol,
      price: state.price,
      quantity: toFixedNumber(quantity, 3),
      side,
      ts: Date.now(),
    };
  }

  private recomputeState(state: InternalSymbolState): SymbolSnapshot {
    const now = Date.now();
    const oneMinuteTrades = state.recentTrades.filter((trade) => now - trade.ts <= 60_000);
    const fiveMinuteTrades = state.recentTrades.filter((trade) => now - trade.ts <= 300_000);
    const volume1m = sumVolume(oneMinuteTrades);
    const volume5m = sumVolume(fiveMinuteTrades);
    const buyVolume = sumVolume(oneMinuteTrades, (trade) => trade.side === "buy");
    const sellVolume = sumVolume(oneMinuteTrades, (trade) => trade.side === "sell");
    const buySellRatio1m = toFixedNumber((buyVolume + 1) / (sellVolume + 1), 2);

    const totalVolume1m = buyVolume + sellVolume;
    const totalVolume5m = volume5m || totalVolume1m;
    const baseline = totalVolume5m / 5 || 1;
    const volumeSpikeScore = clamp((totalVolume1m / baseline) * 35 + Math.random() * 10, 10, 100);

    const orderBookImbalance = toFixedNumber(
      (state.topBidQty - state.topAskQty) / Math.max(state.topBidQty + state.topAskQty, 1),
      2,
    );

    const repeatedBandTrades = oneMinuteTrades.filter(
      (trade) => Math.abs(trade.price - state.price) / state.price < 0.0012,
    ).length;
    const icebergScore = clamp(repeatedBandTrades * 3.8 + Math.abs(orderBookImbalance) * 30, 8, 98);

    const sweepScore = clamp(
      Math.abs(buyVolume - sellVolume) / Math.max(totalVolume1m, 1) * 100 +
        Math.abs(state.price - state.previousPrice) / Math.max(state.price, 1) * 16_000,
      4,
      100,
    );

    let marketMakerBias: SymbolSnapshot["marketMakerBias"] = "neutral";
    if (orderBookImbalance > 0.14 && buySellRatio1m > 1.08) marketMakerBias = "long";
    if (orderBookImbalance < -0.14 && buySellRatio1m < 0.92) marketMakerBias = "short";

    const signal = this.maybeEmitSignal(state, {
      volumeSpikeScore,
      icebergScore,
      buySellRatio1m,
      sweepScore,
      orderBookImbalance,
    });

    const snapshot: SymbolSnapshot = {
      symbol: state.symbol,
      price: state.price,
      change24h: toFixedNumber(((state.price - state.basePrice) / state.basePrice) * 100, 2),
      volume24h: toFixedNumber(state.volume24h, 0),
      volume1m: toFixedNumber(volume1m, 2),
      volume5m: toFixedNumber(volume5m, 2),
      buySellRatio1m,
      volumeSpikeScore: toFixedNumber(volumeSpikeScore, 1),
      orderBookImbalance,
      icebergScore: toFixedNumber(icebergScore, 1),
      sweepScore: toFixedNumber(sweepScore, 1),
      marketMakerBias,
      recommendation: "观望",
      confidence: 20,
      lastSignalSummary: signal?.summary ?? state.lastSnapshot.lastSignalSummary,
      updatedAt: new Date(now).toISOString(),
      sourceMode: this.sourceMode,
      topLevel: {
        bidPrice: toFixedNumber(state.price * 0.9993, 2),
        askPrice: toFixedNumber(state.price * 1.0007, 2),
        bidQty: toFixedNumber(state.topBidQty, 2),
        askQty: toFixedNumber(state.topAskQty, 2),
      },
    };

    state.lastRecommendation = buildRecommendation(snapshot, signal ?? state.recentSignals.at(-1));
    snapshot.recommendation = state.lastRecommendation.bias;
    snapshot.confidence = state.lastRecommendation.confidence;

    this.aggregateBucket(state, oneMinuteTrades);
    state.lastSnapshot = snapshot;
    return snapshot;
  }

  private aggregateBucket(state: InternalSymbolState, trades: TradeTick[]) {
    const now = Date.now();
    const bucketTs = now - (now % 5000);
    const buyVolume = sumVolume(trades, (trade) => trade.side === "buy");
    const sellVolume = sumVolume(trades, (trade) => trade.side === "sell");
    const totalVolume = buyVolume + sellVolume;
    const averagePrice =
      trades.reduce((acc, trade) => acc + trade.price, 0) / Math.max(trades.length, 1);

    const bucket: TradeBucket = {
      ts: bucketTs,
      buyVolume: toFixedNumber(buyVolume, 2),
      sellVolume: toFixedNumber(sellVolume, 2),
      totalVolume: toFixedNumber(totalVolume, 2),
      averagePrice: toFixedNumber(averagePrice || state.price, 2),
    };

    const previous = state.recentBuckets.at(-1);
    if (previous?.ts === bucketTs) {
      state.recentBuckets[state.recentBuckets.length - 1] = bucket;
    } else {
      state.recentBuckets.push(bucket);
      if (state.recentBuckets.length > 48) state.recentBuckets.shift();
    }
  }

  private maybeEmitSignal(
    state: InternalSymbolState,
    metrics: {
      volumeSpikeScore: number;
      icebergScore: number;
      buySellRatio1m: number;
      sweepScore: number;
      orderBookImbalance: number;
    },
  ) {
    let signalType: SignalEvent["signal"] | undefined;
    let score = 0;
    const details: string[] = [];

    if (metrics.icebergScore > 72 && Math.random() > 0.55) {
      signalType = "iceberg_suspected";
      score = metrics.icebergScore;
      details.push("同价位附近连续成交次数上升。");
      details.push("顶部盘口在被成交后出现回补迹象。");
    } else if (metrics.sweepScore > 66 && metrics.buySellRatio1m > 1.14) {
      signalType = "bid_sweep";
      score = metrics.sweepScore;
      details.push("短时间内主动买单明显强于主动卖单。");
      details.push("价格上移并伴随卖盘流动性被快速吃掉。");
    } else if (metrics.sweepScore > 66 && metrics.buySellRatio1m < 0.88) {
      signalType = "ask_sweep";
      score = metrics.sweepScore;
      details.push("短时间内主动卖压显著增强。");
      details.push("买盘承接减弱，价格回撤速度加快。");
    } else if (metrics.orderBookImbalance > 0.15 && metrics.buySellRatio1m > 1.06) {
      signalType = "market_maker_long_bias";
      score = 58 + metrics.orderBookImbalance * 100;
      details.push("买盘挂单回补速度快于卖盘。");
      details.push("主动买量与盘口重心同向增强。");
    } else if (metrics.orderBookImbalance < -0.15 && metrics.buySellRatio1m < 0.94) {
      signalType = "market_maker_short_bias";
      score = 58 + Math.abs(metrics.orderBookImbalance) * 100;
      details.push("卖盘挂单压力更强。");
      details.push("主动卖单占优且盘口偏空。");
    } else if (metrics.volumeSpikeScore > 74) {
      signalType = "volume_spike";
      score = metrics.volumeSpikeScore;
      details.push("近 1 分钟成交显著高于短周期均值。");
      details.push("量能放大但方向仍需结合主动买卖比确认。");
    }

    if (!signalType) return undefined;

    const signal: SignalEvent = {
      id: randomUUID(),
      symbol: state.symbol,
      signal: signalType,
      score: toFixedNumber(score, 1),
      summary: `${SIGNAL_LABELS[signalType]}，评分 ${toFixedNumber(score, 0)}`,
      details,
      ts: Date.now(),
    };

    const latest = state.recentSignals.at(-1);
    if (latest && latest.signal === signal.signal && Date.now() - latest.ts < 8000) {
      return undefined;
    }

    state.recentSignals.push(signal);
    if (state.recentSignals.length > 36) state.recentSignals.shift();
    this.publish({ kind: "signal", symbol: state.symbol, payload: signal });
    return signal;
  }
}
