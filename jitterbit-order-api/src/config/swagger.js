const swaggerJsdoc = require("swagger-jsdoc");

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "API de Gerenciamento de Pedidos",
      version: "1.0.0",
      description:
        "API RESTful para criação, leitura, atualização e exclusão de pedidos. Desafio técnico — Jitterbit Professional Services.",
      contact: {
        name: "Arthur Rangel",
        url: "https://github.com/Art-rh",
      },
    },
    servers: [
      {
        url: "http://localhost:3000",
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
  apis: ["./src/routes/*.js"],
});

module.exports = swaggerSpec;
