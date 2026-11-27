import { Router } from "express";
import { verificarToken, autorizar } from "../middlewares/auth.js";
import { validarProducto } from "../middlewares/validarProducto.js";
import {
  listar,
  resumen,
  obtener,
  crear,
  actualizar,
  actualizarParcial,
  eliminar
} from "../controllers/productos.controller.js";

const router = Router();

// Rutas GET (Exigen token válido; permitidas para ADMIN y MOSTRADOR)
router.get("/", verificarToken, autorizar("ADMIN", "MOSTRADOR"), listar);
router.get("/resumen", verificarToken, autorizar("ADMIN", "MOSTRADOR"), resumen); // ¡SIEMPRE ANTES DE /:id!
router.get("/:id", verificarToken, autorizar("ADMIN", "MOSTRADOR"), obtener);

// Rutas de escritura
router.post("/", verificarToken, autorizar("ADMIN"), validarProducto, crear);
router.put("/:id", verificarToken, autorizar("ADMIN"), validarProducto, actualizar);
router.patch("/:id", verificarToken, autorizar("ADMIN", "MOSTRADOR"), actualizarParcial);
router.delete("/:id", verificarToken, autorizar("ADMIN"), eliminar);

export default router;