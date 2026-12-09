const express = require("express");
const router = express.Router();
const { generateToken } = require("../middlewares/auth");
const { demoUsername, demoPassword } = require("../config/env");

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Gera um token JWT para autenticação
 *     description: Compara usuário e senha com DEMO_USERNAME e DEMO_PASSWORD. O arquivo .env.example traz uma conta de demonstração.
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - username
 *               - password
 *             properties:
 *               username:
 *                 type: string
 *                 example: "admin"
 *               password:
 *                 type: string
 *                 example: "admin123"
 *     responses:
 *       200:
 *         description: Token gerado com sucesso
 *       401:
 *         description: Credenciais inválidas
 */
router.post("/auth/login", (req, res) => {
  const { username, password } = req.body;

  // Conta única de demonstração, lida do ambiente. Não há tabela de usuários.
  const valid =
    typeof username === "string" &&
    typeof password === "string" &&
    username === demoUsername &&
    password === demoPassword;

  if (valid) {
    const token = generateToken({ username, role: "admin" });

    return res.status(200).json({
      message: "Login realizado com sucesso!",
      token,
      expiresIn: "24h",
    });
  }

  return res.status(401).json({
    error: "Credenciais inválidas.",
  });
});

module.exports = router;
