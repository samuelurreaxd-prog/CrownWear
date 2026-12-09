import { useState } from "react";
import { apiRequest } from "../services/api";
import { AuthContext } from "./AuthValue";
const ROLES = ["Cliente", "Empleado", "Administrador"];
const STORAGE_KEY = "crownwearUsuario";

function isValidUser(user) {
  return (
    user &&
    Number.isInteger(user.id) &&
    ROLES.includes(user.rol) &&
    user.estado === "Activo"
  );
}

function readStoredUser() {
  const storedUser = localStorage.getItem(STORAGE_KEY);
  if (!storedUser) return null;

  try {
    const user = JSON.parse(storedUser);
    if (isValidUser(user)) return user;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }

  localStorage.removeItem(STORAGE_KEY);
  return null;
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(readStoredUser);

  async function iniciarSesion(credenciales) {
    const user = await apiRequest("/login", {
      method: "POST",
      body: JSON.stringify(credenciales),
    });

    if (!isValidUser(user)) {
      throw new Error("El servidor devolvió datos de usuario no válidos.");
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    setUsuario(user);
    return user;
  }

  function cerrarSesion() {
    localStorage.removeItem(STORAGE_KEY);
    setUsuario(null);
  }

  function actualizarUsuario(user) {
    if (!isValidUser(user)) {
      throw new Error("El servidor devolvió datos de usuario no válidos.");
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    setUsuario(user);
  }

  return (
    <AuthContext.Provider
      value={{ usuario, iniciarSesion, cerrarSesion, actualizarUsuario }}
    >
      {children}
    </AuthContext.Provider>
  );
}
