import pool from "../config/db.js";

// 1. Listado completo (solo activas=1, con JOIN a clientes y productos, búsqueda y paginación)
export const listarOrdenesModel = async (buscar, limite, offset) => {
  const condiciones = ["o.activo = 1"];
  const valores = [];

  if (buscar) {
    condiciones.push(
      "(o.numero_orden LIKE ? OR o.tipo_servicio LIKE ? OR o.estado_orden LIKE ? OR c.nombres LIKE ? OR c.apellidos LIKE ? OR p.marca LIKE ?)"
    );
    const patron = `%${buscar}%`;
    valores.push(patron, patron, patron, patron, patron, patron);
  }

  const where = "WHERE " + condiciones.join(" AND ");

  const [conteo] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM sti_g04_ordenes o
     INNER JOIN sti_g04_clientes c ON c.id = o.cliente_id
     INNER JOIN sti_g04_productos p ON p.id = o.producto_id
     ${where}`,
    valores
  );

  const [filas] = await pool.query(
    `SELECT o.id, o.numero_orden,
            o.cliente_id, CONCAT(c.nombres, ' ', c.apellidos) AS cliente_nombre, c.dni AS cliente_dni,
            o.producto_id, CONCAT(p.marca, ' ', p.modelo) AS producto_nombre, p.codigo_sku AS producto_sku,
            o.tipo_servicio, DATE_FORMAT(o.fecha_entrega, '%Y-%m-%d') AS fecha_entrega,
            o.costo_total, o.estado_orden, o.activo
     FROM sti_g04_ordenes o
     INNER JOIN sti_g04_clientes c ON c.id = o.cliente_id
     INNER JOIN sti_g04_productos p ON p.id = o.producto_id
     ${where}
     ORDER BY o.id ASC
     LIMIT ? OFFSET ?`,
    [...valores, limite, offset]
  );

  return { total: conteo[0].total, filas };
};

// 2. Listado corto (/resumen) para listas desplegables
export const resumenOrdenesModel = async () => {
  const [filas] = await pool.execute(
    `SELECT o.id, CONCAT(o.numero_orden, ' - ', o.tipo_servicio, ' (', o.estado_orden, ')') AS nombre
     FROM sti_g04_ordenes o
     WHERE o.activo = 1
     ORDER BY o.id DESC`
  );
  return filas;
};

// 3. Consultar una orden activa por ID
export const obtenerOrdenPorIdModel = async (id) => {
  const [filas] = await pool.execute(
    `SELECT o.id, o.numero_orden,
            o.cliente_id, CONCAT(c.nombres, ' ', c.apellidos) AS cliente_nombre, c.dni AS cliente_dni,
            o.producto_id, CONCAT(p.marca, ' ', p.modelo) AS producto_nombre, p.codigo_sku AS producto_sku,
            o.tipo_servicio, DATE_FORMAT(o.fecha_entrega, '%Y-%m-%d') AS fecha_entrega,
            o.costo_total, o.estado_orden, o.activo
     FROM sti_g04_ordenes o
     INNER JOIN sti_g04_clientes c ON c.id = o.cliente_id
     INNER JOIN sti_g04_productos p ON p.id = o.producto_id
     WHERE o.id = ? AND o.activo = 1`,
    [id]
  );
  return filas[0];
};

// Validaciones de llaves foráneas activas
export const existeClienteActivoModel = async (clienteId) => {
  const [filas] = await pool.execute(
    `SELECT id FROM sti_g04_clientes WHERE id = ? AND activo = 1`,
    [clienteId]
  );
  return filas.length > 0;
};

export const existeProductoActivoModel = async (productoId) => {
  const [filas] = await pool.execute(
    `SELECT id FROM sti_g04_productos WHERE id = ? AND activo = 1`,
    [productoId]
  );
  return filas.length > 0;
};

// 4. Registrar nueva orden
export const crearOrdenModel = async ({
  numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden
}) => {
  const [resultado] = await pool.execute(
    `INSERT INTO sti_g04_ordenes
       (numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden]
  );
  return resultado.insertId;
};

// 5. Edición completa (PUT)
export const actualizarOrdenModel = async (
  id,
  { numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden }
) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_ordenes
     SET numero_orden = ?, cliente_id = ?, producto_id = ?, tipo_servicio = ?,
         fecha_entrega = ?, costo_total = ?, estado_orden = ?
     WHERE id = ? AND activo = 1`,
    [numero_orden, cliente_id, producto_id, tipo_servicio, fecha_entrega, costo_total, estado_orden, id]
  );
  return resultado.affectedRows;
};

// 6. Edición parcial (PATCH)
export const actualizarParcialOrdenModel = async (id, cambios) => {
  const asignaciones = cambios.map(([campo]) => `${campo} = ?`).join(", ");
  const valores = cambios.map(([, valor]) => valor);

  const [resultado] = await pool.execute(
    `UPDATE sti_g04_ordenes SET ${asignaciones} WHERE id = ? AND activo = 1`,
    [...valores, id]
  );
  return resultado.affectedRows;
};

// 7. Eliminación lógica (DELETE)
export const eliminarOrdenModel = async (id) => {
  const [resultado] = await pool.execute(
    `UPDATE sti_g04_ordenes SET activo = 0 WHERE id = ? AND activo = 1`,
    [id]
  );
  return resultado.affectedRows;
};