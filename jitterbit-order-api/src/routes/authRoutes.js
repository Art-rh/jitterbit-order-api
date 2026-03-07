const express = require("express");
const router = express.Router();
const { generateToken } = require("../middlewares/auth");

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Gera um token JWT para autenticação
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

  // Autenticação básica para demonstração
  // Em produção isso seria validado contra o banco com hash de senha
  if (username === "admin" && password === "admin123") {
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
