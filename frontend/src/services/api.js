const API_URL = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const DEFAULT_LOCAL_API_URL = "http://localhost:8000";
const DEFAULT_PRODUCTION_API_URL = "https://crownwear0.onrender.com";
const REQUEST_TIMEOUT_MS = 60_000;

export async function apiRequest(path, { user, headers, signal, ...options } = {}) {
  const apiUrl = API_URL || (
    import.meta.env.DEV ? DEFAULT_LOCAL_API_URL : DEFAULT_PRODUCTION_API_URL
  );
  if (!apiUrl) {
    throw new Error(
      "Falta configurar VITE_API_URL para conectar con la API. Configúrala en el frontend de Render y vuelve a desplegarlo.",
    );
  }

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
  let body;
  const controller = new AbortController();
  let timeoutExpired = false;
  const abortFromCaller = () => controller.abort(signal.reason);
  if (signal?.aborted) {
    controller.abort(signal.reason);
  } else {
    signal?.addEventListener("abort", abortFromCaller, { once: true });
  }
  const timeoutId = setTimeout(() => {
    timeoutExpired = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    response = await fetch(`${apiUrl}${path}`, {
      ...options,
      headers: requestHeaders,
      signal: controller.signal,
    });
    body = await response.text();
  } catch (error) {
    if (timeoutExpired) {
      throw new Error(
        "La API no respondió en 60 segundos. Verifica que el backend esté activo y que la base de datos responda.",
        { cause: error },
      );
    }
    if (error instanceof TypeError) {
      throw new Error(
        "No se pudo conectar con el servidor. Verifica que el backend esté ejecutándose.",
        { cause: error },
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
    signal?.removeEventListener("abort", abortFromCaller);
  }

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
