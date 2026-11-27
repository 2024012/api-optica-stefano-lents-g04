import pool from "../config/db.js";

// 1. Listado completo (solo activos=1, con búsqueda y paginación)
export const listarClientesModel = async (buscar, limite, offset) => {
  const condiciones = ["activo = 1"];
  const valores = [];

  if (buscar) {
    condiciones.push("(dni LIKE ? OR nombres LIKE ? OR apellidos LIKE ? OR telefono LIKE ? OR correo LIKE ?)");
    const patron = `%${buscar}%`;
    valores.push(patron, patron, patron, patron, patron);
  }

  const where = "WHERE " + condiciones.join(" AND ");

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total FROM sti_g04_clientes ${where}`,
    valores
  );

  const [filas] = await pool.query(
    `SELECT id, dni, nombres, apellidos, telefono, correo, direccion, activo
     FROM sti_g04_clientes ${where}
     ORDER BY id ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { total: conteo[0].total, filas };
};

// 2. Listado corto (/resumen) para listas desplegables (usado en Recetas y Órdenes)
export const resumenClientesModel = async () => {
  const [filas] = await pool.execute(
    `SELECT id, CONCAT(nombres, ' ', apellidos, ' (DNI: ', dni, ')') AS nombre
     FROM sti_g04_clientes
     WHERE activo = 1
     ORDER BY apellidos ASC, nombres ASC`
  );
  return filas;
};

// 3. Consultar un cliente activo por ID
export const obtenerClientePorIdModel = async (id) => {
  const [filas] = await pool.execute(
    `SELECT id, dni, nombres, apellidos, telefono, correo, direccion, activo
     FROM sti_g04_clientes
     WHERE id = ? AND activo = 1`,
    [id]
  );
  return filas[0];
};

// 4. Registrar nuevo cliente
export const crearClienteModel = async ({ dni, nombres, apellidos, telefono, correo, direccion }) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_clientes (dni, nombres, apellidos, telefono, correo, direccion)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [dni, nombres, apellidos, telefono, correo, direccion]
  );
  return resultado.insertId;
};

// 5. Edición completa (PUT)
export const actualizarClienteModel = async (id, { dni, nombres, apellidos, telefono, correo, direccion }) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_clientes
     SET dni = ?, nombres = ?, apellidos = ?, telefono = ?, correo = ?, direccion = ?
     WHERE id = ? AND activo = 1`,
    [dni, nombres, apellidos, telefono, correo, direccion, id]
  );
  return resultado.affectedRows;
};

// 6. Edición parcial (PATCH)
export const actualizarParcialClienteModel = async (id, cambios) => {
  const asignaciones = cambios.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = cambios.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_clientes SET ${asignaciones} WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

// 7. Eliminación lógica (DELETE)
export const eliminarClienteModel = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_clientes SET activo = 0 WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};