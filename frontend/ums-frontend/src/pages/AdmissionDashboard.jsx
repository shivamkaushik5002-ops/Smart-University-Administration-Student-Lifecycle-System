import { useState, useEffect } from 'react'
import { Sidebar, Topbar, StatCard, Spinner, EmptyState } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import api from '../api/axios'
import { Users, ClipboardList, UserCheck, CheckCircle2, XCircle, Search, GraduationCap, Hash } from 'lucide-react'

export default function AdmissionDashboard() {
  const { user } = useAuth()
  const toast    = useToast()
  const [tab, setTab]         = useState('Applications')
  const [allStudents, setAll] = useState([])
  const [departments, setDepts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')
  const [modal, setModal]     = useState(null)

  const [form, setForm] = useState({ firstName:'', lastName:'', email:'', phoneNumber:'', dateOfBirth:'', gender:'', departmentId:'', username:'', password:'', guardianName:'', guardianPhone:'', address:'' })
  const [regError, setRegError]     = useState('')
  const [regSuccess, setRegSuccess] = useState('')
  const [regLoading, setRegLoad]    = useState(false)

  useEffect(() => { fetchAll() }, [])

  function extractList(res) { const d = res?.data; if (Array.isArray(d)) return d; if (Array.isArray(d?.data)) return d.data; return [] }

  async function fetchAll() {
    setLoading(true)
    try {
      const [sRes, dRes] = await Promise.all([api.get('/admin/students'), api.get('/admin/departments')])
      setAll(extractList(sRes)); setDepts(extractList(dRes))
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  const pending  = allStudents.filter(s => s.status === 'PENDING')
  const approved = allStudents.filter(s => s.status === 'ACTIVE')
  const rejected = allStudents.filter(s => s.status === 'REJECTED')
  const filtered = pending.filter(s => s.fullName?.toLowerCase().includes(search.toLowerCase()))

  async function approveStudent(userId) {
    try { const r = await api.put(`/admin/students/${userId}/approve`); toast(r.data?.message||'Approved!','success'); await fetchAll() }
    catch(e) { toast(e.response?.data?.message||'Failed','error') }
  }
  async function rejectStudent(userId) {
    try { await api.put(`/admin/students/${userId}/reject`); toast('Rejected','success'); await fetchAll() }
    catch(e) { toast(e.response?.data?.message||'Failed','error') }
  }

  function handleForm(e) { setForm(f=>({...f,[e.target.name]:e.target.value})); setRegError(''); setRegSuccess('') }

  async function handleRegister(e) {
    e.preventDefault(); setRegLoad(true); setRegError(''); setRegSuccess('')
    try {
      await api.post('/auth/register', { fullName:`${form.firstName} ${form.lastName}`.trim(), username:form.username, password:form.password, email:form.email, phoneNumber:form.phoneNumber, dateOfBirth:form.dateOfBirth||null, gender:form.gender, guardianName:form.guardianName, guardianPhone:form.guardianPhone, address:form.address, departmentId:form.departmentId?Number(form.departmentId):null })
      setRegSuccess('Student registered! Pending admin approval.')
      setForm({firstName:'',lastName:'',email:'',phoneNumber:'',dateOfBirth:'',gender:'',departmentId:'',username:'',password:'',guardianName:'',guardianPhone:'',address:''})
      await fetchAll()
    } catch(e) { setRegError(e.response?.data?.message||'Registration failed.') }
    setRegLoad(false)
  }

  if (loading) return (
    <div className="app-shell"><Sidebar activeTab={tab} onTabChange={setTab} />
      <div className="main-content"><Spinner text="Loading admissions…" /></div></div>
  )

  return (
    <div className="app-shell">
      <Sidebar activeTab={tab} onTabChange={setTab} badgeCount={pending.length} />
      <div className="main-content">
        <Topbar title="Admission Officer" subtitle="Manage student applications and registrations" />
        <div className="page-body">

          {modal && (
            <div className="modal-overlay" onClick={()=>setModal(null)}>
              <div className="modal" onClick={e=>e.stopPropagation()}>
                <h3>Student Enrollment ID</h3>
                <p><strong>{modal.fullName}</strong></p>
                <div style={{background:'var(--surface2)',borderRadius:'var(--radius-sm)',padding:'12px 16px',marginBottom:20}}>
                  <p style={{fontSize:12,color:'var(--text-muted)',marginBottom:4}}>Enrollment Number</p>
                  <p style={{fontFamily:'JetBrains Mono,monospace',fontSize:16,fontWeight:700,color:'var(--text-primary)'}}>
                    {modal.enrollmentNumber || 'Not yet generated'}
                  </p>
                </div>
                <button className="btn btn-primary btn-sm" onClick={()=>setModal(null)}>Close</button>
              </div>
            </div>
          )}

          <div className="stats-grid cols-4" style={{marginBottom:20}}>
            <StatCard label="Total Applications" value={allStudents.length} icon={ClipboardList} colorIdx={0} />
            <StatCard label="Pending Review"     value={pending.length}     icon={Users}         colorIdx={2} />
            <StatCard label="Approved"           value={approved.length}    icon={UserCheck}     colorIdx={1} valueColor="green" />
            <StatCard label="Rejected"           value={rejected.length}    icon={XCircle}       colorIdx={3} valueColor="red" />
          </div>

          {/* ── APPLICATIONS ── */}
          {tab === 'Applications' && (
            <div className="card">
              <div className="card-header">
                <h3>Pending Applications</h3>
                <div className="search-wrap">
                  <Search size={15} />
                  <input className="search-input" placeholder="Search by name…" value={search} onChange={e=>setSearch(e.target.value)} />
                </div>
              </div>
              <div className="card-body">
                {filtered.length === 0
                  ? <EmptyState icon={CheckCircle2} title="No pending applications" description="All applications have been reviewed." />
                  : <div className="table-container">
                      <table>
                        <thead><tr><th>App ID</th><th>Name</th><th>Email</th><th>Applied</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                          {filtered.map((s,i) => (
                            <tr key={s.id}>
                              <td className="mono">APP{String(i+1).padStart(3,'0')}</td>
                              <td className="td-primary">{s.fullName}</td>
                              <td style={{color:'var(--text-muted)'}}>{s.email}</td>
                              <td className="mono" style={{fontSize:12}}>{s.createdAt?.split('T')[0]||'—'}</td>
                              <td><span className="badge badge-warning">Pending</span></td>
                              <td><div className="gap-8">
                                <button className="action-green" onClick={()=>approveStudent(s.id)}><CheckCircle2 size={13}/>Approve</button>
                                <button className="action-red"   onClick={()=>rejectStudent(s.id)}><XCircle size={13}/>Reject</button>
                              </div></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                }
              </div>
            </div>
          )}

          {/* ── REGISTER ── */}
          {tab === 'Register' && (
            <div className="card">
              <div className="card-header"><h3>Register New Student</h3></div>
              <div className="card-body">
                <form onSubmit={handleRegister}>
                  <p style={{fontSize:11,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:1,marginBottom:12}}>Personal Information</p>
                  <div className="form-grid-2">
                    <div className="form-group"><label>First Name</label><input name="firstName" value={form.firstName} onChange={handleForm} className="form-control" placeholder="First name" required /></div>
                    <div className="form-group"><label>Last Name</label><input name="lastName" value={form.lastName} onChange={handleForm} className="form-control" placeholder="Last name" required /></div>
                  </div>
                  <div className="form-group"><label>Email</label><input name="email" type="email" value={form.email} onChange={handleForm} className="form-control" placeholder="student@email.com" required /></div>
                  <div className="form-group"><label>Phone</label><input name="phoneNumber" value={form.phoneNumber} onChange={handleForm} className="form-control" placeholder="+91 9876543210" /></div>
                  <div className="form-grid-2">
                    <div className="form-group"><label>Date of Birth</label><input name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={handleForm} className="form-control" /></div>
                    <div className="form-group"><label>Gender</label><select name="gender" value={form.gender} onChange={handleForm} className="form-control"><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select></div>
                  </div>
                  <div className="form-group"><label>Department</label>
                    <select name="departmentId" value={form.departmentId} onChange={handleForm} className="form-control">
                      <option value="">Select department</option>
                      {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  </div>

                  <div className="divider" />
                  <p style={{fontSize:11,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:1,marginBottom:12}}>Account Credentials</p>
                  <div className="form-grid-2">
                    <div className="form-group"><label>Username</label><input name="username" value={form.username} onChange={handleForm} className="form-control" placeholder="Login username" required /></div>
                    <div className="form-group"><label>Password</label><input name="password" type="password" value={form.password} onChange={handleForm} className="form-control" placeholder="Min 6 characters" required /></div>
                  </div>

                  <div className="divider" />
                  <p style={{fontSize:11,fontWeight:700,color:'var(--text-muted)',textTransform:'uppercase',letterSpacing:1,marginBottom:12}}>Guardian Details</p>
                  <div className="form-grid-2">
                    <div className="form-group"><label>Guardian Name</label><input name="guardianName" value={form.guardianName} onChange={handleForm} className="form-control" placeholder="Parent/guardian" /></div>
                    <div className="form-group"><label>Guardian Phone</label><input name="guardianPhone" value={form.guardianPhone} onChange={handleForm} className="form-control" placeholder="+91 9876543210" /></div>
                  </div>
                  <div className="form-group"><label>Address</label><textarea name="address" value={form.address} onChange={handleForm} className="form-control" placeholder="Full residential address" /></div>

                  {regError   && <div className="alert alert-error"><XCircle size={14}/>{regError}</div>}
                  {regSuccess && <div className="alert alert-success"><CheckCircle2 size={14}/>{regSuccess}</div>}

                  <button type="submit" className="btn btn-primary btn-full" style={{marginTop:8}} disabled={regLoading}>
                    {regLoading ? 'Registering…' : 'Register Student'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ── APPROVED ── */}
          {tab === 'Approved' && (
            <div className="card">
              <div className="card-header"><h3>Approved Applications ({approved.length})</h3></div>
              <div className="card-body">
                {approved.length === 0
                  ? <EmptyState icon={UserCheck} title="No approved students yet" description="Approve applications from the Applications tab." />
                  : <div className="table-container">
                      <table>
                        <thead><tr><th>App ID</th><th>Name</th><th>Email</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                          {approved.map((s,i) => (
                            <tr key={s.id}>
                              <td className="mono">APP{String(i+1).padStart(3,'0')}</td>
                              <td className="td-primary">{s.fullName}</td>
                              <td style={{color:'var(--text-muted)'}}>{s.email}</td>
                              <td><span className="badge badge-success">Active</span></td>
                              <td><button className="btn btn-secondary btn-sm" onClick={()=>setModal(s)}><Hash size={13}/>View ID</button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                }
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}