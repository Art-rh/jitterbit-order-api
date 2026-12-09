const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { after, before, describe, test } = require("node:test");
const { spawn } = require("node:child_process");
const jwt = require("jsonwebtoken");

const rootDir = path.join(__dirname, "..");
const dbPath = path.join(os.tmpdir(), `jitterbit-orders-${process.pid}.db`);

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-not-for-prod";
process.env.DEMO_USERNAME = "demo-user";
process.env.DEMO_PASSWORD = "demo-pass-local";
process.env.SQLITE_PATH = dbPath;

const app = require("../src/app");
const { initDatabase } = require("../src/database/database");

function request(server, method, urlPath, { body, token } = {}) {
  const { port } = server.address();
  const payload = body === undefined ? null : JSON.stringify(body);

  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path: urlPath,
        method,
        headers: {
          ...(payload
            ? {
                "Content-Type": "application/json",
                "Content-Length": Buffer.byteLength(payload),
              }
            : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      },
      (res) => {
        let raw = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          raw += chunk;
        });
        res.on("end", () => {
          let parsed = raw;
          if (raw) {
            try {
              parsed = JSON.parse(raw);
            } catch {
              parsed = raw;
            }
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function runServer(env, { timeoutMs = 4000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["index.js"], {
      cwd: rootDir,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      setImmediate(() => {
        resolve({ child, ...result, stdout, stderr });
      });
    };

    const timer = setTimeout(() => {
      child.kill();
      finish({ code: null, timedOut: true });
    }, timeoutMs);

    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      if (stdout.includes("Servidor rodando")) {
        finish({ code: null, timedOut: false });
      }
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("exit", (code) => {
      finish({ code, timedOut: false });
    });
  });
}

describe("pedidos", { concurrency: false }, () => {
  let server;
  let token;

  before(async () => {
    await initDatabase();
    server = await new Promise((resolve) => {
      const instance = app.listen(0, "127.0.0.1", () => resolve(instance));
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    fs.rmSync(dbPath, { force: true });
  });

  test("autentica só com o usuário e a senha do ambiente", async () => {
    const hardcoded = await request(server, "POST", "/auth/login", {
      body: { username: "admin", password: "admin123" },
    });
    assert.equal(hardcoded.status, 401);
    assert.equal(hardcoded.body.error, "Credenciais inválidas.");

    const login = await request(server, "POST", "/auth/login", {
      body: { username: "demo-user", password: "demo-pass-local" },
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.expiresIn, "24h");
    assert.equal(login.body.message, "Login realizado com sucesso!");

    const decoded = jwt.verify(login.body.token, process.env.JWT_SECRET);
    assert.equal(decoded.username, "demo-user");
    assert.equal(decoded.role, "admin");
    token = login.body.token;
  });

  test("exige JWT e grava o pedido no formato em inglês", async () => {
    const missingToken = await request(server, "POST", "/order", {
      body: {
        numeroPedido: "v10089015vdb-01",
        valorTotal: 10000,
        dataCriacao: "2023-07-19T12:24:11.5299601+00:00",
        items: [{ idItem: "2434", quantidadeItem: 1, valorItem: 1000 }],
      },
    });
    assert.equal(missingToken.status, 401);

    const created = await request(server, "POST", "/order", {
      token,
      body: {
        numeroPedido: "v10089015vdb-01",
        valorTotal: 10000,
        dataCriacao: "2023-07-19T12:24:11.5299601+00:00",
        items: [{ idItem: "2434", quantidadeItem: 1, valorItem: 1000 }],
      },
    });
    assert.equal(created.status, 201);
    assert.deepEqual(created.body.order, {
      orderId: "v10089015vdb-01",
      value: 10000,
      creationDate: "2023-07-19T12:24:11.529Z",
      items: [{ productId: 2434, quantity: 1, price: 1000 }],
    });

    const duplicate = await request(server, "POST", "/order", {
      token,
      body: {
        numeroPedido: "v10089015vdb-01",
        valorTotal: 10000,
        dataCriacao: "2023-07-19T12:24:11.5299601+00:00",
        items: [{ idItem: "2434", quantidadeItem: 1, valorItem: 1000 }],
      },
    });
    assert.equal(duplicate.status, 409);

    const fetched = await request(server, "GET", "/order/v10089015vdb-01", { token });
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.orderId, "v10089015vdb-01");

    const list = await request(server, "GET", "/order/list", { token });
    assert.equal(list.status, 200);
    assert.equal(list.body.total, 1);

    const updated = await request(server, "PUT", "/order/v10089015vdb-01", {
      token,
      body: {
        valorTotal: 20000,
        dataCriacao: "2023-07-20T10:00:00+00:00",
        items: [{ idItem: "2434", quantidadeItem: 2, valorItem: 10000 }],
      },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.order.value, 20000);
    assert.equal(updated.body.order.items[0].quantity, 2);

    const removed = await request(server, "DELETE", "/order/v10089015vdb-01", { token });
    assert.equal(removed.status, 200);

    const gone = await request(server, "GET", "/order/v10089015vdb-01", { token });
    assert.equal(gone.status, 404);
  });

  test("openapi lista login e pedidos", () => {
    const spec = require("../src/config/swagger");
    assert.ok(spec.paths["/auth/login"].post);
    assert.ok(spec.paths["/order"].post);
    assert.ok(spec.paths["/order/list"].get);
    assert.ok(spec.paths["/order/{orderId}"].get);
    assert.ok(spec.paths["/order/{orderId}"].put);
    assert.ok(spec.paths["/order/{orderId}"].delete);
  });

  test("recusa token inválido e corpo incompleto", async () => {
    const badToken = await request(server, "GET", "/order/list", { token: "nao-e-um-jwt" });
    assert.equal(badToken.status, 403);

    const incomplete = await request(server, "POST", "/order", {
      token,
      body: { numeroPedido: "sem-resto" },
    });
    assert.equal(incomplete.status, 400);
  });
});

describe("subida do processo", { concurrency: false }, () => {
  const childDb = path.join(os.tmpdir(), `jitterbit-boot-${process.pid}.db`);

  after(() => {
    fs.rmSync(childDb, { force: true });
  });

  test("produção recusa o segredo de exemplo", async () => {
    const result = await runServer({
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: "production",
      JWT_SECRET: "dev-only-change-me",
      DEMO_USERNAME: "admin",
      DEMO_PASSWORD: "admin123",
      SQLITE_PATH: childDb,
      PORT: "3991",
    });

    assert.equal(result.code, 1);
    assert.match(result.stderr, /JWT_SECRET inválido para produção/);
    if (result.child.exitCode === null) result.child.kill();
  });

  test("produção não sobe sem as variáveis", async () => {
    const result = await runServer({
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: "production",
      PORT: "3992",
      SQLITE_PATH: childDb,
    });

    assert.equal(result.code, 1);
    assert.match(result.stderr, /Variáveis ausentes: JWT_SECRET, DEMO_USERNAME, DEMO_PASSWORD/);
    if (result.child.exitCode === null) result.child.kill();
  });

  test("sem .env a conta de exemplo autentica", async () => {
    const port = 35000 + (process.pid % 1000);
    const result = await runServer(
      {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        PORT: String(port),
        SQLITE_PATH: childDb,
      },
      { timeoutMs: 8000 }
    );

    assert.equal(result.timedOut, false);
    assert.match(`${result.stdout}\n${result.stderr}`, /vem de \.env\.example/);
    assert.match(result.stdout, /Servidor rodando/);

    try {
      const login = await new Promise((resolve, reject) => {
        const req = http.request(
          {
            hostname: "127.0.0.1",
            port,
            path: "/auth/login",
            method: "POST",
            headers: { "Content-Type": "application/json" },
          },
          (res) => {
            let raw = "";
            res.on("data", (chunk) => {
              raw += chunk;
            });
            res.on("end", () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
          }
        );
        req.on("error", reject);
        req.write(JSON.stringify({ username: "admin", password: "admin123" }));
        req.end();
      });

      assert.equal(login.status, 200);
      jwt.verify(login.body.token, "dev-only-change-me");

      const docs = await new Promise((resolve, reject) => {
        http
          .get({ hostname: "127.0.0.1", port, path: "/api-docs/" }, (res) => {
            res.resume();
            resolve(res.statusCode);
          })
          .on("error", reject);
      });
      assert.equal(docs, 200);
    } finally {
      result.child.kill();
      await new Promise((resolve) => result.child.on("exit", resolve));
    }
  });
});
