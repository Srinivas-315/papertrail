import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    // Tests use their own database, so they never touch dev.db.
    env: { DATABASE_URL: "file:./test.db" },
    globalSetup: "./tests/create-test-database.ts",
    // The API tests share one database file, so test files take turns.
    fileParallelism: false,
  },
});
