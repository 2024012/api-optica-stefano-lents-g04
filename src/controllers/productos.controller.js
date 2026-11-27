import {
  listarProductosModel,
  resumenProductosModel,
  obtenerProductoPorIdModel,
  crearProductoModel,
  actualizarProductoModel,
  actualizarParcialProductoModel,
  eliminarProductoModel
} from "../models/productos.model.js";

const LIMITE_MAXIMO = 50;

const enteroPositivo = (valor, porDefecto) => {
  if (valor === undefined) return porDefecto;
  if (typeof valor !== "string") return null;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

// 1. GET /api/v1/productos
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
    const { total, filas } = await listarProductosModel(texto, limite, offset);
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

// 2. GET /api/v1/productos/resumen
export const resumen = async (req, res) => {
  try {
    const filas = await resumenProductosModel();
    return res.status(200).json(filas);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 3. GET /api/v1/productos/:id
export const obtener = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const producto = await obtenerProductoPorIdModel(id);
    if (!producto) {
      return res.status(404).json({ mensaje: "Producto no encontrado o inactivo" });
    }
    return res.status(200).json(producto);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 4. POST /api/v1/productos
export const crear = async (req, res) => {
  const { codigo_sku, tipo, marca, modelo, material, precio_venta, stock } = req.body;

  try {
    const nuevoId = await crearProductoModel({
      codigo_sku: codigo_sku.trim(),
      tipo: tipo.trim(),
      marca: marca.trim(),
      modelo: modelo.trim(),
      material: material.trim(),
      precio_venta: Number(precio_venta),
      stock: Number(stock)
    });
    return res.status(201).json({
      mensaje: "Producto registrado correctamente",
      id: nuevoId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código SKU ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 5. PUT /api/v1/productos/:id
export const actualizar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const { codigo_sku, tipo, marca, modelo, material, precio_venta, stock } = req.body;

  try {
    const afectadas = await actualizarProductoModel(id, {
      codigo_sku: codigo_sku.trim(),
      tipo: tipo.trim(),
      marca: marca.trim(),
      modelo: modelo.trim(),
      material: material.trim(),
      precio_venta: Number(precio_venta),
      stock: Number(stock)
    });

    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Producto no encontrado o inactivo" });
    }
    return res.status(200).json({ mensaje: "Producto actualizado correctamente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código SKU ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 6. PATCH /api/v1/productos/:id
export const actualizarParcial = async (req, res) => {
  const id = Number(req.params.id);
  const datos = req.body;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const permitidos = ["codigo_sku", "tipo", "marca", "modelo", "material", "precio_venta", "stock"];
  if (
    !datos || typeof datos !== "object" || Array.isArray(datos) ||
    Object.keys(datos).length === 0 ||
    Object.keys(datos).some((c) => !permitidos.includes(c))
  ) {
    return res.status(400).json({ mensaje: "Envía al menos un campo permitido para modificar" });
  }

  const limitesTexto = { codigo_sku: 25, tipo: 60, marca: 60, modelo: 80, material: 60 };
  const cambios = [];

  for (const [campo, valor] of Object.entries(datos)) {
    if (campo === "precio_venta") {
      const precio = Number(valor);
      if (valor === "" || !Number.isFinite(precio) || precio <= 0) {
        return res.status(400).json({ mensaje: "precio_venta debe ser mayor a 0" });
      }
      cambios.push([campo, precio]);
    } else if (campo === "stock") {
      const stk = Number(valor);
      if (valor === "" || !Number.isInteger(stk) || stk < 0) {
        return res.status(400).json({ mensaje: "stock debe ser un entero mayor o igual a 0" });
      }
      cambios.push([campo, stk]);
    } else {
      if (typeof valor !== "string" || !valor.trim() || valor.trim().length > limitesTexto[campo]) {
        return res.status(400).json({ mensaje: `Valor inválido para ${campo}` });
      }
      cambios.push([campo, valor.trim()]);
    }
  }

  try {
    const afectadas = await actualizarParcialProductoModel(id, cambios);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Producto no encontrado o inactivo" });
    }
    return res.status(200).json({ mensaje: "Producto actualizado parcialmente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El código SKU ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 7. DELETE /api/v1/productos/:id (Eliminación lógica)
export const eliminar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const afectadas = await eliminarProductoModel(id);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Producto no encontrado o ya inactivo" });
    }
    return res.status(200).json({ mensaje: "Producto eliminado lógicamente" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};