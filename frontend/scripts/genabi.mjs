import fs from "fs";
import path from "path";

const root = path.resolve(process.cwd(), "..");
const deploymentsRoot = path.resolve(root, "contracts/deployments");
const outdir = path.resolve(process.cwd(), "abi");
const CONTRACT = "FoodTrackFHE";

function readDeployment(network, chainId) {
  const file = path.join(deploymentsRoot, network, `${CONTRACT}.json`);
  if (!fs.existsSync(file)) return null;
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  return { abi: json.abi, address: json.address, chainId, chainName: network };
}

const sepolia = readDeployment("sepolia", 11155111);
const localhost = readDeployment("localhost", 31337);
if (!sepolia && !localhost) {
  console.error("No deployments found under contracts/deployments");
  process.exit(1);
}

fs.mkdirSync(outdir, { recursive: true });

const ref = sepolia || localhost;
const abiTs = `export const ${CONTRACT}ABI = ${JSON.stringify({ abi: ref.abi }, null, 2)} as const;\n`;
fs.writeFileSync(path.join(outdir, `${CONTRACT}ABI.ts`), abiTs, "utf8");

const addresses = {
  "11155111": sepolia ? { address: sepolia.address, chainId: 11155111, chainName: "sepolia" } : { address: "0x0000000000000000000000000000000000000000", chainId: 11155111, chainName: "sepolia" },
  "31337": localhost ? { address: localhost.address, chainId: 31337, chainName: "hardhat" } : { address: "0x0000000000000000000000000000000000000000", chainId: 31337, chainName: "hardhat" },
};
const addrTs = `export const ${CONTRACT}Addresses = ${JSON.stringify(addresses, null, 2)} as const;\n`;
fs.writeFileSync(path.join(outdir, `${CONTRACT}Addresses.ts`), addrTs, "utf8");

console.log("ABI and addresses generated.");


