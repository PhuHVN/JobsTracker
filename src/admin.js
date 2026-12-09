export function readAdminConfig(env) {
  const username = env.VITE_ADMIN_USERNAME?.trim()
  const password = env.VITE_ADMIN_PASSWORD
  return username && password ? { username, password } : null
}

export function verifyAdminLogin(config, username, password) {
  return Boolean(config && config.username === username && config.password === password)
}
