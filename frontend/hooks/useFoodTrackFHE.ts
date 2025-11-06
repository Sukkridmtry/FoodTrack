"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAccount, useChainId, useWalletClient, usePublicClient } from "wagmi";
import { ethers } from "ethers";
import { FoodTrackFHEABI } from "../abi/FoodTrackFHEABI";
import { FoodTrackFHEAddresses } from "../abi/FoodTrackFHEAddresses";
import { createFhevmInstance } from "../fhevm/fhevm";

type CreateFoodParams = {
  batchId: string;
  name: string;
  origin: string;
  metaURI: string;
  remarkPtr: number;
  geoPtr: number;
};

type TransferParams = {
  batchId: string;
  action: string;
  location: string;
  remarkHash: string;
};

export function useFoodTrackFHE() {
  const chainId = useChainId();
  const { address } = useAccount();
  const { data: wallet } = useWalletClient();
  const publicClient = usePublicClient();

  const [message, setMessage] = useState("");
  const [foodItem, setFoodItem] = useState<any | null>(null);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [decrypted, setDecrypted] = useState<{ remarkPtr: bigint; geoPtr: bigint } | null>(null);

  const contractAddress = useMemo(() => {
    const entry = FoodTrackFHEAddresses[String(chainId) as keyof typeof FoodTrackFHEAddresses];
    return entry?.address as `0x${string}` | undefined;
  }, [chainId]);

  const getSignerAndContract = async () => {
    if (!contractAddress || contractAddress === ethers.ZeroAddress) return null as any;
    const ext = typeof window !== "undefined" ? (window as any).ethereum : undefined;
    if (!ext) return null as any;
    const signer = new ethers.BrowserProvider(ext);
    const signerEthers = await signer.getSigner();
    const contract = new ethers.Contract(contractAddress, FoodTrackFHEABI.abi, signerEthers);
    return { signerEthers, contract };
  };

  const getReadonly = async () => {
    if (!publicClient || !contractAddress) return null as any;
    const provider = new ethers.JsonRpcProvider(publicClient.transport.url);
    const contract = new ethers.Contract(contractAddress, FoodTrackFHEABI.abi, provider);
    return { provider, contract };
  };

  const createFood = async (p: CreateFoodParams) => {
    try {
      setMessage("FHE: encrypt inputs...");

      // 创建 FHE 实例（mock 或 relayer-sdk）
      const ext = typeof window !== "undefined" ? (window as any).ethereum : undefined;
      const instance = await createFhevmInstance(ext);
      const input = instance.createEncryptedInput(contractAddress, address);
      input.add64(BigInt(p.remarkPtr));
      input.add32(BigInt(p.geoPtr));
      const enc = await input.encrypt();

      const { contract } = await getSignerAndContract();
      if (!contract) return;

      setMessage("send tx: createFood...");
      const tx = await contract.createFood(
        p.batchId,
        p.name,
        p.origin,
        p.metaURI,
        enc.handles[0],
        enc.inputProof,
        enc.handles[1],
        enc.inputProof
      );
      await tx.wait();
      setMessage("createFood done");
    } catch (e: any) {
      setMessage(`createFood failed: ${e?.message || e}`);
    }
  };

  const transferFood = async (p: TransferParams) => {
    try {
      const { contract } = await getSignerAndContract();
      if (!contract) return;
      setMessage("send tx: transferFood...");
      const tx = await contract.transferFood(p.batchId, p.action, p.location, p.remarkHash);
      await tx.wait();
      setMessage("transferFood done");
    } catch (e: any) {
      setMessage(`transferFood failed: ${e?.message || e}`);
    }
  };

  const queryFood = async (batchId: string) => {
    try {
      const r = await getReadonly();
      if (!r) return;
      const [fi, tr] = await r.contract.getFoodInfo(batchId);
      setFoodItem(fi);
      setTransfers(tr);
      setDecrypted(null);
      setMessage("加载完成，可尝试解密 FHE 字段");
    } catch (e: any) {
      setMessage(`query failed: ${e?.message || e}`);
    }
  };

  const decryptHandles = async (batchId: string) => {
    try {
      if (!foodItem) return;
      const ext = typeof window !== "undefined" ? (window as any).ethereum : undefined;
      const instance = await createFhevmInstance(ext);

      // 生成/复用解密签名（简化：直接生成 new keypair 并 userDecrypt）
      const keypair = instance.generateKeypair();
      const eip712 = instance.createEIP712(keypair.publicKey, [contractAddress], Math.floor(Date.now()/1000), 365);
      const signer = new ethers.BrowserProvider(ext);
      const signerEthers = await signer.getSigner();
      const signature = await (signerEthers as any).signTypedData(eip712.domain, { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification }, eip712.message);

      const res = await instance.userDecrypt(
        [
          { handle: foodItem.remarkPtr, contractAddress },
          { handle: foodItem.geoPtr, contractAddress },
        ],
        keypair.privateKey,
        keypair.publicKey,
        signature,
        [contractAddress],
        await signerEthers.getAddress(),
        eip712.message.startTimestamp,
        eip712.message.durationDays
      );
      setDecrypted({ remarkPtr: res[foodItem.remarkPtr], geoPtr: res[foodItem.geoPtr] });
      setMessage("解密完成");
    } catch (e: any) {
      setMessage(`decrypt failed: ${e?.message || e}`);
    }
  };

  const grantDecryptPermission = async (batchId: string, account: `0x${string}`) => {
    try {
      const { contract } = await getSignerAndContract();
      if (!contract) return;
      const tx = await contract.grantDecryptPermission(batchId, account);
      await tx.wait();
      setMessage("授权完成");
    } catch (e: any) {
      setMessage(`grant failed: ${e?.message || e}`);
    }
  };

  return {
    contractAddress,
    message,
    foodItem,
    transfers,
    decrypted,
    createFood,
    transferFood,
    queryFood,
    decryptHandles,
    grantDecryptPermission,
  };
}


