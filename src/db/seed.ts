import { seedInitialData } from "./index";

async function main() {
  const reset = process.argv.includes("--reset");
  const total = await seedInitialData(reset);
  console.log(`Database ready. Total student applications: ${total}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
