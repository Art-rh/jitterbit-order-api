const initSqlJs = require("sql.js");
const path = require("path");
const fs = require("fs");
const { sqlitePath } = require("../config/env");

const DB_PATH = sqlitePath;
let db = null;

// Inicializa o SQLite e cria as tabelas se não existirem
async function initDatabase() {
  const SQL = await initSqlJs();

  // Garante o diretório do arquivo na primeira execução
  const dataDir = path.dirname(DB_PATH);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Carrega banco existente ou cria um do zero
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Tabela de pedidos
  db.run(`
    CREATE TABLE IF NOT EXISTS "Order" (
      orderId TEXT PRIMARY KEY,
      value REAL NOT NULL,
      creationDate TEXT NOT NULL
    )
  `);

  // Tabela de itens com FK pro pedido
  db.run(`
    CREATE TABLE IF NOT EXISTS Items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      orderId TEXT NOT NULL,
      productId INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      FOREIGN KEY (orderId) REFERENCES "Order"(orderId) ON DELETE CASCADE
    )
  `);

  saveDatabase();
  console.log("Banco de dados inicializado com sucesso!");
  return db;
}

// Persiste o banco em disco (sql.js roda in-memory, então preciso exportar manualmente)
function saveDatabase() {
  if (db) {
    const data = db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  }
}

function getDatabase() {
  return db;
}

module.exports = { initDatabase, getDatabase, saveDatabase };
