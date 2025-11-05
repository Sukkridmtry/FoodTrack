"use client";

import { useRef, useState } from "react";
import { useAccount, useChainId } from "wagmi";
import { motion } from "framer-motion";
import QRCode from "qrcode";
import { ethers } from "ethers";
import { FoodTrackFHEABI } from "@/abi/FoodTrackFHEABI";
import { FoodTrackFHEAddresses } from "@/abi/FoodTrackFHEAddresses";
import { useFhevm } from "@/fhevm/useFhevm";

export function CreatePanel() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { instance, status } = useFhevm({ provider: typeof window !== "undefined" ? (window as any).ethereum : undefined, chainId, enabled: true });

  const [name, setName] = useState("");
  const [origin, setOrigin] = useState("");
  const [batchId, setBatchId] = useState("");
  const [metaURI, setMetaURI] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [quality, setQuality] = useState(85);
  const [qrDataURL, setQrDataURL] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const generateQR = async () => {
    if (!batchId) return;
    try {
      const url = `${window.location.origin}/trace?batch=${batchId}`;
      const qr = await QRCode.toDataURL(url, { width: 300, color: { dark: "#22c55e", light: "#ffffff" } });
      setQrDataURL(qr);
    } catch (e: any) {
      setMessage("二维码生成失败: " + e.message);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) { setMessage("请先连接钱包"); return; }
    if (!instance) { setMessage("FHEVM 未就绪"); return; }
    const addrEntry = (FoodTrackFHEAddresses as any)[String(chainId)];
    if (!addrEntry || !addrEntry.address || addrEntry.address === ethers.ZeroAddress) { setMessage("未找到合约地址，先部署并生成 ABI"); return; }
    setLoading(true);
    setMessage("FHE 加密并提交上链...");
    try {
      // 1) 构造加密输入：将质量评分(0-100)加密到 remarkPtr(euint64)
      const browserProvider = new ethers.BrowserProvider((window as any).ethereum);
      const signer = await browserProvider.getSigner();
      const thisAddress = await signer.getAddress();
      const input = (instance as any).createEncryptedInput(addrEntry.address, thisAddress);
      const remarkPtr = BigInt(quality);
      const geoPtr = 0; // 暂不使用地理索引
      input.add64(remarkPtr);
      input.add32(geoPtr);
      const enc = await input.encrypt();

      // 2) 调用合约
      const contract = new ethers.Contract(addrEntry.address, (FoodTrackFHEABI as any).abi, signer);
      const tx = await contract.createFood(
        batchId,
        name,
        origin,
        metaURI,
        enc.handles[0],
        enc.inputProof,
        enc.handles[1],
        enc.inputProof
      );
      setMessage("等待交易确认: " + tx.hash);
      await tx.wait();
      setMessage("✅ 创建成功");
      generateQR();
    } catch (err: any) {
      setMessage("❌ 交易失败: " + (err?.reason || err?.message || String(err)));
    } finally {
      setLoading(false);
    }
  };

  const pickFile = () => fileInputRef.current?.click();

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setUploadMsg("");
    if (f) {
      const url = URL.createObjectURL(f);
      setPreview(url);
    } else {
      setPreview(null);
    }
  };

  const uploadToPinata = async () => {
    if (!file) { setUploadMsg("请先选择图片"); return; }

    const JWT = process.env.NEXT_PUBLIC_PINATA_JWT;
    if (!JWT) {
      setUploadMsg("未配置 NEXT_PUBLIC_PINATA_JWT，无法上传到 IPFS（将仅本地预览）");
      return;
    }

    try {
      setUploading(true);
      setUploadMsg("上传中...");
      const url = "https://api.pinata.cloud/pinning/pinFileToIPFS";
      const form = new FormData();
      form.append("file", file);

      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${JWT}` },
        body: form,
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `HTTP ${res.status}`);
      }
      const json = await res.json();
      const cid = json.IpfsHash || json.Hash || json.cid;
      if (!cid) throw new Error("返回中没有 CID");
      const uri = `ipfs://${cid}`;
      setMetaURI(uri);
      setUploadMsg("✅ 已上传到 IPFS: " + uri);
    } catch (e: any) {
      setUploadMsg("上传失败: " + (e?.message || e));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="section-title mb-6">🌱 创建食材</div>
      
      <div className="grid md:grid-cols-2 gap-6">
        {/* Form */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="card p-8"
        >
          <form className="space-y-5" onSubmit={onSubmit}>
            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">批次号（唯一）</label>
              <input
                className="input"
                placeholder="如: BATCH2025001"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">食材名称</label>
              <input
                className="input"
                placeholder="如: 有机番茄"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">产地</label>
              <input
                className="input"
                placeholder="如: 山东潍坊"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                required
              />
            </div>

            {/* 图片上传到 IPFS */}
            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">上传图片（自动上传到 IPFS）</label>
              <div className="grid md:grid-cols-3 gap-4 items-center">
                <div className="md:col-span-2">
                  <div className="flex gap-3">
                    <button type="button" onClick={pickFile} className="btn-secondary">选择图片</button>
                    <button type="button" onClick={uploadToPinata} className="btn-primary" disabled={!file || uploading}>{uploading ? "上传中..." : "上传到 IPFS"}</button>
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onFileChange} />
                  <div className="text-xs text-emerald-400/70 mt-2">将使用 Pinata 上传（需要在 .env 里配置 NEXT_PUBLIC_PINATA_JWT）。</div>
                  {uploadMsg && <div className="mt-2 text-xs text-emerald-200">{uploadMsg}</div>}
                </div>
                <div className="justify-self-end">
                  {preview ? (
                    <img src={preview} alt="preview" className="w-24 h-24 object-cover rounded-xl border border-emerald-500/30" />
                  ) : (
                    <div className="w-24 h-24 rounded-xl border-2 border-dashed border-emerald-500/30 flex items-center justify-center text-emerald-400/60">预览</div>
                  )}
                </div>
              </div>
              <div className="mt-3">
                <label className="block text-xs font-semibold text-emerald-300 mb-1">图片 IPFS URI</label>
                <input className="input" placeholder="ipfs://..." value={metaURI} onChange={(e) => setMetaURI(e.target.value)} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-emerald-300 mb-2">
                质量评分（0-100，FHE 加密上链）
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(parseInt(e.target.value))}
                  className="flex-1 h-2 rounded-full appearance-none bg-emerald-950/60 accent-emerald-500"
                />
                <div className="w-16 text-center font-bold text-2xl text-emerald-300">{quality}</div>
              </div>
              <div className="mt-2 text-xs text-emerald-400/60">此数据将使用 FHE 加密存储在链上</div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full text-lg py-4"
              disabled={loading || !isConnected}
            >
              {loading ? "⏳ 加密并上链中..." : "🚀 创建食材"}
            </button>
          </form>

          {message && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-200 text-sm"
            >
              {message}
            </motion.div>
          )}
        </motion.div>

        {/* QR Code & Preview */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-6"
        >
          <div className="card p-8">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">📱</span>
              <div className="font-bold text-lg text-emerald-300">溯源二维码</div>
            </div>
            {qrDataURL ? (
              <div className="flex flex-col items-center gap-4">
                <img src={qrDataURL} alt="QR Code" className="rounded-2xl shadow-2xl" />
                <div className="text-xs text-emerald-400/70 text-center">扫码即可追溯此批次完整流程</div>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center bg-emerald-950/40 rounded-2xl border-2 border-dashed border-emerald-500/30">
                <div className="text-emerald-400/50 text-center">
                  <div className="text-4xl mb-2">📦</div>
                  <div>提交后自动生成</div>
                </div>
              </div>
            )}
          </div>

          <div className="card p-6">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">ℹ️</span>
              <div className="font-semibold text-emerald-300">提示</div>
            </div>
            <ul className="space-y-2 text-sm text-emerald-100/80">
              <li>• 批次号必须全局唯一</li>
              <li>• 质量评分将通过 FHE 加密存储</li>
              <li>• 仅授权者可解密查看敏感数据</li>
              <li>• 创建后不可修改，请仔细核对</li>
            </ul>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
