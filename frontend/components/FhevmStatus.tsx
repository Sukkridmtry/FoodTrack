"use client";

import { useEffect, useMemo } from "react";
import { useChainId } from "wagmi";
import { useFhevm } from "@/fhevm/useFhevm";

function Pill({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold border ${color}`}
    >
      {children}
    </span>
  );
}

export function FhevmStatus() {
  const chainId = useChainId();
  const provider = useMemo(() => (typeof window !== "undefined" ? window.ethereum : undefined), []);

  const { status, error } = useFhevm({ provider, chainId, enabled: true });

  // Map status to styles and text
  const content = (() => {
    switch (status) {
      case "ready":
        return (
          <Pill color="bg-emerald-500/15 text-emerald-300 border-emerald-400/30">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            FHEVM: ready
          </Pill>
        );
      case "loading":
        return (
          <Pill color="bg-yellow-500/15 text-yellow-300 border-yellow-400/30">
            <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
            FHEVM: loading
          </Pill>
        );
      case "error":
        return (
          <Pill color="bg-red-500/15 text-red-300 border-red-400/30">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            FHEVM: error
          </Pill>
        );
      default:
        return (
          <Pill color="bg-slate-500/15 text-slate-300 border-slate-400/30">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            FHEVM: idle
          </Pill>
        );
    }
  })();

  return (
    <div className="flex items-center gap-2">
      {content}
      {/* 可选显示错误信息 */}
      {status === "error" && error && (
        <span className="text-xs text-red-300/80">{String(error.message || error)}</span>
      )}
    </div>
  );
}


