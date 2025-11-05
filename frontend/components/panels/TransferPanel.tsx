"use client";

import { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { motion } from "framer-motion";
import { ethers } from "ethers";
import { FoodTrackFHEABI } from "@/abi/FoodTrackFHEABI";
import { FoodTrackFHEAddresses } from "@/abi/FoodTrackFHEAddresses";
import { createFhevmInstance } from "@/fhevm/fhevm";

export function TransferPanel() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const [batchId, setBatchId] = useState("");
  const [action, setAction] = useState("运输");
  const [location, setLocation] = useState("");
  const [remark, setRemark] = useState("");
  const [actionCode, setActionCode] = useState(0);
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const actions = [
    { label: "🚚 运输", value: "运输", code: 0 },
    { label: "📦 仓储", value: "仓储", code: 1 },
    { label: "🏪 分销", value: "分销", code: 2 },
    { label: "🛒 零售", value: "零售", code: 3 }
  ];

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) { setMessage("请先连接钱包"); return; }
    setLoading(true);
    setMessage("提交链上交易: transferFood...");
    try {
      const entry = (FoodTrackFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) {
        setMessage("未找到当前网络的合约地址");
        setLoading(false);
        return;
      }

      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FoodTrackFHEABI as any).abi, signer);

      // 备注采用 keccak256(utf8) 作为哈希字符串；为空则传空串
      const remarkHash = remark ? ethers.id(remark) : "";

      let tx;
      const latNum = Number(lat);
      const lonNum = Number(lon);
      if (!Number.isNaN(latNum) && !Number.isNaN(lonNum) && lat !== "" && lon !== "") {
        // 存在经纬度 → 使用加密版本
        const instance = await createFhevmInstance((window as any).ethereum);
        const addr = await signer.getAddress();
        const input = (instance as any).createEncryptedInput(entry.address, addr);
        const SCALE = 1_000_000; // 小数放大
        input.add64(BigInt(Math.round(latNum * SCALE)));
        input.add64(BigInt(Math.round(lonNum * SCALE)));
        const enc = await input.encrypt();
        tx = await contract.transferFoodWithEnc(
          batchId,
          action,
          location,
          remarkHash,
          enc.handles[0],
          enc.inputProof,
          enc.handles[1],
          enc.inputProof
        );
      } else {
        // 仅公开字段
        tx = await contract.transferFood(batchId, action, location, remarkHash);
      }
      setMessage("等待交易确认: " + tx.hash);
      await tx.wait();
      setMessage("✅ 已追加流转记录");
    } catch (err: any) {
      setMessage("❌ 提交失败: " + (err?.reason || err?.message || String(err)));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="section-title mb-6">🚚 追加流转记录</div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="md:col-span-2 card p-8"
        >
          <form className="space-y-5" onSubmit={onSubmit}>
            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">批次号</label>
              <input
                className="input"
                placeholder="输入已存在的批次号"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">动作类型</label>
              <div className="grid grid-cols-2 gap-3">
                {actions.map((a) => (
                  <button
                    key={a.value}
                    type="button"
                    className={`py-3 px-4 rounded-xl font-semibold transition-all ${
                      action === a.value
                        ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg"
                        : "bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/60"
                    }`}
                    onClick={() => { setAction(a.value); setActionCode(a.code); }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">位置描述（公开）</label>
              <input
                className="input"
                placeholder="如: 上海浦东物流中心"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">备注（可选）</label>
              <textarea
                className="input"
                rows={3}
                placeholder="如: 冷链运输，温度 2-8°C"
                value={remark}
                onChange={(e) => setRemark(e.target.value)}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-emerald-300 mb-2">纬度（FHE 加密）</label>
                <input
                  className="input"
                  placeholder="如: 31.2304"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-emerald-300 mb-2">经度（FHE 加密）</label>
                <input
                  className="input"
                  placeholder="如: 121.4737"
                  value={lon}
                  onChange={(e) => setLon(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full text-lg py-4"
              disabled={loading || !isConnected}
            >
              {loading ? "⏳ 加密并上链中..." : "📝 提交记录"}
            </button>
          </form>

          {message && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-200 text-sm"
            >
              {message}
            </motion.div>
          )}
        </motion.div>

        {/* Info */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">🔐</span>
              <div className="font-bold text-emerald-300">加密保护</div>
            </div>
            <p className="text-sm text-emerald-100/80 leading-relaxed">
              精确经纬度坐标将通过 FHE 加密存储，防止敏感位置信息泄露，仅授权方可解密查看。
            </p>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">📍</span>
              <div className="font-bold text-emerald-300">位置建议</div>
            </div>
            <p className="text-sm text-emerald-100/80">
              公开位置描述填写粗略信息（如城市区域），精确坐标填入加密字段即可。
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
