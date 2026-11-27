import {
  listarOrdenesModel,
  resumenOrdenesModel,
  obtenerOrdenPorIdModel,
  existeClienteActivoModel,
  existeProductoActivoModel,
  crearOrdenModel,
  actualizarOrdenModel,
  actualizarParcialOrdenModel,
  eliminarOrdenModel
} from "../models/ordenes.model.js";

const LIMITE_MAXIMO = 50;
const ESTADOS_VALIDOS = ["PENDIENTE", "EN_TALLER", "LISTO", "ENTREGADO"];

const enteroPositivo = (valor, porDefecto) => {
  if (valor === undefined) return porDefecto;
  if (typeof valor !== "string") return null;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

// 1. GET /api/v1/ordenes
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
    const { total, filas } = await listarOrdenesModel(texto, limite, offset);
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

// 2. GET /api/v1/ordenes/resumen
export const resumen = async (req, res) => {
  try {
    const filas = await resumenOrdenesModel();
    return res.status(200).json(filas);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 3. GET /api/v1/ordenes/:id
export const obtener = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const orden = await obtenerOrdenPorIdModel(id);
    if (!orden) {
      return res.status(404).json({ mensaje: "Orden no encontrada o inactiva" });
    }
    return res.status(200).json(orden);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 4. POST /api/v1/ordenes
export const crear = async (req, res) => {
  const {
    numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden
  } = req.body;

  try {
    if (!(await existeClienteActivoModel(Number(cliente_id)))) {
      return res.status(400).json({ mensaje: "El cliente especificado no existe o está inactivo" });
    }
    if (!(await existeProductoActivoModel(Number(producto_id)))) {
      return res.status(400).json({ mensaje: "El producto especificado no existe o está inactivo" });
    }

    const nuevoId = await crearOrdenModel({
      numero_orden: numero_orden.trim(),
      cliente_id: Number(cliente_id),
      producto_id: Number(producto_id),
      tipo_servicio: tipo_servicio.trim(),
      fecha_entrega: fecha_entrega.trim(),
      costo_total: Number(costo_total),
      estado_orden: estado_orden || "PENDIENTE"
    });

    return res.status(201).json({
      mensaje: "Orden técnica registrada correctamente",
      id: nuevoId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El número de orden ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 5. PUT /api/v1/ordenes/:id
export const actualizar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const {
    numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden
  } = req.body;

  try {
    if (!(await existeClienteActivoModel(Number(cliente_id)))) {
      return res.status(400).json({ mensaje: "El cliente especificado no existe o está inactivo" });
    }
    if (!(await existeProductoActivoModel(Number(producto_id)))) {
      return res.status(400).json({ mensaje: "El producto especificado no existe o está inactivo" });
    }

    const afectadas = await actualizarOrdenModel(id, {
      numero_orden: numero_orden.trim(),
      cliente_id: Number(cliente_id),
      producto_id: Number(producto_id),
      tipo_servicio: tipo_servicio.trim(),
      fecha_entrega: fecha_entrega.trim(),
      costo_total: Number(costo_total),
      estado_orden
    });

    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Orden no encontrada o inactiva" });
    }
    return res.status(200).json({ mensaje: "Orden actualizada correctamente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El número de orden ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 6. PATCH /api/v1/ordenes/:id
export const actualizarParcial = async (req, res) => {
  const id = Number(req.params.id);
  const datos = req.body;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const permitidos = [
    "numero_orden", "cliente_id", "producto_id", "tipo_servicio", "fecha_entrega", "costo_total", "estado_orden"
  ];
  if (
    !datos || typeof datos !== "object" || Array.isArray(datos) ||
    Object.keys(datos).length === 0 ||
    Object.keys(datos).some((c) => !permitidos.includes(c))
  ) {
    return res.status(400).json({ mensaje: "Envía al menos un campo permitido para modificar" });
  }

  const regexFecha = /^\d{4}-\d{2}-\d{2}$/;
  const cambios = [];

  for (const [campo, valor] of Object.entries(datos)) {
    if (campo === "cliente_id") {
      const cliNum = Number(valor);
      if (!Number.isInteger(cliNum) || cliNum <= 0 || !(await existeClienteActivoModel(cliNum))) {
        return res.status(400).json({ mensaje: "El cliente especificado es inválido o está inactivo" });
      }
      cambios.push([campo, cliNum]);
    } else if (campo === "producto_id") {
      const prodNum = Number(valor);
      if (!Number.isInteger(prodNum) || prodNum <= 0 || !(await existeProductoActivoModel(prodNum))) {
        return res.status(400).json({ mensaje: "El producto especificado es inválido o está inactivo" });
      }
      cambios.push([campo, prodNum]);
    } else if (campo === "fecha_entrega") {
      if (typeof valor !== "string" || !regexFecha.test(valor.trim()) || isNaN(Date.parse(valor))) {
        return res.status(400).json({ mensaje: "fecha_entrega debe tener formato YYYY-MM-DD" });
      }
      cambios.push([campo, valor.trim()]);
    } else if (campo === "costo_total") {
      const costo = Number(valor);
      if (valor === "" || !Number.isFinite(costo) || costo <= 0) {
        return res.status(400).json({ mensaje: "costo_total debe ser mayor a 0" });
      }
      cambios.push([campo, costo]);
    } else if (campo === "estado_orden") {
      if (!ESTADOS_VALIDOS.includes(valor)) {
        return res.status(400).json({ mensaje: `estado_orden debe ser: ${ESTADOS_VALIDOS.join(", ")}` });
      }
      cambios.push([campo, valor]);
    } else if (campo === "numero_orden") {
      if (typeof valor !== "string" || !valor.trim() || valor.trim().length > 25) {
        return res.status(400).json({ mensaje: "numero_orden inválido (máximo 25 caracteres)" });
      }
      cambios.push([campo, valor.trim()]);
    } else if (campo === "tipo_servicio") {
      if (typeof valor !== "string" || !valor.trim() || valor.trim().length > 80) {
        return res.status(400).json({ mensaje: "tipo_servicio inválido (máximo 80 caracteres)" });
      }
      cambios.push([campo, valor.trim()]);
    }
  }

  try {
    const afectadas = await actualizarParcialOrdenModel(id, cambios);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Orden no encontrada o inactiva" });
    }
    return res.status(200).json({ mensaje: "Orden actualizada parcialmente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El número de orden ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 7. DELETE /api/v1/ordenes/:id (Eliminación lógica)
export const eliminar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const afectadas = await eliminarOrdenModel(id);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Orden no encontrada o ya inactiva" });
    }
    return res.status(200).json({ mensaje: "Orden eliminada lógicamente" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};