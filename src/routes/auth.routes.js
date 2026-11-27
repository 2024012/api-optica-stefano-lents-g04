import { Router } from "express";
import { login } from "../controllers/auth.controller.js";
// Importamos los middlewares de seguridad
import { verificarToken, autorizar } from "../middlewares/auth.js";

const router = Router();

router.post("/login", login);

// Ruta de verificación para probar tokens (401) y roles (403)
router.get("/solo-admin", verificarToken, autorizar("ADMIN"), (req, res) => {
  res.status(200).json({
    mensaje: "Acceso autorizado exclusivamente para Administrador",
    usuario_autenticado: req.usuario
  });
});

export default router;