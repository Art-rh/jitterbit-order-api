const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const rootDir = path.join(__dirname, "../..");
const envFile = path.join(rootDir, ".env");
const exampleFile = path.join(rootDir, ".env.example");

// Valores que já foram publicados neste repositório ou que estão no exemplo.
// Produção não assina token com eles.
const REJECTED_JWT_SECRETS = new Set([
  "dev-only-change-me",
  "sua_chave_secreta_aqui",
  "jitterbit-api-secret-key-2024",
]);

let usingExampleEnv = false;

const dotenvOptions = { quiet: true };

if (fs.existsSync(envFile)) {
  dotenv.config({ ...dotenvOptions, path: envFile });
} else if (process.env.NODE_ENV !== "production" && fs.existsSync(exampleFile)) {
  dotenv.config({ ...dotenvOptions, path: exampleFile });
  usingExampleEnv = true;
}

function resolveSqlitePath() {
  const configured = process.env.SQLITE_PATH;
  if (!configured || !String(configured).trim()) {
    return path.join(rootDir, "data", "orders.db");
  }

  return path.isAbsolute(configured)
    ? configured
    : path.join(rootDir, configured);
}

function assertRuntimeConfig() {
  const missing = ["JWT_SECRET", "DEMO_USERNAME", "DEMO_PASSWORD"].filter(
    (name) => !process.env[name] || !String(process.env[name]).trim()
  );

  if (missing.length > 0) {
    console.error(
      `Variáveis ausentes: ${missing.join(", ")}. Defina no ambiente ou copie .env.example para .env.`
    );
    process.exit(1);
  }

  if (process.env.NODE_ENV === "production") {
    const secret = process.env.JWT_SECRET;
    if (REJECTED_JWT_SECRETS.has(secret) || secret.length < 16) {
      console.error(
        "JWT_SECRET inválido para produção. Use um segredo próprio, com pelo menos 16 caracteres, diferente do valor de .env.example."
      );
      process.exit(1);
    }
  }
}

module.exports = {
  rootDir,
  usingExampleEnv,
  assertRuntimeConfig,
  get port() {
    const parsed = Number(process.env.PORT);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 3000;
  },
  get jwtSecret() {
    return process.env.JWT_SECRET;
  },
  get demoUsername() {
    return process.env.DEMO_USERNAME;
  },
  get demoPassword() {
    return process.env.DEMO_PASSWORD;
  },
  get sqlitePath() {
    return resolveSqlitePath();
  },
};
