export async function request(path = "", method = "GET", body) {
  const response = await fetch("/api/issues" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => {
    throw new Error("The server did not return JSON. Check your connection.");
  });
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}
