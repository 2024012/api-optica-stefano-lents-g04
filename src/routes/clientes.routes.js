import { Router } from "express";
import { verificarToken, autorizar } from "../middlewares/auth.js";
import { validarCliente } from "../middlewares/validarCliente.js";
import {
  listar,
  resumen,
  obtener,
  crear,
  actualizar,
  actualizarParcial,
  eliminar
} from "../controllers/clientes.controller.js";

const router = Router();

// Rutas GET (Exigen token válido; ADMIN y MOSTRADOR)
router.get("/", verificarToken, autorizar("ADMIN", "MOSTRADOR"), listar);
router.get("/resumen", verificarToken, autorizar("ADMIN", "MOSTRADOR"), resumen); // ¡ANTES de /:id!
router.get("/:id", verificarToken, autorizar("ADMIN", "MOSTRADOR"), obtener);

// Rutas de escritura
router.post("/", verificarToken, autorizar("ADMIN"), validarCliente, crear);
router.put("/:id", verificarToken, autorizar("ADMIN"), validarCliente, actualizar);
router.patch("/:id", verificarToken, autorizar("ADMIN", "MOSTRADOR"), actualizarParcial);
router.delete("/:id", verificarToken, autorizar("ADMIN"), eliminar);

export default router;