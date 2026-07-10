import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { MarketDataService } from "./marketData.js";
import type {
  BootstrapMessage,
  RecommendationMessage,
  SignalAlertMessage,
  SystemStatusMessage,
  TickerUpdateMessage,
  TradeFlowMessage,
  WsMessage,
} from "../../shared/market.js";

export const marketDataService = new MarketDataService();

function safeSend(socket: WebSocket, message: WsMessage) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(message));
  }
}

export function attachMarketSocket(server: Server) {
  const socketServer = new WebSocketServer({ server, path: "/ws" });

  socketServer.on("connection", (socket) => {
    const bootstrap: BootstrapMessage = {
      type: "bootstrap",
      payload: marketDataService.getAllStates(),
    };
    safeSend(socket, bootstrap);
  });

  marketDataService.subscribe((message) => {
    const payload = (() => {
      if (message.kind === "trade" && message.symbol) {
        return {
          type: "trade_flow",
          symbol: message.symbol,
          payload: message.payload,
        } as TradeFlowMessage;
      }
      if (message.kind === "snapshot" && message.symbol) {
        return {
          type: "ticker_update",
          symbol: message.symbol,
          payload: message.payload,
        } as TickerUpdateMessage;
      }
      if (message.kind === "signal" && message.symbol) {
        return {
          type: "signal_alert",
          symbol: message.symbol,
          payload: message.payload,
        } as SignalAlertMessage;
      }
      if (message.kind === "recommendation" && message.symbol) {
        return {
          type: "recommendation",
          symbol: message.symbol,
          payload: message.payload,
        } as RecommendationMessage;
      }
      return {
        type: "system_status",
        payload: message.payload,
      } as SystemStatusMessage;
    })();

    socketServer.clients.forEach((client) => safeSend(client, payload));
  });

  marketDataService.start();
  return socketServer;
}
