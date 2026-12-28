import { ApiError } from "./errors";
import { USE_DEMO } from "./demo";

export { ApiError };

// Base URL comes from .env (VITE_API_URL). The default works with the Vite dev proxy.
const BASE_URL = import.meta.env.VITE_API_URL ?? "/api/v1";

export async function request(path, options = {}) {
  // Demo mode: answer from the in-browser mock server. The mock code is only
  // loaded when demo mode is on.
  if (USE_DEMO) {
    const { mockRequest } = await import("./mock/mockServer");
    return mockRequest(path, options);
  }

  const { method = "GET", body, headers } = options;
  let response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      credentials: "include", // sends the session cookie
      headers: {
        ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.");
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event("auth:expired")); // session gone: sign out locally
    }
    throw new ApiError(response.status, data?.message ?? "Something went wrong.", data?.errors);
  }

  return data;
}