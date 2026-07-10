import { createServer } from "node:http";
import app from "./app.js";
import { attachMarketSocket, marketDataService } from "./services/runtime.js";

const PORT = Number(process.env.PORT || 3001);
const server = createServer(app);
const socketServer = attachMarketSocket(server);

server.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
});

function shutdown(signal: string) {
  console.log(`${signal} signal received`);
  socketServer.close(() => {
    marketDataService.stop();
    server.close(() => {
      console.log("Server closed");
      process.exit(0);
    });
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export default app;
