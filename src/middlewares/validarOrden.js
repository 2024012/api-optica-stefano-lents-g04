export const validarOrden = (req, res, next) => {
  const {
    numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden
  } = req.body ?? {};
  const errores = [];

  const regexFecha = /^\d{4}-\d{2}-\d{2}$/;
  const estadosValidos = ["PENDIENTE", "EN_TALLER", "LISTO", "ENTREGADO"];

  if (typeof numero_orden !== "string" || !numero_orden.trim()) {
    errores.push("El numero_orden es obligatorio");
  } else if (numero_orden.trim().length > 25) {
    errores.push("El numero_orden admite máximo 25 caracteres");
  }

  const clienteNum = Number(cliente_id);
  if (!Number.isInteger(clienteNum) || clienteNum <= 0) {
    errores.push("El cliente_id debe ser un número entero positivo");
  }

  const productoNum = Number(producto_id);
  if (!Number.isInteger(productoNum) || productoNum <= 0) {
    errores.push("El producto_id debe ser un número entero positivo");
  }

  if (typeof tipo_servicio !== "string" || !tipo_servicio.trim()) {
    errores.push("El tipo_servicio es obligatorio");
  } else if (tipo_servicio.trim().length > 80) {
    errores.push("El tipo_servicio admite máximo 80 caracteres");
  }

  if (typeof fecha_entrega !== "string" || !regexFecha.test(fecha_entrega.trim()) || isNaN(Date.parse(fecha_entrega))) {
    errores.push("La fecha_entrega es obligatoria en formato YYYY-MM-DD");
  }

  const costoNum = Number(costo_total);
  if (costo_total === undefined || costo_total === "" || !Number.isFinite(costoNum) || costoNum <= 0) {
    errores.push("El costo_total debe ser un número mayor a 0");
  }

  if (req.method === "PUT" && !estadosValidos.includes(estado_orden)) {
    errores.push(`estado_orden es obligatorio y debe ser: ${estadosValidos.join(", ")}`);
  } else if (estado_orden !== undefined && !estadosValidos.includes(estado_orden)) {
    errores.push(`estado_orden debe ser uno de: ${estadosValidos.join(", ")}`);
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};