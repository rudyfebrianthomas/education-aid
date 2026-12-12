import { seedInitialData } from "./index";

async function main() {
  const reset = process.argv.includes("--reset");
  const total = await seedInitialData(reset);
  console.log(`Database siap. Total data pengajuan siswa: ${total}`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Gagal melakukan seeding database:", err);
  process.exit(1);
});
