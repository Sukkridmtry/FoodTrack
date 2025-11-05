"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ethers } from "ethers";
import { useAccount, useChainId } from "wagmi";
import { FoodTrackFHEABI } from "@/abi/FoodTrackFHEABI";
import { FoodTrackFHEAddresses } from "@/abi/FoodTrackFHEAddresses";
import { useFhevm } from "@/fhevm/useFhevm";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";

export function QueryPanel() {
  const [batchId, setBatchId] = useState("");
  const [loading, setLoading] = useState(false);
  const [food, setFood] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [decrypted, setDecrypted] = useState<any>({});
  const [message, setMessage] = useState<string>("");
  const [decrypting, setDecrypting] = useState<boolean>(false);
  const chainId = useChainId();
  const { isConnected } = useAccount();
  const { instance, status: fheStatus } = useFhevm({ provider: typeof window !== "undefined" ? (window as any).ethereum : undefined, chainId, enabled: true });

  const onQuery = async () => {
    setLoading(true);
    setMessage("");
    try {
      const entry = (FoodTrackFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) {
        setMessage("未找到当前网络的合约地址，请先部署并生成 ABI");
        setFood(null);
        setHistory([]);
        return;
      }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const contract = new ethers.Contract(entry.address, (FoodTrackFHEABI as any).abi, provider);
      const result = await contract.getFoodInfo(batchId);
      const item = result[0];
      const records = result[1];
      if (!item || !item.exists) {
        setMessage("未找到该批次号的记录");
        setFood(null);
        setHistory([]);
        return;
      }
      setFood({
        name: item.name,
        origin: item.origin,
        producer: item.producer,
        batchId: item.batchId,
        harvestDate: Number(item.harvestDate),
        metaURI: item.metaURI,
        qualityScore: String(item.remarkPtr), // euint handle bytes32
      });
      setHistory(
        (records as any[]).map((r) => ({
          handler: r.handler,
          action: r.action,
          location: r.location,
          timestamp: Number(r.timestamp),
          remark: r.remarkHash,
          hasEncrypted: !!r.latEnc && !!r.lonEnc && String(r.latEnc) !== "0x" && String(r.lonEnc) !== "0x",
          latHandle: String((r as any).latEnc || "0x"),
          lonHandle: String((r as any).lonEnc || "0x"),
        }))
      );
    } catch (e: any) {
      setMessage(e?.reason || e?.message || String(e));
      setFood(null);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const onDecrypt = async () => {
    setMessage("");
    setDecrypting(true);
    if (!isConnected) { setMessage("请先连接钱包"); return; }
    if (!instance) { setMessage("FHEVM 未就绪"); return; }
    try {
      const entry = (FoodTrackFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) { setMessage("未找到合约地址"); return; }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const sig = await FhevmDecryptionSignature.create(instance, [entry.address], signer);
      const handle = String(food.qualityScore);
      const targets: any[] = [{ handle, contractAddress: entry.address }];
      (history as any[]).forEach((h) => {
        if (h.latHandle && h.latHandle !== "0x") targets.push({ handle: String(h.latHandle), contractAddress: entry.address });
        if (h.lonHandle && h.lonHandle !== "0x") targets.push({ handle: String(h.lonHandle), contractAddress: entry.address });
      });

      const res = await (instance as any).userDecrypt(
        targets,
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );
      const raw = res[handle];
      const value = typeof raw === "bigint" ? Number(raw) : Number(raw ?? 0);
      const SCALE = 1_000_000;
      const nextHistory = (history as any[]).map((h) => {
        const latRaw = h.latHandle ? res[String(h.latHandle)] : undefined;
        const lonRaw = h.lonHandle ? res[String(h.lonHandle)] : undefined;
        const toNum = (v: any) => (typeof v === "bigint" ? Number(v) : Number(v ?? 0));
        const lat = latRaw !== undefined ? toNum(latRaw) / SCALE : undefined;
        const lon = lonRaw !== undefined ? toNum(lonRaw) / SCALE : undefined;
        return { ...h, lat, lon };
      });
      setHistory(nextHistory);
      setDecrypted({ qualityScore: value });
      setMessage("");
    } catch (e: any) {
      setMessage(e?.message || String(e));
    } finally {
      setDecrypting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="section-title mb-6">🔍 溯源查询</div>

      {/* Search */}
      <div className="card p-6">
        <div className="flex gap-3">
          <input
            className="input flex-1"
            placeholder="输入批次号或扫码"
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
          />
          <button className="btn-primary px-8" onClick={onQuery} disabled={loading}>
            {loading ? "⏳" : "🔍 查询"}
          </button>
        </div>
        {message && <div className="mt-3 text-sm text-yellow-300/80">{message}</div>}
      </div>

      <AnimatePresence>
        {food && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Basic Info Card */}
            <div className="card-highlight p-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">🍅</span>
                  <div>
                    <div className="text-3xl font-black text-emerald-300">{food.name}</div>
                    <div className="text-sm text-emerald-400/70 mt-1">批次: {food.batchId}</div>
                  </div>
                </div>
                <div className="badge text-base px-4 py-2">✅ 已验证</div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <div className="text-xs text-emerald-400/70 mb-1">产地</div>
                  <div className="text-lg font-bold text-emerald-200">{food.origin}</div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <div className="text-xs text-emerald-400/70 mb-1">生产者</div>
                  <div className="text-lg font-bold text-emerald-200 font-mono">{food.producer}</div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <div className="text-xs text-emerald-400/70 mb-1">采收时间</div>
                  <div className="text-lg font-bold text-emerald-200">
                    {new Date(food.harvestDate * 1000).toLocaleString('zh-CN')}
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/20">
                  <div className="text-xs text-emerald-400/70 mb-1">质量评分（加密）</div>
                  <div className="text-sm font-mono text-emerald-300 break-all">{food.qualityScore}</div>
                </div>
              </div>

              <div className="mt-6 space-y-2">
                <button className="btn-secondary w-full disabled:opacity-50" onClick={onDecrypt} disabled={decrypting}>
                  {decrypting ? "⏳ 解密中..." : "🔓 授权并解密敏感数据"}
                </button>
                {message && (
                  <div className="text-sm text-yellow-300/80">{message}</div>
                )}
              </div>

              {Object.keys(decrypted).length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-4 p-6 rounded-2xl bg-gradient-to-br from-emerald-600/20 to-green-600/10 border-2 border-emerald-400/40"
                >
                  <div className="font-bold text-emerald-300 mb-3 flex items-center gap-2">
                    <span>🔓</span>
                    <span>已解密数据</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-emerald-400/70">质量评分:</span>
                      <span className="font-bold text-2xl text-emerald-300">{decrypted.qualityScore} / 100</span>
                    </div>
                    {decrypted.lat && (
                      <div className="flex justify-between">
                        <span className="text-emerald-400/70">坐标:</span>
                        <span className="font-mono text-emerald-300">{decrypted.lat}, {decrypted.lon}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </div>

            {/* Timeline */}
            <div className="card p-8">
              <div className="flex items-center gap-3 mb-8">
                <span className="text-3xl">📜</span>
                <div className="text-2xl font-bold text-emerald-300">流转时间轴</div>
              </div>

              <div className="space-y-1">
                {history.map((item, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="timeline-item"
                  >
                    <div className={idx === history.length - 1 ? "timeline-dot-pulse" : "timeline-dot"} />
                    <div className="p-5 rounded-2xl bg-emerald-950/40 border border-emerald-500/20 hover:bg-emerald-900/50 transition-all">
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-bold text-lg text-emerald-300">{item.action}</div>
                        <div className="badge">{new Date(item.timestamp * 1000).toLocaleDateString('zh-CN')}</div>
                      </div>
                      <div className="text-sm text-emerald-100/70 space-y-1">
                        <div>📍 {item.location}</div>
                        <div>👤 {item.handler}</div>
                        {item.remark && <div>💬 {item.remark}</div>}
                        {item.hasEncrypted && (
                          <div className="mt-2 text-xs text-emerald-400/60">
                            🔐 包含加密坐标信息
                            {item.lat !== undefined && item.lon !== undefined && (
                              <div className="mt-1 text-emerald-300 font-mono">({item.lat.toFixed(6)}, {item.lon.toFixed(6)})</div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
