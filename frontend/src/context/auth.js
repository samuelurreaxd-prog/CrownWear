import { useContext } from "react";
import { AuthContext } from "./AuthValue";

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider.");
  }
  return context;
}

export function rutaInicial(usuario) {
  return usuario?.rol === "Cliente" ? "/mercado" : "/dashboard";
}
