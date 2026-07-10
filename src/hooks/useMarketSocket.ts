import { useEffect } from "react";
import { useMarketStore } from "@/store/useMarketStore";

export function useMarketSocket() {
  const connect = useMarketStore((state) => state.connect);

  useEffect(() => {
    connect();
  }, [connect]);
}
