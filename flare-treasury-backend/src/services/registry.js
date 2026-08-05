import { ethers } from "ethers";
import { ACTIVE_NETWORK, NETWORKS, CONTRACT_REGISTRY_ADDRESS } from "../config/index.js";
import ContractRegistryAbi from "../abis/ContractRegistry.json" with { type: "json" };
import { withRetry } from "../utils/retry.js";
import { cached } from "../utils/cache.js";

const REGISTRY_TTL_MS = 10 * 60 * 1000; // 10 min — registry addresses basically never change

let _provider;
let _registry;

/**
 * Returns a singleton JsonRpcProvider pointed at whichever network
 * is active (mainnet or coston2), based on .env NETWORK.
 */
export function getProvider() {
  if (!_provider) {
    const net = NETWORKS[ACTIVE_NETWORK];
    _provider = new ethers.JsonRpcProvider(net.rpcUrl, net.chainId);
  }
  return _provider;
}

/**
 * Returns a singleton instance of Flare's ContractRegistry contract.
 * Same address on every Flare network.
 */
export function getRegistry() {
  if (!_registry) {
    _registry = new ethers.Contract(
      CONTRACT_REGISTRY_ADDRESS,
      ContractRegistryAbi,
      getProvider()
    );
  }
  return _registry;
}

/**
 * Look up the current on-chain address of any Flare "enshrined" contract
 * by its registry name (e.g. "FtsoV2", "AssetManagerFXRP").
 */
export async function resolveAddress(name) {
  return cached(`registry:${name}`, REGISTRY_TTL_MS, async () => {
    const registry = getRegistry();
    const address = await withRetry(() => registry.getContractAddressByName(name));
    if (address === ethers.ZeroAddress) {
      throw new Error(
        `Registry returned zero address for "${name}". ` +
          `This name may not exist on the current network. ` +
          `Run "npm run list-registry" to see all valid names.`
      );
    }
    return address;
  });
}

/**
 * Debug helper: fetch every name+address pair currently in the registry.
 * Useful when a lookup name changes across a Flare upgrade.
 */
export async function listAllRegistryContracts() {
  const registry = getRegistry();
  const [names, addresses] = await registry.getAllContracts();
  return names.map((name, i) => ({ name, address: addresses[i] }));
}
