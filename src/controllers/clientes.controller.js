import {
  listarClientesModel,
  resumenClientesModel,
  obtenerClientePorIdModel,
  crearClienteModel,
  actualizarClienteModel,
  actualizarParcialClienteModel,
  eliminarClienteModel
} from "../models/clientes.model.js";

const LIMITE_MAXIMO = 50;

const enteroPositivo = (valor, porDefecto) => {
  if (valor === undefined) return porDefecto;
  if (typeof valor !== "string") return null;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
};

// 1. GET /api/v1/clientes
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
    const { total, filas } = await listarClientesModel(texto, limite, offset);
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

// 2. GET /api/v1/clientes/resumen
export const resumen = async (req, res) => {
  try {
    const filas = await resumenClientesModel();
    return res.status(200).json(filas);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 3. GET /api/v1/clientes/:id
export const obtener = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const cliente = await obtenerClientePorIdModel(id);
    if (!cliente) {
      return res.status(404).json({ mensaje: "Cliente no encontrado o inactivo" });
    }
    return res.status(200).json(cliente);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 4. POST /api/v1/clientes
export const crear = async (req, res) => {
  const { dni, nombres, apellidos, telefono, correo, direccion } = req.body;

  try {
    const nuevoId = await crearClienteModel({
      dni: dni.trim(),
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      telefono: telefono.trim(),
      correo: correo?.trim() || null,
      direccion: direccion.trim()
    });
    return res.status(201).json({
      mensaje: "Cliente registrado correctamente",
      id: nuevoId
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El DNI del cliente ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 5. PUT /api/v1/clientes/:id
export const actualizar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const { dni, nombres, apellidos, telefono, correo, direccion } = req.body;

  try {
    const afectadas = await actualizarClienteModel(id, {
      dni: dni.trim(),
      nombres: nombres.trim(),
      apellidos: apellidos.trim(),
      telefono: telefono.trim(),
      correo: correo?.trim() || null,
      direccion: direccion.trim()
    });

    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado o inactivo" });
    }
    return res.status(200).json({ mensaje: "Cliente actualizado correctamente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El DNI del cliente ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 6. PATCH /api/v1/clientes/:id
export const actualizarParcial = async (req, res) => {
  const id = Number(req.params.id);
  const datos = req.body;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  const permitidos = ["dni", "nombres", "apellidos", "telefono", "correo", "direccion"];
  if (
    !datos || typeof datos !== "object" || Array.isArray(datos) ||
    Object.keys(datos).length === 0 ||
    Object.keys(datos).some((c) => !permitidos.includes(c))
  ) {
    return res.status(400).json({ mensaje: "Envía al menos un campo permitido para modificar" });
  }

  const regexDni = /^\d{8}$/;
  const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const limitesTexto = { nombres: 100, apellidos: 120, telefono: 15, direccion: 200 };
  const cambios = [];

  for (const [campo, valor] of Object.entries(datos)) {
    if (campo === "dni") {
      if (typeof valor !== "string" || !regexDni.test(valor.trim())) {
        return res.status(400).json({ mensaje: "El dni debe tener exactamente 8 dígitos numéricos" });
      }
      cambios.push([campo, valor.trim()]);
    } else if (campo === "correo") {
      if (valor === null || valor === "") {
        cambios.push([campo, null]);
      } else if (typeof valor !== "string" || valor.trim().length > 150 || !regexCorreo.test(valor.trim())) {
        return res.status(400).json({ mensaje: "Formato de correo electrónico inválido" });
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
    const afectadas = await actualizarParcialClienteModel(id, cambios);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado o inactivo" });
    }
    return res.status(200).json({ mensaje: "Cliente actualizado parcialmente" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "El DNI del cliente ya existe" });
    }
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};

// 7. DELETE /api/v1/clientes/:id (Eliminación lógica)
export const eliminar = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return res.status(400).json({ mensaje: "ID inválido" });
  }

  try {
    const afectadas = await eliminarClienteModel(id);
    if (afectadas === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado o ya inactivo" });
    }
    return res.status(200).json({ mensaje: "Cliente eliminado lógicamente" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};