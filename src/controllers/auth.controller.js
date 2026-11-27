import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { buscarUsuarioPorNombre } from "../models/auth.model.js";

export const login = async (req, res) => {
  const { usuario, password } = req.body ?? {};

  if (typeof usuario !== "string" || !usuario.trim() || typeof password !== "string" || !password.trim()) {
    return res.status(400).json({ mensaje: "Usuario y contraseña son obligatorios" });
  }

  try {
    const user = await buscarUsuarioPorNombre(usuario.trim());

    if (!user || user.activo !== 1 || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ mensaje: "Credenciales incorrectas" });
    }

    const token = jwt.sign(
      {
        id: user.id,
        usuario: user.usuario,
        rol: user.rol
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || "2h" }
    );

    return res.status(200).json({
      token,
      usuario: user.usuario,
      nombre_completo: `${user.nombres} ${user.apellidos}`,
      rol: user.rol
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ mensaje: "Error interno del servidor" });
  }
};