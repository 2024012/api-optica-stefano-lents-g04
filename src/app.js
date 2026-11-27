// src/app.js
// Proyecto: Óptica Stefano Lents - APSTI Vigil 2026
console.log("====================================================================");
console.log("Servicio de Gestión de Catálogo, Inventario y Atenciones Técnicas");
console.log("Empresa: Óptica Stefano Lents - Tacna");
console.log("Entorno Node.js configurado correctamente por el equipo del proyecto");
console.log("====================================================================");
import "dotenv/config";
import express from "express";
import cors from "cors";

import { noEncontrado, manejadorErrores } from "./middlewares/errores.js";

// Importación de todas las rutas
import authRoutes from "./routes/auth.routes.js";
import productosRoutes from "./routes/productos.routes.js";
import clientesRoutes from "./routes/clientes.routes.js";
import recetasRoutes from "./routes/recetas.routes.js";
import ordenesRoutes from "./routes/ordenes.routes.js";
import docsRoutes from "./routes/docs.routes.js"; // <-- ESTE IMPORT TE FALTABA

const app = express();
const PORT = process.env.PORT || 3000;

// 1. CORS (acepta localhost:5500 y 127.0.0.1:5500)
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// 2. Parseo de JSON
app.use(express.json());

// 3. Montaje de los recursos de la API y Autenticación
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/productos", productosRoutes);
app.use("/api/v1/clientes", clientesRoutes);
app.use("/api/v1/recetas", recetasRoutes);
app.use("/api/v1/ordenes", ordenesRoutes);

// 4. Documentación interactiva Swagger UI
app.use("/api-docs", docsRoutes);

// 5. Manejo centralizado de errores (Siempre al final)
app.use(noEncontrado);
app.use(manejadorErrores);

// 6. Arrancar servidor
app.listen(PORT, () => {
  console.log(`[ÓPTICA STEFANO LENTS - G04] API REST activa en http://localhost:${PORT}`);
});