import { ethers } from "ethers";
import "dotenv/config";

// Flare Coston2 Testnet Configuration
const RPC_URL = process.env.COSTON2_RPC_URL || "https://coston2-api.flare.network/ext/C/rpc";
const CHAIN_ID = 114;
const PRIVATE_KEY = process.env.PRIVATE_KEY;

// Helper function for delays
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Generate random wallet addresses for diversity
function generateRandomWallets(count) {
  const wallets = [];
  for (let i = 0; i < count; i++) {
    wallets.push(ethers.Wallet.createRandom().address);
  }
  return wallets;
}

async function generateActivity() {
  console.log("🚀 Starting Enhanced Coston2 Activity Generator...\n");

  if (!PRIVATE_KEY) {
    console.error("❌ PRIVATE_KEY not found in .env file");
    return;
  }

  const provider = new ethers.JsonRpcProvider(RPC_URL, CHAIN_ID);
  const primaryWallet = new ethers.Wallet(PRIVATE_KEY, provider);
  
  console.log(`📍 Primary Wallet: ${primaryWallet.address}`);
  
  // Generate multiple random wallets for diverse transaction patterns
  const randomWallets = generateRandomWallets(5);
  console.log(`📍 Generated ${randomWallets.length} random wallet addresses\n`);

  // Check initial balance
  const flrBalance = await provider.getBalance(primaryWallet.address);
  console.log(`💰 Initial C2FLR Balance: ${ethers.formatEther(flrBalance)} tokens\n`);

  // Different transaction patterns
  const transactionTypes = [
    "Small Transfer",
    "Medium Transfer", 
    "Large Transfer",
    "Micro Payment",
    "Batch Distribution"
  ];

  for (let cycle = 1; cycle <= 5; cycle++) {
    console.log(`═══════════════════════════════════════════════════`);
    console.log(`📊 Cycle ${cycle}/5 - ${transactionTypes[cycle - 1]}`);
    console.log(`═══════════════════════════════════════════════════`);

    try {
      // Different transaction patterns based on cycle
      switch(cycle) {
        case 1: // Small transfers to multiple wallets
          console.log("🔄 Executing small transfers to multiple wallets...");
          for (let i = 0; i < 3; i++) {
            const amount = ethers.parseEther((Math.random() * 0.05 + 0.01).toFixed(6).toString());
            const tx = await primaryWallet.sendTransaction({
              to: randomWallets[i],
              value: amount
            });
            console.log(`  → Sent ${ethers.formatEther(amount)} C2FLR to ${randomWallets[i].slice(0,8)}...`);
            await tx.wait();
            await sleep(2000); // Small delay between transactions
          }
          break;

        case 2: // Medium single transfer
          console.log("🔄 Executing medium single transfer...");
          const mediumAmount = ethers.parseEther((Math.random() * 0.5 + 0.2).toFixed(4).toString());
          const mediumTx = await primaryWallet.sendTransaction({
            to: randomWallets[3],
            value: mediumAmount
          });
          console.log(`  → Sent ${ethers.formatEther(mediumAmount)} C2FLR to ${randomWallets[3].slice(0,8)}...`);
          await mediumTx.wait();
          break;

        case 3: // Large transfer
          console.log("🔄 Executing large transfer...");
          const largeAmount = ethers.parseEther((Math.random() * 1.0 + 0.5).toFixed(4).toString());
          const largeTx = await primaryWallet.sendTransaction({
            to: randomWallets[4],
            value: largeAmount
          });
          console.log(`  → Sent ${ethers.formatEther(largeAmount)} C2FLR to ${randomWallets[4].slice(0,8)}...`);
          await largeTx.wait();
          break;

        case 4: // Micro payments
          console.log("🔄 Executing micro payments...");
          for (let i = 0; i < 5; i++) {
            const microAmount = ethers.parseEther((Math.random() * 0.001 + 0.0001).toFixed(8).toString());
            const microTx = await primaryWallet.sendTransaction({
              to: randomWallets[i % randomWallets.length],
              value: microAmount
            });
            console.log(`  → Sent ${ethers.formatEther(microAmount)} C2FLR micro payment`);
            await microTx.wait();
            await sleep(1000);
          }
          break;

        case 5: // Batch distribution
          console.log("🔄 Executing batch distribution...");
          const batchAmount = ethers.parseEther("0.1");
          for (let i = 0; i < 4; i++) {
            const batchTx = await primaryWallet.sendTransaction({
              to: randomWallets[i],
              value: batchAmount
            });
            console.log(`  → Distributed ${ethers.formatEther(batchAmount)} C2FLR to wallet ${i+1}`);
            await batchTx.wait();
            await sleep(1500);
          }
          break;
      }

      // Self-transfer to create activity pattern
      console.log("🔄 Creating self-transfer pattern...");
      const selfAmount = ethers.parseEther("0.01");
      const selfTx = await primaryWallet.sendTransaction({
        to: primaryWallet.address,
        value: selfAmount
      });
      console.log(`  → Self-transfer of ${ethers.formatEther(selfAmount)} C2FLR`);
      await selfTx.wait();

      console.log(`✅ Cycle ${cycle} completed successfully`);

    } catch (error) {
      console.error(`❌ Error during cycle ${cycle}:`, error.message);
    }

    // Check updated balance
    const updatedBalance = await provider.getBalance(primaryWallet.address);
    console.log(`💰 Updated C2FLR Balance: ${ethers.formatEther(updatedBalance)} tokens`);

    // Wait between cycles to simulate natural activity
    if (cycle < 5) {
      console.log("⏳ Waiting 20 seconds before next cycle...\n");
      await sleep(20000);
    }
  }

  console.log("\n═══════════════════════════════════════════════════");
  console.log("🎉 Enhanced Activity Generation Complete!");
  console.log("═══════════════════════════════════════════════════");
  
  const finalBalance = await provider.getBalance(primaryWallet.address);
  console.log(`💰 Final C2FLR Balance: ${ethers.formatEther(finalBalance)} tokens`);
  console.log(`📊 View your dashboard at: http://localhost:3000`);
  console.log(`🔗 Check transactions on: https://coston2-explorer.flare.network/address/${primaryWallet.address}`);
}

generateActivity().catch(console.error);