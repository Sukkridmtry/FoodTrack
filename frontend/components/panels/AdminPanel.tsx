"use client";

import { useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { motion } from "framer-motion";
import { ethers } from "ethers";
import { FoodTrackFHEABI } from "@/abi/FoodTrackFHEABI";
import { FoodTrackFHEAddresses } from "@/abi/FoodTrackFHEAddresses";

export function AdminPanel() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const [addr, setAddr] = useState("");
  const [role, setRole] = useState("producer");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const roles = [
    { value: "producer", label: "🌱 生产者 (Producer)", desc: "可创建食材" },
    { value: "handler", label: "🚚 流转方 (Handler)", desc: "可追加流转记录" }
  ];

  const onGrant = async () => {
    if (!isConnected) { setMessage("请先连接钱包"); return; }
    setLoading(true);
    setMessage(`授权 ${addr} 为 ${role}...`);
    try {
      const entry = (FoodTrackFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) { setMessage("未找到合约地址"); setLoading(false); return; }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FoodTrackFHEABI as any).abi, signer);
      const roleHash = role === "producer" ? await contract.PRODUCER_ROLE() : await contract.HANDLER_ROLE();
      const tx = await contract.grantRole(roleHash, addr);
      setMessage("等待交易确认: " + tx.hash);
      await tx.wait();
      setMessage(`✅ 授权成功`);
    } catch (e: any) {
      setMessage(`❌ 失败: ${e?.reason || e?.message || String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  const onRevoke = async () => {
    if (!isConnected) { setMessage("请先连接钱包"); return; }
    setLoading(true);
    setMessage(`移除 ${addr} 的 ${role} 权限...`);
    try {
      const entry = (FoodTrackFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) { setMessage("未找到合约地址"); setLoading(false); return; }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FoodTrackFHEABI as any).abi, signer);
      const roleHash = role === "producer" ? await contract.PRODUCER_ROLE() : await contract.HANDLER_ROLE();
      const tx = await contract.revokeRole(roleHash, addr);
      setMessage("等待交易确认: " + tx.hash);
      await tx.wait();
      setMessage(`✅ 移除成功`);
    } catch (e: any) {
      setMessage(`❌ 失败: ${e?.reason || e?.message || String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  const onPause = async () => {
    if (!isConnected) { setMessage("请先连接钱包"); return; }
    setLoading(true);
    setMessage("暂停系统中...");
    try {
      const entry = (FoodTrackFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) { setMessage("未找到合约地址"); setLoading(false); return; }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FoodTrackFHEABI as any).abi, signer);
      const tx = await contract.pause();
      setMessage("等待交易确认: " + tx.hash);
      await tx.wait();
      setMessage("⏸️ 系统已暂停");
    } catch (e: any) {
      setMessage(`❌ 失败: ${e?.reason || e?.message || String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  const onUnpause = async () => {
    if (!isConnected) { setMessage("请先连接钱包"); return; }
    setLoading(true);
    setMessage("恢复系统中...");
    try {
      const entry = (FoodTrackFHEAddresses as any)[String(chainId)];
      if (!entry || !entry.address || entry.address === ethers.ZeroAddress) { setMessage("未找到合约地址"); setLoading(false); return; }
      const provider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(entry.address, (FoodTrackFHEABI as any).abi, signer);
      const tx = await contract.unpause();
      setMessage("等待交易确认: " + tx.hash);
      await tx.wait();
      setMessage("▶️ 系统已恢复");
    } catch (e: any) {
      setMessage(`❌ 失败: ${e?.reason || e?.message || String(e)}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="section-title mb-6">⚙️ 管理员控制台</div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Role Management */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-8"
        >
          <div className="flex items-center gap-3 mb-6">
            <span className="text-3xl">👥</span>
            <div className="text-xl font-bold text-emerald-300">角色管理</div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">账户地址</label>
              <input
                className="input"
                placeholder="0x..."
                value={addr}
                onChange={(e) => setAddr(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">选择角色</label>
              <div className="space-y-2">
                {roles.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    className={`w-full p-4 rounded-xl text-left transition-all ${
                      role === r.value
                        ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg"
                        : "bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/60"
                    }`}
                    onClick={() => setRole(r.value)}
                  >
                    <div className="font-bold">{r.label}</div>
                    <div className="text-xs opacity-80 mt-1">{r.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button className="btn-primary" onClick={onGrant} disabled={loading || !isConnected}>
                ✅ 授权
              </button>
              <button className="btn-secondary" onClick={onRevoke} disabled={loading || !isConnected}>
                ❌ 移除
              </button>
            </div>
          </div>
        </motion.div>

        {/* System Control */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="space-y-6"
        >
          <div className="card p-8">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-3xl">🛡️</span>
              <div className="text-xl font-bold text-emerald-300">系统控制</div>
            </div>

            <div className="space-y-3">
              <button
                className="btn-secondary w-full py-4 text-lg"
                onClick={onPause}
                disabled={loading || !isConnected}
              >
                ⏸️ 暂停系统
              </button>
              <button
                className="btn-primary w-full py-4 text-lg"
                onClick={onUnpause}
                disabled={loading || !isConnected}
              >
                ▶️ 恢复系统
              </button>
            </div>

            <div className="mt-6 p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 text-xs">
              ⚠️ 暂停系统将阻止所有写操作，仅保留查询功能
            </div>
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">📊</span>
              <div className="font-bold text-emerald-300">当前状态</div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-emerald-400/70">系统状态:</span>
                <span className="badge">🟢 运行中</span>
              </div>
              <div className="flex justify-between">
                <span className="text-emerald-400/70">合约版本:</span>
                <span className="text-emerald-300 font-mono">v0.1.0</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {message && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card p-6 border-emerald-400/40"
        >
          <div className="text-center text-emerald-200 font-semibold">{message}</div>
        </motion.div>
      )}
    </div>
  );
}
