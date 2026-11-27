export const validarReceta = (req, res, next) => {
  const {
    codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones
  } = req.body ?? {};
  const errores = [];

  const regexFecha = /^\d{4}-\d{2}-\d{2}$/;

  if (typeof codigo_receta !== "string" || !codigo_receta.trim()) {
    errores.push("El codigo_receta es obligatorio");
  } else if (codigo_receta.trim().length > 25) {
    errores.push("El codigo_receta admite máximo 25 caracteres");
  }

  const clienteNum = Number(cliente_id);
  if (!Number.isInteger(clienteNum) || clienteNum <= 0) {
    errores.push("El cliente_id debe ser un número entero positivo");
  }

  if (typeof fecha_evaluacion !== "string" || !regexFecha.test(fecha_evaluacion.trim()) || isNaN(Date.parse(fecha_evaluacion))) {
    errores.push("La fecha_evaluacion es obligatoria en formato YYYY-MM-DD");
  }

  if (typeof od_esfera !== "string" || !od_esfera.trim() || od_esfera.trim().length > 15) {
    errores.push("La medida od_esfera es obligatoria (máximo 15 caracteres)");
  }

  if (typeof oi_esfera !== "string" || !oi_esfera.trim() || oi_esfera.trim().length > 15) {
    errores.push("La medida oi_esfera es obligatoria (máximo 15 caracteres)");
  }

  if (typeof dip !== "string" || !dip.trim() || dip.trim().length > 15) {
    errores.push("La medida dip es obligatoria (máximo 15 caracteres)");
  }

  if (typeof diagnostico !== "string" || !diagnostico.trim()) {
    errores.push("El diagnóstico es obligatorio");
  } else if (diagnostico.trim().length > 180) {
    errores.push("El diagnóstico admite máximo 180 caracteres");
  }

  if (observaciones !== undefined && observaciones !== null && typeof observaciones === "string") {
    if (observaciones.trim().length > 255) {
      errores.push("Las observaciones admiten máximo 255 caracteres");
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};