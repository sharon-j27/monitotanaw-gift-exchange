// All calls use RELATIVE paths (never http://localhost/...). Session cookie is sent automatically.
let onUnauthorized = null
export function setUnauthorizedHandler(fn) { onUnauthorized = fn }

async function request(method, path, body) {
  const res = await fetch('/api/' + path, {
    method,
    credentials: 'same-origin',
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  let data = null
  try { data = await res.json() } catch { /* not JSON */ }
  if (!res.ok) {
    // Session expired or logged out in another tab: send the person back to the login page.
    if (res.status === 401 && !path.startsWith('login.php') && onUnauthorized) onUnauthorized()
    const e = new Error((data && data.error) || 'Request failed (' + res.status + ')')
    e.status = res.status
    throw e
  }
  return data
}

export const api = {
  get: (p) => request('GET', p),
  post: (p, b) => request('POST', p, b ?? {}),
  put: (p, b) => request('PUT', p, b ?? {}),
  del: (p) => request('DELETE', p),
}