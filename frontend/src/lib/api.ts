const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();

// Vite injects VITE_* variables at build time. Keep localhost:8000 as the
// default so local development and default Docker runs work without extra setup.
export const API_BASE_URL = (configuredApiUrl || "http://localhost:8000").replace(/\/+$/, "");
