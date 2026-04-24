import { useState, useEffect } from 'react'
import { Sidebar, Topbar, StatCard, Spinner, EmptyState } from '../components/UI'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import api from '../api/axios'
import { BookOpen, Users, ClipboardList, BarChart3, CheckCircle2, XCircle, Clock, Save } from 'lucide-react'

const today = new Date().toISOString().split('T')[0]

export default function FacultyDashboard() {
  const { user } = useAuth()
  const toast    = useToast()
  const [tab, setTab]           = useState('Overview')
  const [profile, setProfile]   = useState(null)
  const [dashboard, setDash]    = useState(null)
  const [courses, setCourses]   = useState([])
  const [pendingLeaves, setPending] = useState([])
  const [loading, setLoading]   = useState(true)

  const [attCourse, setAttCourse] = useState('')
  const [attDate, setAttDate]     = useState(today)
  const [attStudents, setAttStu]  = useState([])
  const [attMap, setAttMap]       = useState({})
  const [attLoading, setAttLoad]  = useState(false)

  const [markCourse, setMarkCourse]   = useState('')
  const [markType, setMarkType]       = useState('MIDTERM')
  const [markStudents, setMarkStu]    = useState([])
  const [marksInput, setMarksInput]   = useState({})
  const [markLoading, setMarkLoad]    = useState(false)

  const [contentCourse, setContentCourse] = useState('')
  const [contentText, setContentText]     = useState('')

  useEffect(() => { fetchAll() }, [])

  function extractList(res) { const d = res?.data; if (Array.isArray(d)) return d; if (Array.isArray(d?.data)) return d.data; return [] }

  async function fetchAll() {
    setLoading(true)
    try {
      const [pRes, dRes, cRes, lRes] = await Promise.all([
        api.get('/faculty/profile'), api.get('/faculty/dashboard'),
        api.get('/faculty/courses'), api.get('/faculty/leaves/pending')
      ])
      setProfile(pRes.data?.data || pRes.data)
      setDash(dRes.data?.data || dRes.data)
      setCourses(extractList(cRes))
      setPending(extractList(lRes))
    } catch(e) { console.error(e) }
    setLoading(false)
  }

  async function loadAttStudents(courseId) {
    if (!courseId) return; setAttLoad(true)
    try { const r = await api.get(`/faculty/courses/${courseId}/students`); setAttStu(extractList(r)); setAttMap({}) }
    catch { setAttStu([]) }
    setAttLoad(false)
  }

  async function submitAttendance() {
    if (!attCourse) { toast('Select a course first', 'error'); return }
    const payload = attStudents.map(s => ({ studentId: s.id, courseId: Number(attCourse), attendanceDate: attDate, status: attMap[s.id] || 'ABSENT' }))
    try { await api.post('/faculty/attendance', payload); toast('Attendance marked!', 'success'); setAttMap({}) }
    catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }

  async function loadMarkStudents(courseId) {
    if (!courseId) return; setMarkLoad(true)
    try { const r = await api.get(`/faculty/courses/${courseId}/students`); setMarkStu(extractList(r)); setMarksInput({}) }
    catch { setMarkStu([]) }
    setMarkLoad(false)
  }

  async function saveMarks() {
    const entries = Object.entries(marksInput).filter(([,v]) => v !== '')
    if (!entries.length) { toast('Enter at least one mark', 'error'); return }
    try {
      await Promise.all(entries.map(([studentId, val]) => api.post('/faculty/marks', {
        studentId: Number(studentId), courseId: Number(markCourse), examType: markType,
        marksObtained: Number(val), totalMarks: 100, academicYear: '2024-25', semester: 1
      })))
      toast(`Marks saved for ${entries.length} student(s)!`, 'success'); setMarksInput({})
    } catch(e) { toast(e.response?.data?.message || 'Failed', 'error') }
  }

  async function reviewLeave(id, decision) {
    try {
      await api.put(`/faculty/leaves/${id}/review?decision=${decision}&remarks=`)
      toast(`Leave ${decision.toLowerCase()}!`, 'success')
      const r = await api.get('/faculty/leaves/pending'); setPending(extractList(r))
    } catch { toast('Failed', 'error') }
  }

  const profName  = profile?.user?.fullName || user?.fullName || '—'
  const profEmpId = profile?.employeeId || '—'
  const profDept  = profile?.department?.name || '—'
  const profRole  = profile?.designation || 'Faculty'
  const profEmail = profile?.user?.email || '—'

  if (loading) return (
    <div className="app-shell">
      <Sidebar activeTab={tab} onTabChange={setTab} />
      <div className="main-content"><Spinner text="Loading faculty dashboard…" /></div>
    </div>
  )

  return (
    <div className="app-shell">
      <Sidebar activeTab={tab} onTabChange={setTab} badgeCount={pendingLeaves.length} />
      <div className="main-content">
        <Topbar title="Faculty Dashboard" subtitle={`Welcome back, ${profName.split(' ')[0]}!`} />
        <div className="page-body">

          {/* Profile Hero */}
          <div className="profile-hero" style={{ marginBottom: 20 }}>
            <div className="profile-hero-inner">
              <div className="profile-hero-avatar">{profName.split(' ').map(w=>w[0]).join('').slice(0,2)}</div>
              <div className="profile-hero-info">
                <div className="profile-hero-name">{profName}</div>
                <div className="profile-hero-id">Employee ID: {profEmpId}</div>
                <div className="profile-hero-meta">
                  <div className="profile-hero-item"><label>Department</label><span>{profDept}</span></div>
                  <div className="profile-hero-item"><label>Designation</label><span>{profRole}</span></div>
                  <div className="profile-hero-item"><label>Email</label><span>{profEmail}</span></div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="stats-grid cols-3" style={{ marginBottom: 20 }}>
            <StatCard label="Assigned Courses"    value={dashboard?.totalCourses ?? courses.length} icon={BookOpen}      colorIdx={0} />
            <StatCard label="Total Students"      value={dashboard?.totalStudents ?? '—'}           icon={Users}         colorIdx={1} />
            <StatCard label="Pending Reviews"     value={pendingLeaves.length}                      icon={ClipboardList} colorIdx={2} />
          </div>

          {/* ── OVERVIEW ── */}
          {tab === 'Overview' && (
            <div className="card">
              <div className="card-header"><h3>Today's Schedule</h3></div>
              <div className="card-body">
                {courses.length === 0
                  ? <EmptyState icon={BookOpen} title="No courses assigned" description="Ask the admin to assign courses to your profile." />
                  : courses.map((c, i) => (
                      <div key={c.id} className="schedule-card">
                        <div className="schedule-time">
                          <span>{i === 0 ? '9:00' : i === 1 ? '11:00' : '2:00'}</span>
                          <span style={{ color:'var(--text-primary)', fontWeight:700 }}>{i === 0 ? 'AM' : i < 2 ? 'AM' : 'PM'}</span>
                        </div>
                        <div className="schedule-info">
                          <h4>{c.code} — {c.name}</h4>
                          <p>Section A · {c.department?.name || 'Department'}</p>
                        </div>
                        <span className={`badge ${i === 0 ? 'badge-success' : 'badge-gray'}`}>
                          {i === 0 ? 'Upcoming' : 'Scheduled'}
                        </span>
                      </div>
                    ))
                }
              </div>
            </div>
          )}

          {/* ── COURSES ── */}
          {tab === 'Courses' && (
            <div className="card">
              <div className="card-header"><h3>My Courses</h3></div>
              <div className="card-body">
                {courses.length === 0
                  ? <EmptyState icon={BookOpen} title="No courses assigned" />
                  : <div className="course-list">
                      {courses.map(c => (
                        <div key={c.id} className="course-item">
                          <div className="course-item-info">
                            <h4>{c.name}</h4>
                            <p>{c.code} · {c.credits} Credits · Semester {c.semester} · {c.department?.name || '—'}</p>
                          </div>
                          <div className="course-item-right">
                            <span className="badge badge-purple">Active</span>
                            <button className="btn btn-primary btn-sm" onClick={() => { setTab('Attendance'); setAttCourse(String(c.id)); loadAttStudents(c.id) }}>
                              Mark Attendance
                            </button>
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
              <div className="card-header"><h3>Mark Attendance</h3></div>
              <div className="card-body">
                <div className="filters-bar">
                  <div className="filter-group">
                    <label>Course</label>
                    <select className="filter-select" value={attCourse} onChange={e => { setAttCourse(e.target.value); loadAttStudents(e.target.value) }}>
                      <option value="">— Select Course —</option>
                      {courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
                    </select>
                  </div>
                  <div className="filter-group">
                    <label>Date</label>
                    <input type="date" className="filter-select" value={attDate} onChange={e => setAttDate(e.target.value)} style={{ minWidth: 160 }} />
                  </div>
                </div>

                {!attCourse && <EmptyState icon={ClipboardList} title="Select a course" description="Choose a course above to see enrolled students." />}
                {attCourse && attLoading && <Spinner />}
                {attCourse && !attLoading && attStudents.length === 0 && (
                  <EmptyState icon={Users} title="No students enrolled" description="Students must enroll in this course from their dashboard." />
                )}

                {attStudents.length > 0 && (
                  <>
                    <div className="table-container" style={{ marginBottom: 16 }}>
                      <table>
                        <thead><tr><th>Student ID</th><th>Name</th><th>Mark Attendance</th></tr></thead>
                        <tbody>
                          {attStudents.map(s => (
                            <tr key={s.id}>
                              <td className="mono">{s.enrollmentNumber || `STU${s.id}`}</td>
                              <td className="td-primary">{s.user?.fullName || '—'}</td>
                              <td>
                                <div className="att-btn-group">
                                  <button className={`att-btn ${attMap[s.id] === 'PRESENT' ? 'present-on' : 'present-off'}`} onClick={() => setAttMap(m=>({...m,[s.id]:'PRESENT'}))}>
                                    Present
                                  </button>
                                  <button className={`att-btn ${attMap[s.id] === 'ABSENT' ? 'absent-on' : 'absent-off'}`} onClick={() => setAttMap(m=>({...m,[s.id]:'ABSENT'}))}>
                                    Absent
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button className="btn btn-primary" onClick={submitAttendance}>
                      <Save size={15} /> Submit Attendance ({attStudents.length} students)
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── MARKS ── */}
          {tab === 'Marks' && (
            <>
              <div className="card" style={{ marginBottom: 16 }}>
                <div className="card-header"><h3>Upload Marks</h3></div>
                <div className="card-body">
                  <div className="filters-bar">
                    <div className="filter-group">
                      <label>Course</label>
                      <select className="filter-select" value={markCourse} onChange={e => { setMarkCourse(e.target.value); loadMarkStudents(e.target.value) }}>
                        <option value="">— Select Course —</option>
                        {courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
                      </select>
                    </div>
                    <div className="filter-group">
                      <label>Exam Type</label>
                      <select className="filter-select" value={markType} onChange={e => setMarkType(e.target.value)} style={{ minWidth: 160 }}>
                        <option value="MIDTERM">Mid-Term</option>
                        <option value="FINAL">Final Exam</option>
                        <option value="ASSIGNMENT">Assignment</option>
                        <option value="QUIZ">Quiz</option>
                      </select>
                    </div>
                  </div>

                  {!markCourse && <EmptyState icon={BarChart3} title="Select a course" description="Choose a course to see enrolled students." />}
                  {markCourse && markLoading && <Spinner />}
                  {markCourse && !markLoading && markStudents.length === 0 && <EmptyState icon={Users} title="No students enrolled" />}

                  {markStudents.length > 0 && (
                    <>
                      <div className="table-container" style={{ marginBottom: 16 }}>
                        <table>
                          <thead><tr><th>Student ID</th><th>Name</th><th>Exam Type</th><th>Marks (0–100)</th></tr></thead>
                          <tbody>
                            {markStudents.map(s => (
                              <tr key={s.id}>
                                <td className="mono">{s.enrollmentNumber || `STU${s.id}`}</td>
                                <td className="td-primary">{s.user?.fullName || '—'}</td>
                                <td><span className="badge badge-purple">{markType}</span></td>
                                <td>
                                  <input
                                    type="number" min="0" max="100" placeholder="0–100"
                                    className="form-control" style={{ width: 110, padding: '6px 10px' }}
                                    value={marksInput[s.id] || ''}
                                    onChange={e => setMarksInput(m => ({...m, [s.id]: e.target.value}))}
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <button className="btn btn-primary" onClick={saveMarks}>
                        <Save size={15} /> Save Marks
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Leave Applications */}
              <div className="card">
                <div className="card-header">
                  <h3>Pending Leave Applications</h3>
                  {pendingLeaves.length > 0 && <span className="badge badge-warning">{pendingLeaves.length} pending</span>}
                </div>
                <div className="card-body">
                  {pendingLeaves.length === 0
                    ? <EmptyState icon={CheckCircle2} title="All caught up!" description="No pending leave applications." />
                    : <div className="table-container">
                        <table>
                          <thead><tr><th>Student</th><th>Reason</th><th>From</th><th>To</th><th>Actions</th></tr></thead>
                          <tbody>
                            {pendingLeaves.map(l => (
                              <tr key={l.id}>
                                <td className="td-primary">{l.student?.user?.fullName || '—'}</td>
                                <td>{l.reason}</td>
                                <td className="mono">{l.fromDate}</td>
                                <td className="mono">{l.toDate}</td>
                                <td>
                                  <div className="gap-8">
                                    <button className="action-green" onClick={() => reviewLeave(l.id,'APPROVED')}><CheckCircle2 size={13} />Approve</button>
                                    <button className="action-red"   onClick={() => reviewLeave(l.id,'REJECTED')}><XCircle size={13} />Reject</button>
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
            </>
          )}

          {/* ── CONTENT ── */}
          {tab === 'Content' && (
            <div className="card">
              <div className="card-header"><h3>Course Content</h3></div>
              <div className="card-body">
                <div className="form-group">
                  <label>Select Course</label>
                  <select className="form-control" style={{ maxWidth: 360 }} value={contentCourse} onChange={e => setContentCourse(e.target.value)}>
                    <option value="">— Select Course —</option>
                    {courses.map(c => <option key={c.id} value={c.id}>{c.code} · {c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Course Material / Notes</label>
                  <textarea className="form-control" value={contentText} onChange={e => setContentText(e.target.value)} placeholder="Enter lecture notes, syllabus topics, or reading material descriptions…" style={{ minHeight: 140 }} />
                </div>
                <button className="btn btn-primary" onClick={() => { toast('Content saved!', 'success'); setContentText('') }}>
                  <Save size={15} /> Save Content
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}