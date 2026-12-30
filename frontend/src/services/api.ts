const API_BASE =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5036/api";
const UNAUTHORIZED_EVENT = "minierp:unauthorized";
const AUTH_ENDPOINTS_HANDLED_BY_PROVIDER = new Set([
  "auth/csrf",
  "auth/login",
  "auth/me",
]);

let csrfRequestToken: string | null = null;
let csrfRequest: Promise<string> | null = null;

export async function initializeCsrfToken(): Promise<string> {
  if (csrfRequestToken) return csrfRequestToken;
  if (csrfRequest) return csrfRequest;

  csrfRequest = (async () => {
    const response = await fetch(`${API_BASE}/Auth/csrf`, {
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    const raw = await response.text();
    if (!response.ok)
      throw new Error(`Unable to prepare a secure request (${response.status}).`);

    let result: unknown;
    try {
      result = raw ? JSON.parse(raw) : null;
    } catch {
      throw new Error("The server returned an invalid CSRF token response.");
    }

    if (
      typeof result !== "object" ||
      result === null ||
      typeof (result as Record<string, unknown>).requestToken !== "string"
    ) {
      throw new Error("The server returned an invalid CSRF token response.");
    }
    csrfRequestToken = (result as { requestToken: string }).requestToken;
    return csrfRequestToken;
  })();

  try {
    return await csrfRequest;
  } finally {
    csrfRequest = null;
  }
}

export function clearCsrfToken(): void {
  csrfRequestToken = null;
  csrfRequest = null;
}

export async function api<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");

  const method = (options.method ?? "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method))
    headers.set("X-CSRF-TOKEN", await initializeCsrfToken());

  const response = await fetch(`${API_BASE}/${endpoint}`, {
    ...options,
    method,
    credentials: "include",
    headers,
  });
  const raw = await response.text();
  let data: unknown = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = raw;
  }

  if (!response.ok) {
    const path = endpoint.split("?")[0].toLowerCase();
    if (
      response.status === 401 &&
      !AUTH_ENDPOINTS_HANDLED_BY_PROVIDER.has(path)
    ) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    let message = `Request failed (${response.status})`;
    if (typeof data === "string" && data) {
      message = data;
    } else if (data && typeof data === "object") {
      const body = data as Record<string, unknown>;
      if (typeof body.message === "string") {
        message = body.message;
      } else if (typeof body.title === "string") {
        message = body.title;
      } else if (body.errors && typeof body.errors === "object") {
        message = Object.values(body.errors).flat().join(", ");
      }
    }

    throw new Error(message);
  }

  if (response.status === 204) return undefined as T;
  return data as T;
}
