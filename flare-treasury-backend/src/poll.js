import { POLL_INTERVAL_SECONDS } from "./config/index.js";
import { exec } from "node:child_process";

// Simple polling wrapper for the hackathon demo: re-runs the main fetch
// script every POLL_INTERVAL_SECONDS. For a real backend you'd refactor
// index.js's logic into an exported function and call it directly in
// this loop instead of shelling out -- this version favors clarity for
// a hackathon demo over production polish.

console.log(`Polling every ${POLL_INTERVAL_SECONDS}s. Press Ctrl+C to stop.\n`);

function runOnce() {
  exec("node src/index.js", (error, stdout, stderr) => {
    if (stdout) console.log(stdout);
    if (stderr) console.error(stderr);
    if (error) console.error("Poll run failed:", error.message);
  });
}

runOnce();
setInterval(runOnce, POLL_INTERVAL_SECONDS * 1000);
