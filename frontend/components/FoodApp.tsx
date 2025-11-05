"use client";

import { useEffect, useState } from "react";
import { CreatePanel } from "./panels/CreatePanel";
import { TransferPanel } from "./panels/TransferPanel";
import { QueryPanel } from "./panels/QueryPanel";
import { AdminPanel } from "./panels/AdminPanel";
import { motion } from "framer-motion";
import { useAccount } from "wagmi";

export function FoodApp() {
  const [tab, setTab] = useState<"home"|"create"|"transfer"|"query"|"admin">("home");
  const { address, isConnected } = useAccount();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const tabs = [
    { key: "home", label: "首页", icon: "🏠" },
    { key: "create", label: "创建食材", icon: "🌱" },
    { key: "transfer", label: "追加流转", icon: "🚚" },
    { key: "query", label: "溯源查询", icon: "🔍" },
    { key: "admin", label: "管理员", icon: "⚙️" }
  ];

  return (
    <div className="space-y-8">
      {/* Tab Navigation */}
      <div className="card p-2">
        <div className="flex gap-2 flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.key}
              className={`px-6 py-3 rounded-xl font-bold transition-all duration-200 flex items-center gap-2 ${
                tab === t.key
                  ? "bg-gradient-to-r from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/50"
                  : "bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/60"
              }`}
              onClick={() => setTab(t.key as any)}
            >
              <span className="text-xl">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {tab === "home" && (
          <div className="space-y-6">
            <div className="section-title mb-8">📊 系统概览</div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="stat-card">
                <div className="stat-label">累计食材</div>
                <div className="stat-value">—</div>
                <div className="text-xs text-emerald-400/60">Total Food Items</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">累计流转</div>
                <div className="stat-value">—</div>
                <div className="text-xs text-emerald-400/60">Total Transfers</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">参与节点</div>
                <div className="stat-value">—</div>
                <div className="text-xs text-emerald-400/60">Active Participants</div>
              </div>
            </div>
            {/* 为避免 SSR/CSR 不一致，账户卡片始终渲染，仅内容在客户端更新 */}
            <div className="card p-6 mt-8">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-2xl">👤</span>
                <div className="font-bold text-lg text-emerald-300">当前账户</div>
              </div>
              <div className="code-display text-emerald-200 min-h-[2.5rem]" suppressHydrationWarning>
                {mounted ? (isConnected ? address : "未连接") : "未连接"}
              </div>
            </div>
            
            <div className="card p-8 mt-8">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-3xl">🔐</span>
                <div className="text-xl font-bold text-emerald-300">FHEVM 加密保护</div>
              </div>
              <p className="text-emerald-100/80 leading-relaxed">
                本系统采用全同态加密（FHE）技术，保护食材质量评分、精确地理坐标等敏感信息。
                数据在链上加密存储，仅授权用户可解密查看，确保隐私与透明的完美平衡。
              </p>
            </div>
          </div>
        )}

        {tab === "create" && <CreatePanel />}
        {tab === "transfer" && <TransferPanel />}
        {tab === "query" && <QueryPanel />}
        {tab === "admin" && <AdminPanel />}
      </motion.div>
    </div>
  );
}
