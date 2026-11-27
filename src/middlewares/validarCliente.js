export const validarCliente = (req, res, next) => {
  const { dni, nombres, apellidos, telefono, correo, direccion } = req.body ?? {};
  const errores = [];

  const regexDni = /^\d{8}$/;
  const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (typeof dni !== "string" || !regexDni.test(dni.trim())) {
    errores.push("El dni debe tener exactamente 8 dígitos numéricos");
  }

  if (typeof nombres !== "string" || !nombres.trim()) {
    errores.push("Los nombres son obligatorios");
  } else if (nombres.trim().length > 100) {
    errores.push("Los nombres admiten máximo 100 caracteres");
  }

  if (typeof apellidos !== "string" || !apellidos.trim()) {
    errores.push("Los apellidos son obligatorios");
  } else if (apellidos.trim().length > 120) {
    errores.push("Los apellidos admiten máximo 120 caracteres");
  }

  if (typeof telefono !== "string" || !telefono.trim()) {
    errores.push("El teléfono es obligatorio");
  } else if (telefono.trim().length > 15) {
    errores.push("El teléfono admite máximo 15 caracteres");
  }

  // Correo es opcional (NULL en BD), pero si viene texto debe tener formato válido
  if (correo !== undefined && correo !== null && String(correo).trim() !== "") {
    if (typeof correo !== "string" || correo.trim().length > 150) {
      errores.push("El correo admite máximo 150 caracteres");
    } else if (!regexCorreo.test(correo.trim())) {
      errores.push("El correo electrónico no tiene un formato válido");
    }
  }

  if (typeof direccion !== "string" || !direccion.trim()) {
    errores.push("La dirección es obligatoria");
  } else if (direccion.trim().length > 200) {
    errores.push("La dirección admite máximo 200 caracteres");
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};