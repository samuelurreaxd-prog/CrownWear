const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

export async function apiRequest(path, { user, headers, ...options } = {}) {
  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");

  if (options.body && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (user) {
    requestHeaders.set("X-Usuario-Id", String(user.id));
    requestHeaders.set("X-Rol", user.rol);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers: requestHeaders });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "No se pudo conectar con el servidor. Verifica que el backend esté ejecutándose.",
        { cause: error },
      );
    }
    throw error;
  }

  const body = await response.text();
  const data = body ? JSON.parse(body) : null;

  if (!response.ok) {
    const detail = data?.detail;
    const message = Array.isArray(detail)
      ? detail.map((item) => item.msg).join(". ")
      : detail;
    throw new Error(message || `Error del servidor (${response.status}).`);
  }

  return data;
}
