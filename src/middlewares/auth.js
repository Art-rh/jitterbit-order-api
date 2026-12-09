const jwt = require("jsonwebtoken");
const { jwtSecret } = require("../config/env");

// Valida o JWT do header Authorization: Bearer <token>
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      error: "Token de autenticação não fornecido.",
      hint: "Envie o token no header Authorization: Bearer <seu_token>",
    });
  }

  if (!jwtSecret) {
    return res.status(500).json({ error: "JWT_SECRET não configurado." });
  }

  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch (error) {
    return res.status(403).json({
      error: "Token inválido ou expirado.",
    });
  }
}

// Gera um token JWT com validade de 24h
function generateToken(payload) {
  if (!jwtSecret) {
    throw new Error("JWT_SECRET não configurado.");
  }

  return jwt.sign(payload, jwtSecret, { expiresIn: "24h" });
}

module.exports = { authenticateToken, generateToken };
