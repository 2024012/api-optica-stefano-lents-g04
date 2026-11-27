import {
  listarRecetasModel,
  resumenRecetasModel,
  obtenerRecetaPorIdModel,
  existeClienteActivoModel,
  crearRecetaModel,
  actualizarRecetaModel,
  actualizarParcialRecetaModel,
  eliminarRecetaModel
} from "../models/recetas.model.js";

const LIMITE_MAXIMO = 50;

const enteroPositivo = (valor, porDefecto) => {
  if (valor === undefined) return porDefecto;
  if (typeof valor !== "string") return null;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

// 1. GET /api/v1/recetas
export const listar = async (req, res) => {
  const { buscar } = req.query;
  const pagina = enteroPositivo(req.query.pagina, 1);
  const limite = enteroPositivo(req.query.limite, 5);

  if (pagina === null || limite === null || limite > LIMITE_MAXIMO) {
    return res.status(400).json({
      mensaje: `pagina y limite deben ser enteros positivos (limite máximo ${LIMITE_MAXIMO})`
    });
  }

  if (buscar !== undefined && typeof buscar !== "string") {
    return res.status(400).json({ mensaje: "buscar debe ser un texto" });
  }

  const texto = buscar ? buscar.trim() : "";
  const offset = (pagina - 1) * limite;

  try {
    const { total, filas } = await listarRecetasModel(texto, limite, offset);
    return res.status(200).json({
      pagina,
      limite,
      total,
      totalPaginas: Math.ceil(total / limite),
      datos: filas
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 2. GET /api/v1/recetas/resumen
export const resumen = async (req, res) => {
  try {
    const filas = await resumenRecetasModel();
    return res.status(200).json(filas);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 3. GET /api/v1/recetas/:id
export const obtener = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const receta = await obtenerRecetaPorIdModel(id);
    if (!receta) {
      return res.status(404).json({ mensaje: "Receta no encontrada o inactiva" });
    }
    return res.status(200).json(receta);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 4. POST /api/v1/recetas
export const crear = async (req, res) => {
  const {
    codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones
  } = req.body;

  try {
    // Validación de integridad referencial antes de insertar
    const clienteValido = await existeClienteActivoModel(Number(cliente_id));
    if (!clienteValido) {
      return res.status(400).json({ mensaje: "El cliente especificado no existe o está inactivo" });
    }

    const nuevoId = await crearRecetaModel({
      codigo_receta: codigo_receta.trim(),
      cliente_id: Number(cliente_id),
      fecha_evaluacion: fecha_evaluacion.trim(),
      od_esfera: od_esfera.trim(),
      oi_esfera: oi_esfera.trim(),
      dip: dip.trim(),
      diagnostico: diagnostico.trim(),
      observaciones: observaciones?.trim() || null
    });

    return res.status(201).json({
      mensaje: "Receta optométrica registrada correctamente",
      id: nuevoId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código de receta ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 5. PUT /api/v1/recetas/:id
export const actualizar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const {
    codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones
  } = req.body;

  try {
    const clienteValido = await existeClienteActivoModel(Number(cliente_id));
    if (!clienteValido) {
      return res.status(400).json({ mensaje: "El cliente especificado no existe o está inactivo" });
    }

    const afectadas = await actualizarRecetaModel(id, {
      codigo_receta: codigo_receta.trim(),
      cliente_id: Number(cliente_id),
      fecha_evaluacion: fecha_evaluacion.trim(),
      od_esfera: od_esfera.trim(),
      oi_esfera: oi_esfera.trim(),
      dip: dip.trim(),
      diagnostico: diagnostico.trim(),
      observaciones: observaciones?.trim() || null
    });

    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Receta no encontrada o inactiva" });
    }
    return res.status(200).json({ mensaje: "Receta actualizada correctamente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código de receta ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 6. PATCH /api/v1/recetas/:id
export const actualizarParcial = async (req, res) => {
  const id = Number(req.params.id);
  const datos = req.body;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const permitidos = [
    "codigo_receta", "cliente_id", "fecha_evaluacion", "od_esfera", "oi_esfera", "dip", "diagnostico", "observaciones"
  ];
  if (
    !datos || typeof datos !== "object" || Array.isArray(datos) ||
    Object.keys(datos).length === 0 ||
    Object.keys(datos).some((c) => !permitidos.includes(c))
  ) {
    return res.status(400).json({ mensaje: "Envía al menos un campo permitido para modificar" });
  }

  const regexFecha = /^\d{4}-\d{2}-\d{2}$/;
  const limitesTexto = { codigo_receta: 25, od_esfera: 15, oi_esfera: 15, dip: 15, diagnostico: 180 };
  const cambios = [];

  for (const [campo, valor] of Object.entries(datos)) {
    if (campo === "cliente_id") {
      const cliNum = Number(valor);
      if (!Number.isInteger(cliNum) || cliNum <= 0) {
        return res.status(400).json({ mensaje: "cliente_id inválido" });
      }
      if (!(await existeClienteActivoModel(cliNum))) {
        return res.status(400).json({ mensaje: "El cliente especificado no existe o está inactivo" });
      }
      cambios.push([campo, cliNum]);
    } else if (campo === "fecha_evaluacion") {
      if (typeof valor !== "string" || !regexFecha.test(valor.trim()) || isNaN(Date.parse(valor))) {
        return res.status(400).json({ mensaje: "fecha_evaluacion debe tener formato YYYY-MM-DD" });
      }
      cambios.push([campo, valor.trim()]);
    } else if (campo === "observaciones") {
      if (valor === null || valor === "") {
        cambios.push([campo, null]);
      } else if (typeof valor !== "string" || valor.trim().length > 255) {
        return res.status(400).json({ mensaje: "observaciones admite máximo 255 caracteres" });
      } else {
        cambios.push([campo, valor.trim()]);
      }
    } else {
      if (typeof valor !== "string" || !valor.trim() || valor.trim().length > limitesTexto[campo]) {
        return res.status(400).json({ mensaje: `Valor inválido para ${campo}` });
      }
      cambios.push([campo, valor.trim()]);
    }
  }

  try {
    const afectadas = await actualizarParcialRecetaModel(id, cambios);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Receta no encontrada o inactiva" });
    }
    return res.status(200).json({ mensaje: "Receta actualizada parcialmente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código de receta ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 7. DELETE /api/v1/recetas/:id (Eliminación lógica)
export const eliminar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const afectadas = await eliminarRecetaModel(id);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Receta no encontrada o ya inactiva" });
    }
    return res.status(200).json({ mensaje: "Receta eliminada lógicamente" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};