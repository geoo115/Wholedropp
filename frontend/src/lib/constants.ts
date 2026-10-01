// Prioritize server-side API_URL (Docker) -> Client env var -> Default to relative path
// Using relative path allows Next.js rewrites to proxy to backend (same-origin, cookies work)
const rawUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "";
const normalizedRawUrl = rawUrl
  .replace(/\/api\/v1\/?$/, "")
  .replace(/\/api\/?$/, "");
export const API_URL = `${normalizedRawUrl}/api/v1`;
// For WebSocket, only convert if we have an absolute URL, otherwise use relative
export const WS_URL = rawUrl.startsWith('http')
  ? API_URL.replace('http', 'ws').replace('/api/v1', '/api/v1/ws')
  : '/api/v1/ws';
export const MOCK_MODE = process.env.NEXT_PUBLIC_MOCK_MODE === "true";
