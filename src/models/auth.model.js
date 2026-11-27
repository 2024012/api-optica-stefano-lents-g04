import pool from "../config/db.js";

export const buscarUsuarioPorNombre = async (usuario) => {
  const [filas] = await pool.execute(
    `SELECT u.id, u.usuario, u.nombres, u.apellidos, u.password_hash, u.activo, r.codigo AS rol
     FROM sti_g04_usuarios u
     INNER JOIN sti_g04_roles r ON r.id = u.rol_id
     WHERE u.usuario = ?`,
    [usuario]
  );
  return filas[0];
};