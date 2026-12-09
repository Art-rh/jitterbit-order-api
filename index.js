const {
  assertRuntimeConfig,
  port,
  usingExampleEnv,
} = require("./src/config/env");

assertRuntimeConfig();

const app = require("./src/app");
const { initDatabase } = require("./src/database/database");

async function startServer() {
  try {
    if (usingExampleEnv) {
      console.warn(
        "Nenhum .env encontrado. O que faltar vem de .env.example — só para desenvolvimento local."
      );
    }

    await initDatabase();

    app.listen(port, () => {
      console.log(`Servidor rodando em http://localhost:${port}`);
      console.log(`Docs: http://localhost:${port}/api-docs`);
    });
  } catch (error) {
    console.error("Falha ao iniciar o servidor:", error.message);
    process.exit(1);
  }
}

startServer();
