const KEY = 'fincore.token'

export const tokenStore = {
  get: () => { try { return localStorage.getItem(KEY) } catch { return null } },
  set: (t: string) => { try { localStorage.setItem(KEY, t) } catch { /* modo privado */ } },
  clear: () => { try { localStorage.removeItem(KEY) } catch { /* ignore */ } },
}

interface JwtPayload { sub?: string; exp?: number; name?: string; email?: string }

export function decodeJwt(token: string): JwtPayload | null {
  try {
    const part = token.split('.')[1]
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'))
    return JSON.parse(decodeURIComponent(escape(json)))
  } catch {
    return null
  }
}

/** Expirado se `exp` já passou (com 10s de margem). Token sem `exp` é tratado como válido. */
export function isExpired(token: string) {
  const exp = decodeJwt(token)?.exp
  return exp ? exp * 1000 < Date.now() + 10_000 : false
}
