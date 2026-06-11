// Dynamically determine the API URL
// In production, use empty string to request same origin
// In development, use localhost:3001
export const API_BASE_URL = import.meta.env.PROD ? "" : "http://localhost:3001";

export const GOOGLE_SHEETS_SYNC_URL = `${API_BASE_URL}/api/sync`;
