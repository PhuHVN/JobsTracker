export function readAdminConfig(env) {
  const username = env.VITE_ADMIN_USERNAME?.trim()
  const passwordHash = env.VITE_ADMIN_PASSWORD_SHA256?.trim().toLowerCase()
  if (!username || !/^[0-9a-f]{64}$/.test(passwordHash ?? '')) return null
  return { username, passwordHash }
}

export async function verifyAdminLogin(config, username, password) {
  if (!config || config.username !== username || !password) return false
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password))
  const passwordHash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  return config.passwordHash === passwordHash
}
