import { useState, useEffect } from 'react'
import { Sidebar, Topbar, StatCard, Spinner, EmptyState } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import api from '../api/axios'
import {
  BookOpen, ClipboardList, BarChart3, Plus, Download,
  CalendarDays, TrendingUp, AlertCircle, CheckCircle2, XCircle, Clock
} from 'lucide-react'

export default function StudentDashboard() {
  const { user }  = useAuth()
  const toast     = useToast()
  const [tab, setTab]         = useState('Overview')
  const [profile, setProfile] = useState(null)
  const [courses, setCourses] = useState([])
  const [allCourses, setAll]  = useState([])
  const [marks, setMarks]     = useState([])
  const [leaves, setLeaves]   = useState([])
  const [attendance, setAtt]  = useState({})
  const [loading, setLoading] = useState(true)
  const [showEnroll, setShowEnroll]     = useState(false)
  const [showLeaveForm, setShowLeave]   = useState(false)
  const [leaveForm, setLeaveForm]       = useState({ reason:'', fromDate:'', toDate:'' })

  useEffect(() => { fetchAll() }, [])

  function extractList(res) {
    const d = res?.data; if (Array.isArray(d)) return d; if (Array.isArray(d?.data)) return d.data; return []
  }

  async function fetchAll() {
    setLoading(true)
    try {
      const [pRes, cRes, mRes, lRes] = await Promise.all([
        api.get('/student/profile'), api.get('/student/courses'),
        api.get('/student/marks'),   api.get('/student/leaves')
      ])
      const prof = pRes.data?.data || pRes.data
      const enrolled = extractList(cRes)
      setProfile(prof); setCourses(enrolled)
      setMarks(extractList(mRes)); setLeaves(extractList(lRes))

      const attMap = {}
      await Promise.all(enrolled.map(async c => {
        try { const r = await api.get(`/student/attendance/${c.id}`); attMap[c.id] = r.data?.data || r.data }
        catch { attMap[c.id] = null }
      }))
      setAtt(attMap)
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  async function fetchAllCourses() {
    const r = await api.get('/courses')
    const list = extractList(r); setAll(list)
  }

  async function enroll(courseId) {
    try {
      await api.post(`/student/courses/${courseId}/enroll`)
      toast('Enrolled successfully!', 'success'); setShowEnroll(false); fetchAll()
    } catch(e) { toast(e.response?.data?.message || 'Enrollment failed', 'error') }
  }

  async function applyLeave(e) {
    e.preventDefault()
    try {
      await api.post('/student/leaves', leaveForm)
      toast('Leave application submitted!', 'success')
      setLeaveForm({ reason:'', fromDate:'', toDate:'' }); setShowLeave(false)
      const r = await api.get('/student/leaves'); setLeaves(extractList(r))
    } catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }

  async function downloadMarksheet() {
    try {
      const r = await api.get('/student/marksheet'); const data = r.data?.data || r.data
      const blob = new Blob([JSON.stringify(data, null, 2)], { type:'text/plain' })
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download:'marksheet.txt' })
      a.click(); toast('Marksheet downloaded!', 'success')
    } catch { toast('Failed to download', 'error') }
  }

  const enrolledIds = new Set(courses.map(c => c.id))
  const available   = allCourses.filter(c => !enrolledIds.has(c.id))
  const avgAtt = (() => {
    const vals = Object.values(attendance).filter(a => a?.percentage != null)
    if (!vals.length) return 'N/A'
    return (vals.reduce((s,a) => s + Number(a.percentage), 0) / vals.length).toFixed(1) + '%'
  })()

  const marksByCourse = marks.reduce((acc, m) => {
    const key = m.course?.id || m.courseId
    if (!acc[key]) acc[key] = { name: m.course?.name || '—', midterm:null, final:null, grade:null }
    if (m.examType === 'MIDTERM') { acc[key].midterm = m.marksObtained; acc[key].grade = m.grade }
    if (m.examType === 'FINAL')   { acc[key].final   = m.marksObtained; acc[key].grade = m.grade || acc[key].grade }
    return acc
  }, {})

  const profName   = profile?.user?.fullName || user?.fullName || '—'
  const profEnroll = profile?.enrollmentNumber
  const profDept   = profile?.department?.name || 'Not assigned'
  const profEmail  = profile?.user?.email || '—'
  const profSem    = profile?.currentSemester || 1

  if (loading) return (
    <div className="app-shell">
      <Sidebar activeTab={tab} onTabChange={setTab} />
      <div className="main-content"><Spinner text="Loading your dashboard…" /></div>
    </div>
  )

  return (
    <div className="app-shell">
      <Sidebar activeTab={tab} onTabChange={setTab} />
      <div className="main-content">
        <Topbar title="Student Dashboard" subtitle={`Good to see you, ${profName.split(' ')[0]}!`} />
        <div className="page-body">

          {/* Profile Hero */}
          <div className="profile-hero" style={{ marginBottom: 20 }}>
            <div className="profile-hero-inner">
              <div className="profile-hero-avatar">{profName.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
              <div className="profile-hero-info">
                <div className="profile-hero-name">{profName}</div>
                <div className="profile-hero-id">{profEnroll ? `ID: ${profEnroll}` : 'Pending Approval'}</div>
                <div className="profile-hero-meta">
                  <div className="profile-hero-item"><label>Department</label><span>{profDept}</span></div>
                  <div className="profile-hero-item"><label>Semester</label><span>{profSem}th Semester</span></div>
                  <div className="profile-hero-item"><label>Email</label><span>{profEmail}</span></div>
                  <div className="profile-hero-item"><label>CGPA</label><span>N/A</span></div>
                </div>
              </div>
            </div>
          </div>

          {/* ── OVERVIEW ── */}
          {tab === 'Overview' && (
            <div className="stats-grid cols-3">
              <StatCard label="Enrolled Courses"    value={courses.length}    icon={BookOpen}      colorIdx={0} />
              <StatCard label="Avg. Attendance"     value={avgAtt}            icon={ClipboardList} colorIdx={1} />
              <StatCard label="Current CGPA"        value="N/A"               icon={TrendingUp}    colorIdx={2} />
            </div>
          )}

          {/* ── COURSES ── */}
          {tab === 'Courses' && (
            <div className="card">
              <div className="card-header">
                <h3>My Courses</h3>
                <button className="btn btn-primary btn-sm" onClick={() => { setShowEnroll(s=>!s); if (!showEnroll) fetchAllCourses() }}>
                  {showEnroll ? 'Close' : <><Plus size={14} /> Enroll in Course</>}
                </button>
              </div>
              <div className="card-body">
                {showEnroll && (
                  <div className="panel" style={{ marginBottom: 16 }}>
                    <h4>Available Courses</h4>
                    {available.length === 0
                      ? <EmptyState icon={BookOpen} title="No courses available" description="You are already enrolled in all available courses." />
                      : <div className="course-list">
                          {available.map(c => (
                            <div key={c.id} className="course-item">
                              <div className="course-item-info">
                                <h4>{c.name}</h4>
                                <p>{c.code} · {c.credits} Credits · Semester {c.semester}</p>
                              </div>
                              <div className="course-item-right">
                                <span className="credits-tag">{c.credits} cr</span>
                                <button className="btn btn-primary btn-sm" onClick={() => enroll(c.id)}>Enroll</button>
                              </div>
                            </div>
                          ))}
                        </div>
                    }
                  </div>
                )}

                {courses.length === 0
                  ? <EmptyState icon={BookOpen} title="No courses yet" description="Click 'Enroll in Course' to join your first course." />
                  : <div className="course-list">
                      {courses.map(c => (
                        <div key={c.id} className="course-item">
                          <div className="course-item-info">
                            <h4>{c.name}</h4>
                            <p>{c.code} · Instructor: {c.assignedFaculty?.user?.fullName || 'TBA'}</p>
                          </div>
                          <div className="course-item-right">
                            <span className="credits-tag">{c.credits} Credits</span>
                            <span className="badge badge-success">Active</span>
                          </div>
                        </div>
                      ))}
                    </div>
                }
              </div>
            </div>
          )}

          {/* ── ATTENDANCE ── */}
          {tab === 'Attendance' && (
            <div className="card">
              <div className="card-header"><h3>Attendance Records</h3></div>
              <div className="card-body">
                {courses.length === 0
                  ? <EmptyState icon={ClipboardList} title="No courses enrolled" description="Enroll in courses first to view attendance." />
                  : <div className="table-container">
                      <table>
                        <thead><tr><th>Course</th><th>Present</th><th>Total Classes</th><th>Percentage</th><th>Status</th></tr></thead>
                        <tbody>
                          {courses.map(c => {
                            const att = attendance[c.id]
                            const pct = att?.percentage != null ? Number(att.percentage) : null
                            const status = pct == null ? null : pct >= 75 ? 'good' : pct >= 60 ? 'avg' : 'low'
                            return (
                              <tr key={c.id}>
                                <td className="td-primary">{c.name}</td>
                                <td>{att?.present ?? '—'}</td>
                                <td>{att?.totalClasses ?? '—'}</td>
                                <td><strong>{pct != null ? pct + '%' : '—'}</strong></td>
                                <td>
                                  {status === 'good' && <span className="badge badge-success">Good</span>}
                                  {status === 'avg'  && <span className="badge badge-warning">Average</span>}
                                  {status === 'low'  && <span className="badge badge-danger">Low</span>}
                                  {status === null   && <span className="badge badge-gray">No data</span>}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                }
              </div>
            </div>
          )}

          {/* ── MARKS ── */}
          {tab === 'Marks' && (
            <>
              <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-header">
                  <h3>Examination Results</h3>
                  <button className="btn btn-secondary btn-sm" onClick={downloadMarksheet}>
                    <Download size={14} /> Download Marksheet
                  </button>
                </div>
                <div className="card-body">
                  {Object.keys(marksByCourse).length === 0
                    ? <EmptyState icon={BarChart3} title="No marks yet" description="Faculty will upload your marks after examinations." />
                    : <div className="table-container">
                        <table>
                          <thead><tr><th>Course</th><th>Mid-Term</th><th>Final</th><th>Average</th><th>Grade</th></tr></thead>
                          <tbody>
                            {Object.values(marksByCourse).map((m, i) => {
                              const vals = [m.midterm, m.final].filter(v => v != null)
                              const avg  = vals.length ? (vals.reduce((a,b) => a+b, 0)/vals.length).toFixed(1) : '—'
                              return (
                                <tr key={i}>
                                  <td className="td-primary">{m.name}</td>
                                  <td>{m.midterm ?? '—'}</td>
                                  <td>{m.final   ?? '—'}</td>
                                  <td><strong>{avg}</strong></td>
                                  <td>{m.grade ? <span className="badge-grade">{m.grade}</span> : '—'}</td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                  }
                </div>
              </div>

              {/* Leave Applications */}
              <div className="card">
                <div className="card-header">
                  <h3>Leave Applications</h3>
                  <button className="btn btn-outline btn-sm" onClick={() => setShowLeave(s=>!s)}>
                    {showLeaveForm ? 'Cancel' : <><Plus size={14} /> Apply for Leave</>}
                  </button>
                </div>
                <div className="card-body">
                  {showLeaveForm && (
                    <div className="panel" style={{ marginBottom: 16 }}>
                      <form onSubmit={applyLeave}>
                        <div className="form-group">
                          <label>Reason for Leave</label>
                          <textarea value={leaveForm.reason} onChange={e=>setLeaveForm(f=>({...f,reason:e.target.value}))} className="form-control" placeholder="Describe your reason" required />
                        </div>
                        <div className="form-grid-2">
                          <div className="form-group">
                            <label>From Date</label>
                            <input type="date" value={leaveForm.fromDate} onChange={e=>setLeaveForm(f=>({...f,fromDate:e.target.value}))} className="form-control" required />
                          </div>
                          <div className="form-group">
                            <label>To Date</label>
                            <input type="date" value={leaveForm.toDate} onChange={e=>setLeaveForm(f=>({...f,toDate:e.target.value}))} className="form-control" required />
                          </div>
                        </div>
                        <button type="submit" className="btn btn-primary btn-sm">Submit Application</button>
                      </form>
                    </div>
                  )}

                  {leaves.length === 0
                    ? <EmptyState icon={CalendarDays} title="No leave applications" description="Apply for leave using the button above." />
                    : <div className="table-container">
                        <table>
                          <thead><tr><th>Reason</th><th>From</th><th>To</th><th>Status</th><th>Remarks</th></tr></thead>
                          <tbody>
                            {leaves.map(l => (
                              <tr key={l.id}>
                                <td>{l.reason}</td>
                                <td className="mono">{l.fromDate}</td>
                                <td className="mono">{l.toDate}</td>
                                <td>
                                  {l.status === 'APPROVED' && <span className="badge badge-success"><CheckCircle2 size={11} style={{marginRight:4}} />Approved</span>}
                                  {l.status === 'REJECTED' && <span className="badge badge-danger"><XCircle size={11} style={{marginRight:4}} />Rejected</span>}
                                  {l.status === 'PENDING'  && <span className="badge badge-warning"><Clock size={11} style={{marginRight:4}} />Pending</span>}
                                </td>
                                <td style={{ color:'var(--text-muted)', fontSize:13 }}>{l.remarks || '—'}</td>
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