// API configuration helper
// Defaults to localhost:5000 in development, allowing customization via environment variable VITE_API_URL

export const getApiUrl = (path = "") => {
  const baseUrl = import.meta.env.VITE_API_URL || "http://localhost:5000";
  return `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;
};
