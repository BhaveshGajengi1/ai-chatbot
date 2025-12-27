import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { readFileSync } from "fs";
import { join } from "path";

async function runMigration() {
  const connectionString = process.env.POSTGRES_URL;

  if (!connectionString) {
    console.error("❌ POSTGRES_URL environment variable is not set");
    console.log("\nPlease set POSTGRES_URL in your .env.local file:");
    console.log("POSTGRES_URL=postgresql://user:password@host:port/database");
    process.exit(1);
  }

  console.log("🔄 Connecting to database...");
  const client = postgres(connectionString);
  const db = drizzle(client);

  try {
    console.log("📝 Reading migration file...");
    const migrationSQL = readFileSync(
      join(__dirname, "001_add_phase1_tables.sql"),
      "utf-8"
    );

    console.log("🚀 Running migration...");
    await client.unsafe(migrationSQL);

    console.log("✅ Migration completed successfully!");
    console.log("\nCreated tables:");
    console.log("  - ErrorLog");
    console.log("  - RateLimit");
    console.log("  - ChatAnalytics");
    console.log("  - Feedback");

    await client.end();
    process.exit(0);
  } catch (error) {
    console.error("❌ Migration failed:", error);
    await client.end();
    process.exit(1);
  }
}

runMigration();
