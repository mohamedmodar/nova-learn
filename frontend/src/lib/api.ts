const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

// Vite injects VITE_* variables at build time. Keep localhost:8000 as the
// default so local development and default Docker runs work without extra setup.
export const API_BASE_URL = (configuredApiUrl || "http://localhost:8000").replace(/\/+$/, "");

/**
 * `fetch` rejects with a generic TypeError when the API cannot be reached
 * (backend not running, wrong URL, blocked by CORS). Surface something the
 * user can act on instead of "Failed to fetch".
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error(`Cannot reach the API at ${API_BASE_URL}. Is the backend running?`);
  }
}

/**
 * FastAPI reports errors in `detail`: a string for HTTPException (400/401/429)
 * and an array of {loc, msg} objects for validation errors (422). Passing that
 * array straight to `new Error()` renders as "[object Object]", so flatten it
 * into a readable sentence here.
 */
export function describeApiError(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "detail" in payload) {
    const detail = (payload as { detail: unknown }).detail;

    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }

    if (Array.isArray(detail)) {
      const messages = detail.map(formatValidationItem).filter(Boolean);
      if (messages.length > 0) {
        return messages.join(" • ");
      }
    }
  }

  return fallback;
}

function formatValidationItem(item: unknown): string {
  if (!item || typeof item !== "object") {
    return String(item ?? "");
  }

  const record = item as { loc?: unknown; msg?: unknown };
  const field = Array.isArray(record.loc) ? record.loc.slice(1).join(".") : "";
  const rawMessage = typeof record.msg === "string" ? record.msg : "";
  // Pydantic v2 prefixes messages raised by validators with "Value error, ".
  const message = rawMessage.replace(/^Value error,\s*/i, "");

  if (field && message) return `${field}: ${message}`;
  return message || field;
}
