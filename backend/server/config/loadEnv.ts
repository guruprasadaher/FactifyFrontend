import fs from "fs";
import path from "path";
import dotenv from "dotenv";

export function loadEnv() {
  // 1) Try current working directory (usually backend/ in dev)
  const cwdEnvPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(cwdEnvPath)) {
    const result = dotenv.config({ path: cwdEnvPath });
    if (!result.error) {
      return { loadedFrom: cwdEnvPath };
    }
  }

  // 2) Try repository root ../.env when running from backend/
  const rootEnvPath = path.resolve(process.cwd(), "../.env");
  if (fs.existsSync(rootEnvPath)) {
    const result = dotenv.config({ path: rootEnvPath });
    if (!result.error) {
      return { loadedFrom: rootEnvPath };
    }
  }

  // 3) Fallback to default lookup
  dotenv.config();
  return { loadedFrom: "default" };
}
