import { render, screen } from "@testing-library/react";
import { RecommendationPanel } from "@/components/RecommendationPanel";
import type { RecommendationSnapshot, SymbolSnapshot } from "../../shared/market";

const snapshot: SymbolSnapshot = {
  symbol: "BTCUSDT",
  price: 109000,
  change24h: 2.41,
  volume24h: 234000000,
  volume1m: 152.3,
  volume5m: 522.8,
  buySellRatio1m: 1.25,
  volumeSpikeScore: 74,
  orderBookImbalance: 0.16,
  icebergScore: 58,
  sweepScore: 61,
  marketMakerBias: "long",
  recommendation: "偏多",
  confidence: 78,
  lastSignalSummary: "量能放大",
  updatedAt: new Date().toISOString(),
  sourceMode: "mock",
  topLevel: {
    bidPrice: 108990,
    askPrice: 109010,
    bidQty: 280,
    askQty: 210,
  },
};

const recommendation: RecommendationSnapshot = {
  bias: "偏多",
  confidence: 78,
  reasons: ["主动买量占优。", "盘口重心偏向买盘。"],
  invalidation: "主动买卖比跌回 0.9 以下时失效。",
  riskNote: "波动剧烈时避免追高。",
  ts: Date.now(),
};

describe("RecommendationPanel", () => {
  it("renders recommendation reasons and invalidation text", () => {
    render(<RecommendationPanel snapshot={snapshot} recommendation={recommendation} />);

    expect(screen.getByText("多因子建议引擎")).toBeInTheDocument();
    expect(screen.getByText("偏多")).toBeInTheDocument();
    expect(screen.getByText("主动买量占优。")).toBeInTheDocument();
    expect(screen.getByText("主动买卖比跌回 0.9 以下时失效。")).toBeInTheDocument();
  });
});
