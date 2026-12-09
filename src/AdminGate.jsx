import { useState } from 'react'
import { BriefcaseBusiness, LockKeyhole } from 'lucide-react'
import App from './App'
import { readAdminConfig, verifyAdminLogin } from './admin'
import { Button } from './components/ui/button'

const config = readAdminConfig(import.meta.env)
const sessionKey = 'jobtracker.admin.v1'
const sessionValue = config ? JSON.stringify([config.username, config.passwordHash]) : null

function hasSession() {
  try {
    return Boolean(sessionValue && sessionStorage.getItem(sessionKey) === sessionValue)
  } catch {
    return false
  }
}

export default function AdminGate() {
  const [signedIn, setSignedIn] = useState(hasSession)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function signIn(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setPending(true)
    setError('')
    try {
      if (!(await verifyAdminLogin(config, fields.get('username').trim(), fields.get('password')))) {
        setError('Tên đăng nhập hoặc mật khẩu chưa đúng.')
        return
      }
      sessionStorage.setItem(sessionKey, sessionValue)
      setSignedIn(true)
    } catch {
      setError('Không tạo được phiên đăng nhập. Hãy mở app qua localhost hoặc HTTPS và cho phép lưu phiên.')
    } finally {
      setPending(false)
    }
  }

  function signOut() {
    sessionStorage.removeItem(sessionKey)
    setSignedIn(false)
  }

  if (signedIn) return <App onSignOut={signOut} />

  return <main className="admin-shell">
    <section className="admin-card" aria-labelledby="admin-title">
      <div className="brand admin-brand"><span className="brand-mark"><BriefcaseBusiness size={21} /></span><span>Job<span className="brand-accent">Tracker</span></span></div>
      <h1 id="admin-title">Đăng nhập admin</h1>
      {config ? <form className="admin-form" onSubmit={signIn}>
        <label>Tên đăng nhập<input name="username" autoComplete="username" required /></label>
        <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p role="alert" className="notice error">{error}</p>}
        <Button type="submit" disabled={pending}><LockKeyhole />{pending ? 'Đang đăng nhập' : 'Đăng nhập'}</Button>
      </form> : <p role="alert" className="notice error">Chưa có cấu hình admin hợp lệ. Kiểm tra tệp .env.local và khởi động lại app.</p>}
    </section>
  </main>
}
