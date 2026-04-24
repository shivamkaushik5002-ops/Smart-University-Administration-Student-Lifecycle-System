import { useState, useEffect } from 'react'
import { Sidebar, Topbar, StatCard, Spinner, EmptyState } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import api from '../api/axios'
import { Users, Building2, BookOpen, GraduationCap, Plus, CheckCircle2, XCircle, Pencil } from 'lucide-react'

export default function AdminDashboard() {
  const { user } = useAuth()
  const toast    = useToast()
  const [tab, setTab]           = useState('Overview')
  const [stats, setStats]       = useState(null)
  const [departments, setDepts] = useState([])
  const [courses, setCourses]   = useState([])
  const [faculty, setFaculty]   = useState([])
  const [pending, setPending]   = useState([])
  const [allStudents, setAll]   = useState([])
  const [loading, setLoading]   = useState(true)

  const [showDeptForm, setShowDept]     = useState(false)
  const [editDept, setEditDept]         = useState(null)
  const [deptForm, setDeptForm]         = useState({ name:'', code:'', description:'' })
  const [showCourseForm, setShowCourse] = useState(false)
  const [courseForm, setCourseForm]     = useState({ name:'', code:'', description:'', credits:'', semester:'', departmentId:'', facultyId:'' })
  const [showFacForm, setShowFac]       = useState(false)
  const [facForm, setFacForm]           = useState({ username:'', password:'', email:'', fullName:'', phoneNumber:'', employeeId:'', designation:'', qualification:'', specialization:'', departmentId:'' })

  useEffect(() => { fetchAll() }, [])

  function extractList(res) { const d = res?.data; if (Array.isArray(d)) return d; if (Array.isArray(d?.data)) return d.data; return [] }

  async function fetchAll() {
    setLoading(true)
    try {
      const [sRes,dRes,cRes,fRes,pRes,aRes] = await Promise.all([
        api.get('/admin/dashboard'), api.get('/admin/departments'),
        api.get('/courses'), api.get('/admin/faculty'),
        api.get('/admin/students/pending'), api.get('/admin/students')
      ])
      setStats(sRes.data?.data || sRes.data)
      setDepts(extractList(dRes)); setCourses(extractList(cRes))
      setFaculty(extractList(fRes)); setPending(extractList(pRes)); setAll(extractList(aRes))
    } catch(e) { console.error(e) }
    setLoading(false)
  }
  async function handleDeleteDept(deptId) {
  try {
    if (!window.confirm("Delete this department?")) return;

    await api.delete(`/admin/departments/${deptId}`);

    toast("Department deleted!", "success");

    setDepts(extractList(await api.get('/admin/departments')));

  } catch (e) {
    toast(e.response?.data?.message || "Delete failed", "error");
  }
}

  async function saveDept(e) {
    e.preventDefault()
    try {
      editDept ? await api.put(`/admin/departments/${editDept.id}`, { name:deptForm.name, description:deptForm.description })
               : await api.post('/admin/departments', deptForm)
      toast(editDept ? 'Department updated!' : 'Department created!', 'success')
      setShowDept(false); setEditDept(null); setDeptForm({name:'',code:'',description:''})
      setDepts(extractList(await api.get('/admin/departments')))
    } catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }

  async function saveCourse(e) {
    e.preventDefault()
    try {
      await api.post('/courses', { ...courseForm, credits:Number(courseForm.credits), semester:Number(courseForm.semester), departmentId:Number(courseForm.departmentId), facultyId:courseForm.facultyId?Number(courseForm.facultyId):null })
      toast('Course created!', 'success'); setShowCourse(false)
      setCourseForm({name:'',code:'',description:'',credits:'',semester:'',departmentId:'',facultyId:''})
      setCourses(extractList(await api.get('/courses')))
    } catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }
  async function handleDeleteDept(deptId) {
  console.log("Deleting dept:", deptId); // 👈 add this

  try {
    if (!window.confirm("Delete this department?")) return;

    await api.delete(`/admin/departments/${deptId}`);

    toast("Department deleted!", "success");

    setDepts(extractList(await api.get('/admin/departments')));

  } catch (e) {
    console.error(e); // 👈 IMPORTANT
    toast(e.response?.data?.message || "Delete failed", "error");
  }
}

  async function saveFaculty(e) {
    e.preventDefault()
    try {
      await api.post('/admin/faculty', { ...facForm, departmentId:Number(facForm.departmentId) })
      toast('Faculty created!', 'success'); setShowFac(false)
      setFacForm({username:'',password:'',email:'',fullName:'',phoneNumber:'',employeeId:'',designation:'',qualification:'',specialization:'',departmentId:''})
      setFaculty(extractList(await api.get('/admin/faculty')))
    } catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }
  async function handleAssign(courseId, facultyId) {
  try {
    if (!facultyId) return;

    await api.put(`/courses/${courseId}/assign-faculty/${facultyId}`);

    toast('Faculty assigned!', 'success');

    setCourses(extractList(await api.get('/courses')));

  } catch (e) {
    toast(e.response?.data?.message || 'Failed', 'error');
  }
}

async function handleDelete(courseId) {
  try {
    if (!window.confirm("Are you sure you want to delete this course?")) return;

    await api.delete(`/courses/${courseId}`);

    toast("Course deleted!", "success");

    setCourses(extractList(await api.get('/courses')));

  } catch (e) {
  console.error(e);

  const message =
    e.response?.data?.message ||
    e.response?.data?.error ||
    "Delete failed";

  toast(message, "error");
}
}

  async function approveStudent(userId) {
    try {
      const r = await api.put(`/admin/students/${userId}/approve`); toast(r.data?.message || 'Approved!', 'success')
      setPending(extractList(await api.get('/admin/students/pending'))); setAll(extractList(await api.get('/admin/students')))
    } catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }

  async function rejectStudent(userId) {
    try {
      await api.put(`/admin/students/${userId}/reject`); toast('Student rejected', 'success')
      setPending(extractList(await api.get('/admin/students/pending'))); setAll(extractList(await api.get('/admin/students')))
    } catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }

  if (loading) return (
    <div className="app-shell"><Sidebar activeTab={tab} onTabChange={setTab} />
      <div className="main-content"><Spinner text="Loading admin dashboard…" /></div></div>
  )

  return (
    <div className="app-shell">
      <Sidebar activeTab={tab} onTabChange={setTab} badgeCount={pending.length} />
      <div className="main-content">
        <Topbar title="Admin Dashboard" subtitle="System Management & Administration" />
        <div className="page-body">

          <div className="stats-grid cols-4" style={{ marginBottom: 20 }}>
            <StatCard label="Total Students"  value={stats?.totalStudents ?? allStudents.length} icon={GraduationCap} colorIdx={0} />
            <StatCard label="Total Faculty"   value={stats?.totalFaculty  ?? faculty.length}     icon={Users}         colorIdx={1} />
            <StatCard label="Departments"     value={stats?.totalDepartments ?? departments.length} icon={Building2}  colorIdx={2} />
            <StatCard label="Total Courses"   value={courses.length}                             icon={BookOpen}      colorIdx={3} />
          </div>

          {/* ── OVERVIEW ── */}
          {tab === 'Overview' && (
            <div className="card">
              <div className="card-header"><h3>Recent Activities</h3></div>
              <div className="card-body">
                {[
  { icon: GraduationCap, title:`${pending.length} Pending Approvals`, tab:'Reports', badgeText:'Action Required' },
  { icon: Building2, title:`${departments.length} Departments`, tab:'Departments', badgeText:'Info' },
  { icon: Users, title:`${faculty.length} Faculty Members`, tab:'Faculty', badgeText:'Update' },
  { icon: BookOpen, title:`${courses.length} Courses`, tab:'Courses', badgeText:'Info' },
].map((item, i) => {
                  const Icon = item.icon
                  return (
                    <div
  key={i}
  className="activity-item"
  style={{
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    borderLeft: `4px solid ${
      item.badgeText === 'Action Required' ? '#f59e0b' :
      item.badgeText === 'Update' ? '#0ea5e9' :
      '#6366f1'
    }`
  }}
  onClick={() => setTab(item.tab)}
  onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
>
                      <div className="activity-left">
                        <div className={`activity-icon-box stat-icon-box ${item.color}`}><Icon size={18} /></div>
                        <div className="activity-info"><h4>{item.title}</h4><p>{item.sub}</p></div>
                      </div>
                      <span
  className={`badge ${item.badge}`}
  style={{
    cursor: 'pointer',
    padding: '6px 12px',
    borderRadius: '20px',
    fontWeight: '500',
    background:
      item.badgeText === 'Action Required' ? '#fff3cd' :
      item.badgeText === 'Update' ? '#e0f2fe' :
      '#eef2ff',
    color:
      item.badgeText === 'Action Required' ? '#b45309' :
      item.badgeText === 'Update' ? '#0369a1' :
      '#4338ca'
  }}
  onClick={() => setTab(item.tab)}
>
  {item.badgeText}
</span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* ── DEPARTMENTS ── */}
          {tab === 'Departments' && (
            <div className="card">
              <div className="card-header">
                <h3>Departments</h3>
                <button className="btn btn-primary btn-sm" onClick={() => { setShowDept(s=>!s); setEditDept(null); setDeptForm({name:'',code:'',description:''}) }}>
                  {showDeptForm && !editDept ? 'Cancel' : <><Plus size={14} />Create Department</>}
                </button>
              </div>
              <div className="card-body">
                {showDeptForm && (
                  <div className="panel" style={{ marginBottom: 16 }}>
                    <h4>{editDept ? 'Edit Department' : 'New Department'}</h4>
                    <form onSubmit={saveDept}>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Name</label><input value={deptForm.name} onChange={e=>setDeptForm(f=>({...f,name:e.target.value}))} className="form-control" placeholder="e.g. Computer Science" required /></div>
                        <div className="form-group"><label>Code</label><input value={deptForm.code} onChange={e=>setDeptForm(f=>({...f,code:e.target.value}))} className="form-control" placeholder="e.g. CS" required disabled={!!editDept} /></div>
                      </div>
                      <div className="form-group"><label>Description</label><textarea value={deptForm.description} onChange={e=>setDeptForm(f=>({...f,description:e.target.value}))} className="form-control" placeholder="Brief description" /></div>
                      <div className="form-actions">
                        <button type="submit" className="btn btn-primary btn-sm">{editDept?'Update':'Create'}</button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={()=>{setShowDept(false);setEditDept(null)}}>Cancel</button>
                      </div>
                    </form>
                  </div>
                )}
                {departments.length === 0
                  ? <EmptyState icon={Building2} title="No departments" description="Create your first department above." />
                  : <div className="table-container">
                      <table>
                        <thead><tr><th>Name</th><th>Code</th><th>Description</th><th>Action</th></tr></thead>
                        <tbody>
                          {departments.map(d => (
                            <tr key={d.id}>
                              <td className="td-primary">{d.name}</td>
                              <td><code style={{background:'var(--surface2)',padding:'2px 8px',borderRadius:4,fontSize:12}}>{d.code}</code></td>
                              <td style={{color:'var(--text-muted)'}}>{d.description||'—'}</td>
                              <td>
  <div style={{ display: 'flex', gap: '8px' }}>

    <button
      className="btn btn-secondary btn-sm"
      onClick={()=>{
        setEditDept(d);
        setDeptForm({
          name: d.name,
          code: d.code,
          description: d.description || ''
        });
        setShowDept(true);
      }}
    >
      <Pencil size={13}/> Edit
    </button>

    <button
      className="btn btn-danger btn-sm"
      onClick={() => handleDeleteDept(d.id)}
    >
      Delete
    </button>

  </div>
</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                }
              </div>
            </div>
          )}

          {/* ── COURSES ── */}
          {tab === 'Courses' && (
            <div className="card">
              <div className="card-header"><h3>Courses</h3>
                <button className="btn btn-primary btn-sm" onClick={()=>setShowCourse(s=>!s)}>
                  {showCourseForm?'Cancel':<><Plus size={14}/>Create Course</>}
                </button>
              </div>
              <div className="card-body">
                {showCourseForm && (
                  <div className="panel" style={{marginBottom:16}}>
                    <h4>New Course</h4>
                    <form onSubmit={saveCourse}>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Course Name</label><input value={courseForm.name} onChange={e=>setCourseForm(f=>({...f,name:e.target.value}))} className="form-control" placeholder="e.g. Data Structures" required /></div>
                        <div className="form-group"><label>Course Code</label><input value={courseForm.code} onChange={e=>setCourseForm(f=>({...f,code:e.target.value}))} className="form-control" placeholder="e.g. CS401" required /></div>
                      </div>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Credits</label><input type="number" value={courseForm.credits} onChange={e=>setCourseForm(f=>({...f,credits:e.target.value}))} className="form-control" placeholder="4" min="1" max="6" required /></div>
                        <div className="form-group"><label>Semester</label><input type="number" value={courseForm.semester} onChange={e=>setCourseForm(f=>({...f,semester:e.target.value}))} className="form-control" placeholder="1" min="1" max="8" required /></div>
                      </div>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Department</label>
                          <select value={courseForm.departmentId} onChange={e=>setCourseForm(f=>({...f,departmentId:e.target.value}))} className="form-control" required>
                            <option value="">Select department</option>
                            {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
                          </select>
                        </div>
                        <div className="form-group"><label>Assign Faculty</label>
                          <select value={courseForm.facultyId} onChange={e=>setCourseForm(f=>({...f,facultyId:e.target.value}))} className="form-control">
                            <option value="">Optional</option>
                            {faculty.map(f=><option key={f.id} value={f.id}>{f.user?.fullName}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="form-group"><label>Description</label><textarea value={courseForm.description} onChange={e=>setCourseForm(f=>({...f,description:e.target.value}))} className="form-control" placeholder="Course description" /></div>
                      <div className="form-actions">
                        <button type="submit" className="btn btn-primary btn-sm">Create</button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={()=>setShowCourse(false)}>Cancel</button>
                      </div>
                    </form>
                  </div>
                )}
                {courses.length === 0
                  ? <EmptyState icon={BookOpen} title="No courses" description="Create your first course above." />
                  : <div className="table-container">
                      <table>
                        <thead><tr><th>Code</th><th>Course Name</th><th>Department</th><th>Credits</th><th>Semester</th><th>Faculty</th><th>Actions</th></tr></thead>
                        <tbody>
                          {courses.map(c=>(
                            <tr key={c.id}>
                              <td><code style={{background:'var(--surface2)',padding:'2px 8px',borderRadius:4,fontSize:12}}>{c.code}</code></td>
                              <td className="td-primary">{c.name}</td>
                              <td style={{color:'var(--text-muted)'}}>{c.departmentName||c.department?.name||'—'}</td>
                              <td>{c.credits}</td><td>{c.semester}</td>
                              <td style={{color:'var(--text-muted)'}}>
                                
                                <td><select className="form-control" value={c.facultyId || ""} onChange={(e) => handleAssign(c.id, e.target.value)}
  >
    <option value="">Unassigned</option>
    {faculty.map(f => (
      <option key={f.id} value={f.id}>
        {f.user?.fullName}
      </option>
    ))}
  </select>
</td>

  {c.facultyName || c.assignedFaculty?.user?.fullName ? (
    c.facultyName || c.assignedFaculty?.user?.fullName
  ) : (
    <span className="badge badge-gray">Unassigned</span>
  )}

  <br />
  


</td>
<td>
  <button
    className="btn btn-danger btn-sm"
    onClick={() => handleDelete(c.id)}
  >
    Delete
  </button>
</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                }
              </div>
            </div>
          )}

          {/* ── FACULTY ── */}
          {tab === 'Faculty' && (
            <div className="card">
              <div className="card-header"><h3>Faculty Members</h3>
                <button className="btn btn-primary btn-sm" onClick={()=>setShowFac(s=>!s)}>
                  {showFacForm?'Cancel':<><Plus size={14}/>Add Faculty</>}
                </button>
              </div>
              <div className="card-body">
                {showFacForm && (
                  <div className="panel" style={{marginBottom:16}}>
                    <h4>Create Faculty Account</h4>
                    <form onSubmit={saveFaculty}>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Full Name</label><input value={facForm.fullName} onChange={e=>setFacForm(f=>({...f,fullName:e.target.value}))} className="form-control" placeholder="Dr. Full Name" required /></div>
                        <div className="form-group"><label>Employee ID</label><input value={facForm.employeeId} onChange={e=>setFacForm(f=>({...f,employeeId:e.target.value}))} className="form-control" placeholder="EMP001" required /></div>
                      </div>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Username</label><input value={facForm.username} onChange={e=>setFacForm(f=>({...f,username:e.target.value}))} className="form-control" placeholder="Login username" required /></div>
                        <div className="form-group"><label>Password</label><input type="password" value={facForm.password} onChange={e=>setFacForm(f=>({...f,password:e.target.value}))} className="form-control" placeholder="Min 6 chars" required /></div>
                      </div>
                      <div className="form-group"><label>Email</label><input type="email" value={facForm.email} onChange={e=>setFacForm(f=>({...f,email:e.target.value}))} className="form-control" placeholder="faculty@university.com" required /></div>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Phone</label><input value={facForm.phoneNumber} onChange={e=>setFacForm(f=>({...f,phoneNumber:e.target.value}))} className="form-control" placeholder="+91 9876543210" /></div>
                        <div className="form-group"><label>Designation</label><input value={facForm.designation} onChange={e=>setFacForm(f=>({...f,designation:e.target.value}))} className="form-control" placeholder="Professor / HOD" /></div>
                      </div>
                      <div className="form-grid-2">
                        <div className="form-group"><label>Qualification</label><input value={facForm.qualification} onChange={e=>setFacForm(f=>({...f,qualification:e.target.value}))} className="form-control" placeholder="PhD / M.Tech" /></div>
                        <div className="form-group"><label>Specialization</label><input value={facForm.specialization} onChange={e=>setFacForm(f=>({...f,specialization:e.target.value}))} className="form-control" placeholder="e.g. Data Structures" /></div>
                      </div>
                      <div className="form-group"><label>Department</label>
                        <select value={facForm.departmentId} onChange={e=>setFacForm(f=>({...f,departmentId:e.target.value}))} className="form-control" required>
                          <option value="">Select department</option>
                          {departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                      </div>
                      <div className="form-actions">
                        <button type="submit" className="btn btn-primary btn-sm">Create Faculty</button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={()=>setShowFac(false)}>Cancel</button>
                      </div>
                    </form>
                  </div>
                )}
                {faculty.length === 0
                  ? <EmptyState icon={Users} title="No faculty" description="Add your first faculty member above." />
                  : <div className="table-container">
                      <table>
                        <thead><tr><th>Name</th><th>Department</th><th>Designation</th><th>Employee ID</th><th>Email</th></tr></thead>
                        <tbody>
                          {faculty.map(f=>(
                            <tr key={f.id}>
                              <td className="td-primary">{f.user?.fullName||'—'}</td>
                              <td style={{color:'var(--text-muted)'}}>{f.department?.name||'—'}</td>
                              <td>{f.designation?.toLowerCase().includes('hod')
                                ? <span className="badge badge-purple">HOD</span>
                                : <span className="badge badge-gray">{f.designation||'Faculty'}</span>}</td>
                              <td className="mono">{f.employeeId}</td>
                              <td style={{color:'var(--text-muted)',fontSize:13}}>{f.user?.email||'—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                }
              </div>
            </div>
          )}

          {/* ── REPORTS ── */}
          {tab === 'Reports' && (
            <>
              <div className="card" style={{marginBottom:16}}>
                <div className="card-header">
                  <h3>Pending Approvals</h3>
                  {pending.length > 0 && <span className="badge badge-warning">{pending.length} pending</span>}
                </div>
                <div className="card-body">
                  {pending.length === 0
                    ? <EmptyState icon={CheckCircle2} title="All caught up!" description="No pending student approvals." />
                    : <div className="table-container">
                        <table>
                          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Applied</th><th>Actions</th></tr></thead>
                          <tbody>
                            {pending.map(s=>(
                              <tr key={s.id}>
                                <td className="td-primary">{s.fullName}</td>
                                <td>{s.email}</td>
                                <td style={{color:'var(--text-muted)'}}>{s.phoneNumber||'—'}</td>
                                <td className="mono" style={{fontSize:12}}>{s.createdAt?.split('T')[0]||'—'}</td>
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
              <div className="card">
                <div className="card-header"><h3>All Students ({allStudents.length})</h3></div>
                <div className="card-body">
                  {allStudents.length === 0
                    ? <EmptyState icon={GraduationCap} title="No students" description="Students will appear here after registration." />
                    : <div className="table-container">
                        <table>
                          <thead><tr><th>Name</th><th>Email</th><th>Username</th><th>Status</th></tr></thead>
                          <tbody>
                            {allStudents.map(s=>(
                              <tr key={s.id}>
                                <td className="td-primary">{s.fullName}</td>
                                <td>{s.email}</td>
                                <td className="mono">{s.username}</td>
                                <td>{s.status==='ACTIVE'?<span className="badge badge-success">Active</span>:s.status==='REJECTED'?<span className="badge badge-danger">Rejected</span>:<span className="badge badge-warning">Pending</span>}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                  }
                </div>
              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}