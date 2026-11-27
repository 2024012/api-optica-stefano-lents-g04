import pool from "../config/db.js";

// 1. Listado completo (solo activas=1, con datos del cliente vía JOIN, búsqueda y paginación)
export const listarRecetasModel = async (buscar, limite, offset) => {
  const condiciones = ["r.activo = 1"];
  const valores = [];

  if (buscar) {
    condiciones.push(
      "(r.codigo_receta LIKE ? OR r.diagnostico LIKE ? OR c.dni LIKE ? OR c.nombres LIKE ? OR c.apellidos LIKE ?)"
    );
    const patron = `%${buscar}%`;
    valores.push(patron, patron, patron, patron, patron);
  }

  const where = "WHERE " + condiciones.join(" AND ");

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g04_recetas r
     INNER JOIN sti_g04_clientes c ON c.id = r.cliente_id
     ${where}`,
    valores
  );

  const [filas] = await pool.query(
    `SELECT r.id, r.codigo_receta, r.cliente_id,
            CONCAT(c.nombres, ' ', c.apellidos) AS cliente_nombre,
            c.dni AS cliente_dni,
            DATE_FORMAT(r.fecha_evaluacion, '%Y-%m-%d') AS fecha_evaluacion,
            r.od_esfera, r.oi_esfera, r.dip, r.diagnostico, r.observaciones, r.activo
     FROM sti_g04_recetas r
     INNER JOIN sti_g04_clientes c ON c.id = r.cliente_id
     ${where}
     ORDER BY r.id ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { total: conteo[0].total, filas };
};

// 2. Listado corto (/resumen) para listas desplegables
export const resumenRecetasModel = async () => {
  const [filas] = await pool.execute(
    `SELECT r.id, CONCAT(r.codigo_receta, ' - ', c.nombres, ' ', c.apellidos) AS nombre
     FROM sti_g04_recetas r
     INNER JOIN sti_g04_clientes c ON c.id = r.cliente_id
     WHERE r.activo = 1
     ORDER BY r.id DESC`
  );
  return filas;
};

// 3. Consultar una receta activa por ID
export const obtenerRecetaPorIdModel = async (id) => {
  const [filas] = await pool.execute(
    `SELECT r.id, r.codigo_receta, r.cliente_id,
            CONCAT(c.nombres, ' ', c.apellidos) AS cliente_nombre,
            c.dni AS cliente_dni,
            DATE_FORMAT(r.fecha_evaluacion, '%Y-%m-%d') AS fecha_evaluacion,
            r.od_esfera, r.oi_esfera, r.dip, r.diagnostico, r.observaciones, r.activo
     FROM sti_g04_recetas r
     INNER JOIN sti_g04_clientes c ON c.id = r.cliente_id
     WHERE r.id = ? AND r.activo = 1`,
    [id]
  );
  return filas[0];
};

// Verificar que el cliente FK exista y esté activo antes de insertar/actualizar
export const existeClienteActivoModel = async (clienteId) => {
  const [filas] = await pool.execute(
    `SELECT id FROM sti_g04_clientes WHERE id = ? AND activo = 1`,
    [clienteId]
  );
  return filas.length > 0;
};

// 4. Registrar nueva receta
export const crearRecetaModel = async ({
  codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones
}) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_recetas
       (codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones]
  );
  return resultado.insertId;
};

// 5. Edición completa (PUT)
export const actualizarRecetaModel = async (
  id,
  { codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones }
) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_recetas
     SET codigo_receta = ?, cliente_id = ?, fecha_evaluacion = ?,
         od_esfera = ?, oi_esfera = ?, dip = ?, diagnostico = ?, observaciones = ?
     WHERE id = ? AND activo = 1`,
    [codigo_receta, cliente_id, fecha_evaluacion, od_esfera, oi_esfera, dip, diagnostico, observaciones, id]
  );
  return resultado.affectedRows;
};

// 6. Edición parcial (PATCH)
export const actualizarParcialRecetaModel = async (id, cambios) => {
  const asignaciones = cambios.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = cambios.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_recetas SET ${asignaciones} WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

// 7. Eliminación lógica (DELETE)
export const eliminarRecetaModel = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_recetas SET activo = 0 WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};