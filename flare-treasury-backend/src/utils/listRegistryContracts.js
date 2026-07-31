import { listAllRegistryContracts } from "../services/registry.js";
import { ACTIVE_NETWORK, NETWORKS } from "../config/index.js";

async function main() {
  console.log(`\nFlare Contract Registry -- ${NETWORKS[ACTIVE_NETWORK].name}\n`);
  const contracts = await listAllRegistryContracts();

  contracts
    .sort((a, b) => a.name.localeCompare(b.name))
    .forEach(({ name, address }) => {
      console.log(`${name.padEnd(35)} ${address}`);
    });

  console.log(`\nTotal: ${contracts.length} contracts\n`);
  console.log(
    "Tip: if a lookup in src/config/index.js (e.g. AssetManagerFXRP) " +
      "fails to resolve, find the correct current name in the list above."
  );
}

main().catch((err) => {
  console.error("Failed to list registry contracts:", err.message);
  process.exitCode = 1;
});
