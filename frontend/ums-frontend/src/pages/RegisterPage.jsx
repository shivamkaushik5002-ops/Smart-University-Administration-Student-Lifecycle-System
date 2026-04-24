import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'
import { GraduationCap, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react'

export default function RegisterPage() {
  const [form, setForm] = useState({
    firstName:'', lastName:'', username:'', password:'',
    email:'', phoneNumber:'', dateOfBirth:'', gender:'',
    guardianName:'', guardianPhone:'', address:'', departmentId:''
  })
  const [departments, setDepartments] = useState([])
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    api.get('/admin/departments').then(r => {
      const d = r.data?.data || r.data || []
      setDepartments(Array.isArray(d) ? d : [])
    }).catch(() => {})
  }, [])

  function handleChange(e) { setForm(f => ({ ...f, [e.target.name]: e.target.value })); setError('') }

  async function handleSubmit(e) {
    e.preventDefault(); setLoading(true); setError('')
    try {
      await api.post('/auth/register', {
        fullName: `${form.firstName} ${form.lastName}`.trim(),
        username: form.username, password: form.password, email: form.email,
        phoneNumber: form.phoneNumber, dateOfBirth: form.dateOfBirth || null,
        gender: form.gender, guardianName: form.guardianName,
        guardianPhone: form.guardianPhone, address: form.address,
        departmentId: form.departmentId ? Number(form.departmentId) : null
      })
      setSuccess(true)
    } catch (err) { setError(err.response?.data?.message || 'Registration failed.') }
    setLoading(false)
  }

  if (success) return (
    <div className="auth-page" style={{ background: 'var(--bg)' }}>
      <div className="auth-right" style={{ flex: 1, justifyContent: 'center' }}>
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ width: 64, height: 64, background: 'rgba(16,185,129,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <CheckCircle2 size={32} color="var(--success)" />
          </div>
          <h2>Registration Submitted!</h2>
          <p className="auth-subtitle" style={{ marginTop: 8, marginBottom: 24 }}>
            Your account is pending admin approval. You'll be able to login once an administrator verifies your application.
          </p>
          <Link to="/login" className="btn btn-primary btn-full" style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
            <ArrowLeft size={16} /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="register-page">
      <div className="register-card">
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{ width: 40, height: 40, background: 'var(--accent)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <GraduationCap size={20} color="white" />
          </div>
          <div>
            <h2 style={{ fontSize: 18, margin: 0 }}>Student Registration</h2>
            <p className="reg-sub" style={{ margin: 0 }}>Create your UMS account — admin will verify before activation</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Personal Info */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Personal Information</p>
          <div className="form-grid-2">
            <div className="form-group">
              <label>First Name</label>
              <input name="firstName" value={form.firstName} onChange={handleChange} className="form-control" placeholder="First name" required />
            </div>
            <div className="form-group">
              <label>Last Name</label>
              <input name="lastName" value={form.lastName} onChange={handleChange} className="form-control" placeholder="Last name" required />
            </div>
          </div>
          <div className="form-group">
            <label>Email Address</label>
            <input name="email" type="email" value={form.email} onChange={handleChange} className="form-control" placeholder="you@email.com" required />
          </div>
          <div className="form-group">
            <label>Phone Number</label>
            <input name="phoneNumber" value={form.phoneNumber} onChange={handleChange} className="form-control" placeholder="+91 9876543210" />
          </div>
          <div className="form-grid-2">
            <div className="form-group">
              <label>Date of Birth</label>
              <input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleChange} className="form-control" />
            </div>
            <div className="form-group">
              <label>Gender</label>
              <select name="gender" value={form.gender} onChange={handleChange} className="form-control">
                <option value="">Select gender</option>
                <option>Male</option><option>Female</option><option>Other</option>
              </select>
            </div>
          </div>

          <div className="divider" />

          {/* Account Info */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Account Credentials</p>
          <div className="form-grid-2">
            <div className="form-group">
              <label>Username</label>
              <input name="username" value={form.username} onChange={handleChange} className="form-control" placeholder="Choose username" required />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input name="password" type="password" value={form.password} onChange={handleChange} className="form-control" placeholder="Min 6 characters" required />
            </div>
          </div>
          <div className="form-group">
            <label>Department</label>
            <select name="departmentId" value={form.departmentId} onChange={handleChange} className="form-control">
              <option value="">Select your department</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>

          <div className="divider" />

          {/* Guardian Info */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Guardian Details</p>
          <div className="form-grid-2">
            <div className="form-group">
              <label>Guardian Name</label>
              <input name="guardianName" value={form.guardianName} onChange={handleChange} className="form-control" placeholder="Parent/guardian name" />
            </div>
            <div className="form-group">
              <label>Guardian Phone</label>
              <input name="guardianPhone" value={form.guardianPhone} onChange={handleChange} className="form-control" placeholder="+91 9876543210" />
            </div>
          </div>
          <div className="form-group">
            <label>Address</label>
            <textarea name="address" value={form.address} onChange={handleChange} className="form-control" placeholder="Full residential address" />
          </div>

          {error && (
            <div className="alert alert-error">
              <AlertCircle size={14} style={{ flexShrink: 0 }} /> {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-full" style={{ marginTop: 8 }} disabled={loading}>
            {loading ? 'Submitting…' : 'Submit Registration'}
          </button>
        </form>

        <p className="form-footer" style={{ marginTop: 16 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}