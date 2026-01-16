export function getGredbServerUrl(): string {
  const protocol = process.env.GREDB_HTTP_PROTOCOL || "http";
  const host = process.env.GREDB_HOST || "192.168.0.63";
  const port = process.env.GREDB_HTTP_PORT || "6278";
  return `${protocol}://${host}:${port}/`;
}

export function getGredbServerInfo(): string {
  const host = process.env.GREDB_HOST || "192.168.0.63";
  const port = process.env.GREDB_HTTP_PORT || "6278";
  return `${host}:${port}`;
}
