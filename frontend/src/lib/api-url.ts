export function apiUrl(path: string): string {
  const base = (process.env.NEXT_PUBLIC_API_URL || "")
    .replace(/\/api\/v1\/?$/, "")
    .replace(/\/api\/?$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${base}${normalizedPath}`;
}
