import pool from "../config/db.js";

// 1. Listado completo (solo activos=1, con búsqueda y paginación)
export const listarProductosModel = async (buscar, limite, offset) => {
  const condiciones = ["activo = 1"];
  const valores = [];

  if (buscar) {
    condiciones.push("(codigo_sku LIKE ? OR tipo LIKE ? OR marca LIKE ? OR modelo LIKE ? OR material LIKE ?)");
    const patron = `%${buscar}%`;
    valores.push(patron, patron, patron, patron, patron);
  }

  const where = "WHERE " + condiciones.join(" AND ");

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total FROM sti_g04_productos ${where}`,
    valores
  );

  const [filas] = await pool.query(
    `SELECT id, codigo_sku, tipo, marca, modelo, material, precio_venta, stock, activo
     FROM sti_g04_productos ${where}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { total: conteo[0].total, filas };
};

// 2. Listado corto (/resumen) para listas desplegables (select)
export const resumenProductosModel = async () => {
  const [filas] = await pool.execute(
    `SELECT id, CONCAT(marca, ' ', modelo, ' (', codigo_sku, ')') AS nombre
     FROM sti_g04_productos
     WHERE activo = 1
     ORDER BY marca ASC, modelo ASC`
  );
  return filas;
};

// 3. Consultar un registro activo por ID
export const obtenerProductoPorIdModel = async (id) => {
  const [filas] = await pool.execute(
    `SELECT id, codigo_sku, tipo, marca, modelo, material, precio_venta, stock, activo
     FROM sti_g04_productos
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return filas[0];
};

// 4. Registrar nuevo producto
export const crearProductoModel = async ({ codigo_sku, tipo, marca, modelo, material, precio_venta, stock }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_productos (codigo_sku, tipo, marca, modelo, material, precio_venta, stock)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [codigo_sku, tipo, marca, modelo, material, precio_venta, stock]
  );
  return resultado.insertId;
};

// 5. Edición completa (PUT)
export const actualizarProductoModel = async (id, { codigo_sku, tipo, marca, modelo, material, precio_venta, stock }) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_productos
     SET codigo_sku = ?, tipo = ?, marca = ?, modelo = ?, material = ?, precio_venta = ?, stock = ?
     WHERE id = ? AND activo = 1`,
    [codigo_sku, tipo, marca, modelo, material, precio_venta, stock, id]
  );
  return resultado.affectedRows;
};

// 6. Edición parcial (PATCH)
export const actualizarParcialProductoModel = async (id, cambios) => {
  const asignaciones = cambios.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = cambios.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_productos SET ${asignaciones} WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

// 7. Eliminación lógica (DELETE)
export const eliminarProductoModel = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_productos SET activo = 0 WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};