const express = require("express");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");
const orderRoutes = require("./routes/orderRoutes");
const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(express.json());

// Documentação Swagger em /api-docs
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Rotas
app.use(authRoutes);
app.use(orderRoutes);

// Rota raiz - mostra os endpoints disponíveis
app.get("/", (req, res) => {
  res.status(200).json({
    message: "API de Gerenciamento de Pedidos",
    version: "1.0.0",
    docs: "/api-docs",
    endpoints: {
      login: "POST /auth/login",
      createOrder: "POST /order",
      getOrder: "GET /order/:orderId",
      listOrders: "GET /order/list",
      updateOrder: "PUT /order/:orderId",
      deleteOrder: "DELETE /order/:orderId",
    },
  });
});

// 404 - rota não encontrada
app.use((req, res) => {
  res.status(404).json({ error: "Rota não encontrada." });
});

// Handler global de erros
app.use((err, req, res, next) => {
  console.error("Erro não tratado:", err.stack);
  res.status(500).json({ error: "Erro interno do servidor." });
});

module.exports = app;
