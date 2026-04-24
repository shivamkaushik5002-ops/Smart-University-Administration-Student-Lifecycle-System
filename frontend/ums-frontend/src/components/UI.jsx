import { useState } from 'react'
import {
  LayoutDashboard, BookOpen, ClipboardList, BarChart3, Users,
  Building2, GraduationCap, LogOut, ChevronDown, Settings,
  FileText, UserCheck, BookMarked, Bell, Shield
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

// ── SIDEBAR ──────────────────────────────────────────
const NAV_CONFIG = {
  STUDENT: [
    { label: 'Main', items: [
      { id: 'Overview',    icon: LayoutDashboard, label: 'Overview' },
      { id: 'Courses',     icon: BookOpen,         label: 'My Courses' },
      { id: 'Attendance',  icon: ClipboardList,    label: 'Attendance' },
      { id: 'Marks',       icon: BarChart3,        label: 'Results & Marks' },
    ]},
  ],
  FACULTY: [
    { label: 'Main', items: [
      { id: 'Overview',    icon: LayoutDashboard,  label: 'Overview' },
      { id: 'Courses',     icon: BookOpen,         label: 'My Courses' },
      { id: 'Attendance',  icon: ClipboardList,    label: 'Attendance' },
      { id: 'Marks',       icon: BarChart3,        label: 'Upload Marks' },
      { id: 'Content',     icon: FileText,         label: 'Course Content' },
    ]},
  ],
  ADMIN: [
    { label: 'Management', items: [
      { id: 'Overview',    icon: LayoutDashboard,  label: 'Overview' },
      { id: 'Departments', icon: Building2,        label: 'Departments' },
      { id: 'Courses',     icon: BookMarked,       label: 'Courses' },
      { id: 'Faculty',     icon: Users,            label: 'Faculty' },
    ]},
    { label: 'Reports', items: [
      { id: 'Reports',     icon: UserCheck,        label: 'Student Approvals' },
    ]},
  ],
  ADMISSION_OFFICER: [
    { label: 'Admissions', items: [
      { id: 'Applications', icon: ClipboardList,   label: 'Applications' },
      { id: 'Register',     icon: GraduationCap,   label: 'Register Student' },
      { id: 'Approved',     icon: UserCheck,       label: 'Approved' },
    ]},
  ],
}

const ROLE_LABELS = {
  STUDENT: 'Student',
  FACULTY: 'Faculty',
  ADMIN: 'Administrator',
  ADMISSION_OFFICER: 'Admission Officer',
}

export function Sidebar({ activeTab, onTabChange, badgeCount }) {
  const { user, logout } = useAuth()
  const role = user?.role || 'STUDENT'
  const sections = NAV_CONFIG[role] || []
  const initials = (user?.fullName || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <aside className="sidebar">
      {/* Brand */}
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <GraduationCap size={20} />
        </div>
        <div>
          <div className="sidebar-brand-text">UMS</div>
          <div className="sidebar-brand-sub">University Portal</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        {sections.map(sec => (
          <div key={sec.label}>
            <div className="sidebar-section-label">{sec.label}</div>
            {sec.items.map(item => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  className={`nav-item ${isActive ? 'active' : ''}`}
                  onClick={() => onTabChange(item.id)}
                >
                  <span className="nav-icon"><Icon size={16} /></span>
                  {item.label}
                  {item.id === 'Reports' && badgeCount > 0 && (
                    <span className="nav-badge">{badgeCount}</span>
                  )}
                  {item.id === 'Applications' && badgeCount > 0 && (
                    <span className="nav-badge">{badgeCount}</span>
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user?.fullName || user?.username}</div>
            <div className="sidebar-user-role">{ROLE_LABELS[role]}</div>
          </div>
        </div>
        <button className="logout-btn" onClick={logout}>
          <LogOut size={14} />
          Sign out
        </button>
      </div>
    </aside>
  )
}

// ── TOPBAR ──────────────────────────────────────────
export function Topbar({ title, subtitle }) {
  const { user } = useAuth()
  const role = user?.role || ''
  const roleColors = { STUDENT:'badge-purple', FACULTY:'badge-info', ADMIN:'badge-black', ADMISSION_OFFICER:'badge-success' }
  const roleLabels = { STUDENT:'Student', FACULTY:'Faculty', ADMIN:'Admin', ADMISSION_OFFICER:'Admission' }

  return (
    <div className="topbar">
      <div className="topbar-left">
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      <div className="topbar-right">
        <span className={`badge ${roleColors[role] || 'badge-gray'}`}>
          <Shield size={12} style={{ marginRight: 4 }} />
          {roleLabels[role]}
        </span>
      </div>
    </div>
  )
}

// ── STAT CARD ──────────────────────────────────────────
const ICON_COLORS = ['indigo','emerald','amber','rose','blue','violet']

export function StatCard({ label, value, icon: Icon, colorIdx = 0, valueColor }) {
  const color = ICON_COLORS[colorIdx % ICON_COLORS.length]
  return (
    <div className="stat-card">
      <div className={`stat-icon-box ${color}`}>
        {Icon && <Icon size={20} />}
      </div>
      <div className="stat-info">
        <div className="stat-label">{label}</div>
        <div className={`stat-value ${valueColor || ''}`}>{value ?? '—'}</div>
      </div>
    </div>
  )
}

// ── SPINNER ──────────────────────────────────────────
export function Spinner({ text = 'Loading...' }) {
  return (
    <div className="spinner-wrap">
      <div className="spinner" />
      <span className="spinner-text">{text}</span>
    </div>
  )
}

// ── EMPTY STATE ──────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && <div className="empty-icon"><Icon size={24} /></div>}
      <h4>{title}</h4>
      {description && <p>{description}</p>}
      {action}
    </div>
  )
}