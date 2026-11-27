import jwt from "jsonwebtoken";

// Verifica la existencia y validez criptográfica del JWT (401)
export const verificarToken = (req, res, next) => {
  const [tipo, token] = (req.headers.authorization || "").split(" ");

  if (tipo !== "Bearer" || !token) {
    return res.status(401).json({ mensaje: "Token requerido" });
  }

  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET); // { id, usuario, rol }
    next();
  } catch {
    return res.status(401).json({ mensaje: "Token inválido o expirado" });
  }
};

// Verifica si el rol del usuario autenticado está permitido en la ruta (403)
export const autorizar = (...rolesPermitidos) => (req, res, next) => {
  const rol = req.usuario?.rol;

  if (!rol || !rolesPermitidos.includes(rol)) {
    return res.status(403).json({
      mensaje: "No tiene permiso para realizar esta acción"
    });
  }

  next();
};