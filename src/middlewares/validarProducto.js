export const validarProducto = (req, res, next) => {
  const { codigo_sku, tipo, marca, modelo, material, precio_venta, stock } = req.body ?? {};
  const errores = [];

  if (typeof codigo_sku !== "string" || !codigo_sku.trim()) {
    errores.push("El codigo_sku es obligatorio");
  } else if (codigo_sku.trim().length > 25) {
    errores.push("El codigo_sku admite máximo 25 caracteres");
  }

  if (typeof tipo !== "string" || !tipo.trim()) {
    errores.push("El tipo es obligatorio");
  } else if (tipo.trim().length > 60) {
    errores.push("El tipo admite máximo 60 caracteres");
  }

  if (typeof marca !== "string" || !marca.trim()) {
    errores.push("La marca es obligatoria");
  } else if (marca.trim().length > 60) {
    errores.push("La marca admite máximo 60 caracteres");
  }

  if (typeof modelo !== "string" || !modelo.trim()) {
    errores.push("El modelo es obligatorio");
  } else if (modelo.trim().length > 80) {
    errores.push("El modelo admite máximo 80 caracteres");
  }

  if (typeof material !== "string" || !material.trim()) {
    errores.push("El material es obligatorio");
  } else if (material.trim().length > 60) {
    errores.push("El material admite máximo 60 caracteres");
  }

  const precioNum = Number(precio_venta);
  if (precio_venta === undefined || precio_venta === "" || !Number.isFinite(precioNum) || precioNum <= 0) {
    errores.push("El precio_venta debe ser un número mayor a 0");
  }

  const stockNum = Number(stock);
  if (stock === undefined || stock === "" || !Number.isInteger(stockNum) || stockNum < 0) {
    errores.push("El stock debe ser un número entero mayor o igual a 0");
  }

  if (errores.length > 0) {
    return res.status(400).json({ mensaje: "Datos inválidos", errores });
  }

  next();
};