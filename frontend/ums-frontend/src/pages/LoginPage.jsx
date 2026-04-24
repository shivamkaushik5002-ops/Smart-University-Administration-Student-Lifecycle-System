import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import { GraduationCap, User, Lock, ArrowRight, AlertCircle } from 'lucide-react'

const ROLE_PATHS = {
  STUDENT: '/student', FACULTY: '/faculty',
  ADMIN: '/admin', ADMISSION_OFFICER: '/admission'
}

export default function LoginPage() {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const [form, setForm]       = useState({ username: '', password: '' })
  const [error, setError]     = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) { setForm(f => ({ ...f, [e.target.name]: e.target.value })); setError('') }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.username || !form.password) { setError('Please enter your credentials.'); return }
    setLoading(true)
    try {
      const res  = await api.post('/auth/login', form)
      const data = res.data.data
      if (data.status === 'PENDING')  { setError('Your account is pending admin approval.'); setLoading(false); return }
      if (data.status === 'REJECTED') { setError('Your account has been rejected. Contact admin.'); setLoading(false); return }
      if (data.status === 'INACTIVE') { setError('Your account is inactive. Contact admin.'); setLoading(false); return }
      login(data.token, data.username, data.role, data.fullName)
      navigate(ROLE_PATHS[data.role] || '/login')
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid username or password.')
    }
    setLoading(false)
  }

  return (
    <div className="auth-page">
      {/* Left Panel */}
      <div className="auth-left">
        <div className="auth-branding">
          <div className="auth-logo">
            <GraduationCap size={28} color="white" />
          </div>
          <h1>University<br />Management<br />System</h1>
          <p>A unified platform for students, faculty, and administrators to manage the complete academic lifecycle.</p>

          <div className="auth-stats">
            {[
              'Student enrollment & course management',
              'Faculty attendance & grade uploads',
              'Admin approvals & department control',
              'Admission officer student registration',
            ].map((s, i) => (
              <div key={i} className="auth-stat">
                <div className="auth-stat-dot" />
                <span>{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="auth-right">
        <div className="auth-card">
          <h2>Welcome back</h2>
          <p className="auth-subtitle">Sign in to your account to continue</p>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Username</label>
              <div className="form-control-icon">
                <User size={15} />
                <input
                  name="username" value={form.username} onChange={handleChange}
                  className="form-control" placeholder="Enter your username" autoFocus
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="form-control-icon">
                <Lock size={15} />
                <input
                  name="password" type="password" value={form.password} onChange={handleChange}
                  className="form-control" placeholder="Enter your password"
                />
              </div>
            </div>

            {error && (
              <div className="alert alert-error">
                <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-full"
              style={{ marginTop: 8 }}
              disabled={loading}
            >
              {loading ? 'Signing in…' : (
                <><span>Sign In</span><ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <div className="auth-divider" />

          <p className="form-footer">
            New student? <Link to="/register">Create an account</Link>
          </p>
          
        </div>
      </div>
    </div>
  )
}