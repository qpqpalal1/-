import { create } from "zustand";
import type {
  SymbolDashboardState,
  SymbolKey,
  SystemStatusMessage,
  WsMessage,
} from "../../shared/market";
import { SYMBOLS } from "../../shared/market";

interface MarketStoreState {
  selectedSymbol: SymbolKey;
  dashboard: Partial<Record<SymbolKey, SymbolDashboardState>>;
  connected: boolean;
  sourceMode: "live" | "mock";
  lastMessageAt?: number;
  systemStatus?: SystemStatusMessage["payload"];
  socket?: WebSocket;
  error?: string;
  connect: () => void;
  disconnect: () => void;
  setSelectedSymbol: (symbol: SymbolKey) => void;
}

function mergeDashboard(
  current: Partial<Record<SymbolKey, SymbolDashboardState>>,
  symbol: SymbolKey,
  updater: (state: SymbolDashboardState) => SymbolDashboardState,
) {
  const existing = current[symbol];
  if (!existing) return current;
  return {
    ...current,
    [symbol]: updater(existing),
  };
}

export const useMarketStore = create<MarketStoreState>((set, get) => ({
  selectedSymbol: SYMBOLS[0],
  dashboard: {},
  connected: false,
  sourceMode: "mock",
  connect: () => {
    const currentSocket = get().socket;
    if (currentSocket && currentSocket.readyState <= 1) return;

    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const socket = new WebSocket(`${protocol}://${window.location.host}/ws`);

    socket.onopen = () => {
      set({ connected: true, error: undefined, socket });
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data) as WsMessage;

      set((state) => {
        if (message.type === "bootstrap") {
          const nextDashboard = message.payload.reduce<Partial<Record<SymbolKey, SymbolDashboardState>>>(
            (acc, item) => {
              acc[item.snapshot.symbol] = item;
              return acc;
            },
            {},
          );

          return {
            dashboard: nextDashboard,
            sourceMode: message.payload[0]?.snapshot.sourceMode ?? state.sourceMode,
            lastMessageAt: Date.now(),
          };
        }

        if (message.type === "system_status") {
          return {
            systemStatus: message.payload,
            sourceMode: message.payload.sourceMode,
            lastMessageAt: Date.now(),
          };
        }

        if (!("symbol" in message)) {
          return {
            lastMessageAt: Date.now(),
          };
        }

        if (message.type === "ticker_update") {
          return {
            dashboard: mergeDashboard(state.dashboard, message.symbol, (item) => ({
              ...item,
              snapshot: message.payload,
            })),
            sourceMode: message.payload.sourceMode,
            lastMessageAt: Date.now(),
          };
        }

        if (message.type === "trade_flow") {
          return {
            dashboard: mergeDashboard(state.dashboard, message.symbol, (item) => ({
              ...item,
              recentTrades: [message.payload, ...item.recentTrades].slice(0, 36),
            })),
            lastMessageAt: Date.now(),
          };
        }

        if (message.type === "signal_alert") {
          return {
            dashboard: mergeDashboard(state.dashboard, message.symbol, (item) => ({
              ...item,
              recentSignals: [message.payload, ...item.recentSignals].slice(0, 16),
            })),
            lastMessageAt: Date.now(),
          };
        }

        if (message.type === "recommendation") {
          return {
            dashboard: mergeDashboard(state.dashboard, message.symbol, (item) => ({
              ...item,
              recommendationDetail: message.payload,
              snapshot: {
                ...item.snapshot,
                recommendation: message.payload.bias,
                confidence: message.payload.confidence,
              },
            })),
            lastMessageAt: Date.now(),
          };
        }

        return state;
      });
    };

    socket.onclose = () => {
      set({ connected: false, socket: undefined });
      window.setTimeout(() => {
        if (!get().connected) get().connect();
      }, 1500);
    };

    socket.onerror = () => {
      set({
        error: "WebSocket 连接失败，正在尝试重连。",
      });
    };

    set({ socket });
  },
  disconnect: () => {
    const socket = get().socket;
    if (socket) socket.close();
    set({ connected: false, socket: undefined });
  },
  setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),
}));
