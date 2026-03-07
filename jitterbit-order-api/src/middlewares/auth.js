const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "jitterbit-api-secret-key-2024";

// Middleware que valida o token JWT em cada requisição protegida
// O token deve vir no header: Authorization: Bearer <token>
function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      error: "Token de autenticação não fornecido.",
      hint: "Envie o token no header Authorization: Bearer <seu_token>",
    });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(403).json({
      error: "Token inválido ou expirado.",
    });
  }
}

// Gera um token JWT com validade de 24h
function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "24h" });
}

module.exports = { authenticateToken, generateToken };
