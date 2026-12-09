const path = require("path");
const swaggerJsdoc = require("swagger-jsdoc");
const { port } = require("./env");

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "API de Gerenciamento de Pedidos",
      version: "1.0.0",
      description:
        "CRUD de pedidos. O corpo entra em português e é gravado em inglês. A conta de demonstração vem de DEMO_USERNAME e DEMO_PASSWORD.",
      contact: {
        name: "Arthur Rangel",
        url: "https://github.com/Art-rh",
      },
    },
    servers: [
      {
        url: `http://localhost:${port}`,
        description: "Servidor local",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
  },
  apis: [path.join(__dirname, "../routes/*.js")],
});

module.exports = swaggerSpec;
