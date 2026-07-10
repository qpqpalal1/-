import cors from "cors";
import dotenv from "dotenv";
import express, { type NextFunction, type Request, type Response } from "express";
import { marketDataService } from "./services/runtime.js";
import { isSymbolKey } from "./utils/symbols.js";

dotenv.config();

const app: express.Application = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

app.get("/api/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "ok",
  });
});

app.get("/api/market/overview", (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: marketDataService.getAllStates(),
  });
});

app.get("/api/market/snapshot/:symbol", (req: Request, res: Response) => {
  const { symbol } = req.params;
  if (!isSymbolKey(symbol)) {
    res.status(400).json({
      success: false,
      error: "Unsupported symbol",
    });
    return;
  }

  res.json({
    success: true,
    data: marketDataService.getState(symbol),
  });
});

app.get("/api/market/history/:symbol", (req: Request, res: Response) => {
  const { symbol } = req.params;
  if (!isSymbolKey(symbol)) {
    res.status(400).json({
      success: false,
      error: "Unsupported symbol",
    });
    return;
  }

  const state = marketDataService.getState(symbol);
  res.json({
    success: true,
    data: {
      recentBuckets: state.recentBuckets,
      recentSignals: state.recentSignals,
      recentTrades: state.recentTrades,
      recommendationDetail: state.recommendationDetail,
    },
  });
});

app.post("/api/subscription", (req: Request, res: Response) => {
  res.json({
    success: true,
    data: {
      saved: true,
      config: req.body,
      message: "当前版本保存到内存，后续可扩展为数据库持久化。",
    },
  });
});

app.use((error: Error, _req: Request, res: Response, next: NextFunction) => {
  void next;
  res.status(500).json({
    success: false,
    error: error.message || "Server internal error",
  });
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "API not found",
  });
});

export default app;
