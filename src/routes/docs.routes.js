import { Router } from "express";
import fs from "node:fs";
import YAML from "yaml";
import swaggerUi from "swagger-ui-express";

const router = Router();
const ARCHIVO = new URL("../../docs/openapi.yaml", import.meta.url);

// Sirve el contrato en formato JSON leyendo dinámicamente el YAML
router.get("/openapi.json", (req, res) => {
  const documento = YAML.parse(fs.readFileSync(ARCHIVO, "utf8"));
  res.json(documento);
});

// Sirve Swagger UI leyendo el YAML actualizado en cada recarga (funciona en local y en subrutas de hosting)
router.use("/", swaggerUi.serve);
router.get("/", (req, res, next) => {
  const documento = YAML.parse(fs.readFileSync(ARCHIVO, "utf8"));
  return swaggerUi.setup(documento)(req, res, next);
});

export default router;