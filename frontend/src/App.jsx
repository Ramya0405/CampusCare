import { useCallback, useEffect, useMemo, useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import StudentPortal from './StudentPortal'
import {
  Activity, Bell, CheckCircle2, ChevronDown, CircleHelp,
  Clock3, LayoutDashboard, Plus, Search, Settings,
  Ticket, Users, X
} from 'lucide-react'
import { api } from './services/api'
import './App.css'

const statusClass = (status = '') => status.toLowerCase().replaceAll(' ', '-')

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value.replace?.(' ', 'T') ?? value)

  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function normalizeTicket(ticket) {
  const id = String(ticket.name ?? ticket.ticket_id ?? ticket.id ?? '')

  return {
    ...ticket,
    id,
    subject: ticket.subject ?? 'Untitled ticket',
    requester: ticket.requester ?? ticket.contact ?? ticket.raised_by ?? ticket.requester_email ?? 'Requester unavailable',
    email: ticket.email ?? ticket.requester_email ?? ticket.raised_by ?? '',
    category: ticket.category ?? ticket.ticket_type ?? 'Unspecified',
    status: ticket.status ?? 'Open',
    priority: ticket.priority ?? 'Medium',
    description: ticket.description ?? '',
    created: formatDate(ticket.creation ?? ticket.created),
    notes: ticket.notes ?? ticket.resolution_details ?? '',
    history: ticket.history ?? [],
  }
}


function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const result = await api.login(username, password)
      api.setToken(result.access_token)
      onLogin()
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      background: '#f4f7fb',
      padding: '24px'
    }}>
      <form onSubmit={handleSubmit} style={{
        width: '100%',
        maxWidth: '400px',
        background: '#fff',
        padding: '32px',
        borderRadius: '14px',
        boxShadow: '0 8px 30px rgba(0,0,0,0.08)'
      }}>
        <h1 style={{ marginBottom: '8px' }}>CampusCare Admin</h1>
        <p style={{ color: '#64748b', marginBottom: '24px' }}>
          Sign in to manage support tickets.
        </p>

        {error && (
          <p role="alert" style={{ color: '#b91c1c', marginBottom: '16px' }}>
            {error}
          </p>
        )}

        <label style={{ display: 'block', marginBottom: '16px' }}>
          Username
          <input
            required
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            style={{ display: 'block', width: '100%', padding: '12px', marginTop: '6px', boxSizing: 'border-box' }}
          />
        </label>

        <label style={{ display: 'block', marginBottom: '22px' }}>
          Password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            style={{ display: 'block', width: '100%', padding: '12px', marginTop: '6px', boxSizing: 'border-box' }}
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="primary-button"
          style={{ width: '100%', justifyContent: 'center' }}
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}

function AdminGate() {
  const [authenticated, setAuthenticated] = useState(api.isAuthenticated)

  function logout() {
    api.logout()
    setAuthenticated(false)
  }

  if (!authenticated) {
    return <AdminLogin onLogin={() => setAuthenticated(true)} />
  }

  return <AdminDashboard onLogout={logout} />
}

function AdminDashboard({ onLogout }) {
  const [tickets, setTickets] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [selectedDetails, setSelectedDetails] = useState(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All statuses')
  const [categoryFilter, setCategoryFilter] = useState('All categories')
  const [showCreate, setShowCreate] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [form, setForm] = useState({
    subject: '',
    description: '',
    requester_email: '',
    category: 'Incident',
  })
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [activeSection, setActiveSection] = useState('Dashboard')
  const loadTickets = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const result = await api.getTickets({ limit: 100, start: 0 })
      const records = (result.tickets ?? []).map(normalizeTicket)

      setTickets(records)
      setSelectedId((currentId) => {
        if (currentId && records.some((ticket) => ticket.id === currentId)) {
          return currentId
        }
        return records[0]?.id ?? null
      })
    } catch (err) {
      setError(err.message || 'Could not load tickets.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
  let cancelled = false

  async function fetchInitialTickets() {
    try {
      const result = await api.getTickets({ limit: 100, start: 0 })

      if (!cancelled) {
        const records = (result.tickets ?? []).map(normalizeTicket)
        setTickets(records)
        setSelectedId(records[0]?.id ?? null)
      }
    } catch (err) {
      if (!cancelled) {
        setError(err.message || 'Could not load tickets.')
      }
    } finally {
      if (!cancelled) {
        setLoading(false)
      }
    }
  }

  fetchInitialTickets()

  return () => {
    cancelled = true
  }
}, [])
  const selected = tickets.find((ticket) => ticket.id === selectedId)
  const selectedTicket = selectedDetails
    ? { ...selected, ...selectedDetails }
    : selected

  useEffect(() => {
  if (!selectedId || !showDetails) return

    let cancelled = false

    async function loadDetails() {
      setDetailsLoading(true)
      setActionError('')

      try {
        const [detailResult, historyResult] = await Promise.all([
          api.getTicket(selectedId),
          api.getTicketHistory(selectedId),
        ])

        if (cancelled) return

        const detail = normalizeTicket(detailResult)
        const history = (historyResult.history ?? []).map((item) => ({
          ...item,
          text: item.content ?? item.comment ?? 'Status updated',
          date: formatDate(item.creation),
          owner: item.owner ?? '',
        }))

        setSelectedDetails({
          ...detail,
          history,
          notes: detail.notes,
        })
      } catch (err) {
        if (!cancelled) {
          setActionError(`Could not load ticket details: ${err.message}`)
        }
      } finally {
        if (!cancelled) setDetailsLoading(false)
      }
    }

    loadDetails()

    return () => {
      cancelled = true
    }
  }, [selectedId, showDetails])

  const filteredTickets = useMemo(() => tickets.filter((ticket) => {
    const searchText = [
      ticket.id,
      ticket.subject,
      ticket.requester,
      ticket.email,
    ].join(' ').toLowerCase()

    const matchesSearch = searchText.includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'All statuses' || ticket.status === statusFilter
    const matchesCategory = categoryFilter === 'All categories' || ticket.category === categoryFilter

    return matchesSearch && matchesStatus && matchesCategory
  }), [tickets, search, statusFilter, categoryFilter])

  const counts = {
    total: tickets.length,
    open: tickets.filter((ticket) => ticket.status === 'Open').length,
    progress: tickets.filter((ticket) => ticket.status === 'In Progress').length,
    resolved: tickets.filter((ticket) => ticket.status === 'Resolved').length,
  }

  async function createTicket(event) {
    event.preventDefault()
    setActionLoading(true)
    setActionError('')

    try {
      const result = await api.createTicket({
        subject: form.subject.trim(),
        description: form.description.trim(),
        requester_email: form.requester_email.trim(),
        category: form.category,
      })

      const createdId = String(
        result.ticket_id ?? result.name ?? result.id ?? result.message?.ticket_id ?? result.message?.name ?? ''
      )

      const refreshed = await api.getTickets({ limit: 100, start: 0 })
      const records = (refreshed.tickets ?? []).map(normalizeTicket)
      setTickets(records)

      const newId = createdId || records[0]?.id || null

      setSelectedId(newId)
      setSelectedDetails(null)
      setShowCreate(false)
      setShowDetails(Boolean(newId))
      setForm({
        subject: '',
        description: '',
        requester_email: '',
        category: 'Incident',
      })

      if (!newId) {
        setActionError('Ticket was created, but its ID could not be identified. Refresh the ticket list.')
      }
    } catch (err) {
      setActionError(err.message || 'Could not create ticket.')
    } finally {
      setActionLoading(false)
    }
  }

  async function updateStatus() {
    if (!selected) return

    const nextStatus = selected.status === 'Open'
      ? 'In Progress'
      : selected.status === 'In Progress'
        ? 'Resolved'
        : null

    if (!nextStatus) return

    if (nextStatus === 'Resolved' && !resolutionNotes.trim()) {
      setActionError('Resolution notes are required before resolving a ticket.')
      return
    }

    setActionLoading(true)
    setActionError('')

    try {
      await api.updateTicketStatus(selected.id, {
        new_status: nextStatus,
        ...(nextStatus === 'Resolved'
          ? { resolution_notes: resolutionNotes.trim() }
          : {}),
      })

      setResolutionNotes('')
      await loadTickets()

      const [detailResult, historyResult] = await Promise.all([
        api.getTicket(selected.id),
        api.getTicketHistory(selected.id),
      ])

      const detail = normalizeTicket(detailResult)
      const history = (historyResult.history ?? []).map((item) => ({
        ...item,
        text: item.content ?? item.comment ?? 'Status updated',
        date: formatDate(item.creation),
        owner: item.owner ?? '',
      }))

      setSelectedDetails({ ...detail, history })
    } catch (err) {
      setActionError(err.message || 'Could not update ticket status.')
    } finally {
      setActionLoading(false)
    }
  }

  function openTicket(ticketId) {
    setSelectedId(ticketId)
    setSelectedDetails(null)
    setDetailsLoading(true)
    setShowDetails(true)
    setActionError('')
    setResolutionNotes('')
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Ticket size={21} /></div>
          <div><strong>CampusCare</strong><span>Support workspace</span></div>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav className="nav-menu">
          <button
  className={`nav-item ${activeSection === 'Dashboard' ? 'active' : ''}`}
  onClick={() => {
    setActiveSection('Dashboard')
    setStatusFilter('All statuses')
    setCategoryFilter('All categories')
  }}
>
  <LayoutDashboard size={18} /> Dashboard
</button>

<button
  className={`nav-item ${activeSection === 'All tickets' ? 'active' : ''}`}
  onClick={() => {
    setActiveSection('All tickets')
    setStatusFilter('All statuses')
    setCategoryFilter('All categories')
  }}
>
  <Ticket size={18} /> All tickets <span className="nav-count">{counts.total}</span>
</button>

<button
  className={`nav-item ${activeSection === 'Open tickets' ? 'active' : ''}`}
  onClick={() => {
    setActiveSection('Open tickets')
    setStatusFilter('Open')
    setCategoryFilter('All categories')
  }}
>
  <Clock3 size={18} /> Open tickets
</button>

<button
  className={`nav-item ${activeSection === 'Resolved' ? 'active' : ''}`}
  onClick={() => {
    setActiveSection('Resolved')
    setStatusFilter('Resolved')
    setCategoryFilter('All categories')
  }}
>
  <CheckCircle2 size={18} /> Resolved
</button>
</nav>

        <div className="nav-label second-label">MANAGE</div>
        <nav className="nav-menu">
          <button className="nav-item"><Users size={18} /> Requesters</button>
          <button className="nav-item"><Activity size={18} /> Activity</button>
          <button className="nav-item"><Settings size={18} /> Settings</button>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <CircleHelp size={19} />
            <strong>Need help?</strong>
            <p>Check the support documentation.</p>
            <span>View documentation ↗</span>
          </div>
          <div className="profile">
            <div className="avatar">RS</div>
            <div><strong>Support Admin</strong><span>Administrator</span></div>
            <ChevronDown size={16} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>Dashboard</strong></div>
          <div className="top-actions">
            <span className="today-label">{new Date().toLocaleDateString('en-IN', {
              weekday: 'long',
              day: '2-digit',
              month: 'long',
              year: 'numeric',
            })}</span>
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
            <button className="secondary-button" onClick={onLogout}>
              Log out
            </button>
            <div className="avatar small-avatar">RS</div>
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <p className="eyebrow">OVERVIEW</p>
              <h1>Good morning, Admin <span>👋</span></h1>
              <p className="subheading">Here's what's happening with your support tickets.</p>
            </div>
            <button className="primary-button" onClick={() => { setActionError(''); setShowCreate(true) }}>
              <Plus size={18} /> Create ticket
            </button>
          </div>

          {error && (
            <div role="alert" style={{ padding: '12px', marginBottom: '16px', borderRadius: '8px', background: '#fee2e2', color: '#991b1b' }}>
              {error}
              <button className="text-button" onClick={loadTickets}> Retry</button>
            </div>
          )}

          {actionError && (
            <div role="alert" style={{ padding: '12px', marginBottom: '16px', borderRadius: '8px', background: '#fee2e2', color: '#991b1b' }}>
              {actionError}
            </div>
          )}

          <div className="stats-grid">
            <StatCard label="Total tickets" value={counts.total} icon={<Ticket />} tone="blue" detail="All recorded tickets" />
            <StatCard label="Open tickets" value={counts.open} icon={<Clock3 />} tone="orange" detail="Awaiting action" />
            <StatCard label="In progress" value={counts.progress} icon={<Activity />} tone="purple" detail="Currently being handled" />
            <StatCard label="Resolved" value={counts.resolved} icon={<CheckCircle2 />} tone="green" detail="Successfully completed" />
          </div>

          <section className="tickets-panel">
            <div className="panel-heading">
              <div><h2>Recent tickets</h2><p>Manage and track support requests</p></div>
              <button className="text-button" onClick={() => {
                setStatusFilter('All statuses')
                setCategoryFilter('All categories')
                setSearch('')
              }}>View all tickets →</button>
            </div>

            <div className="filters">
              <div className="search-box">
                <Search size={17} />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tickets..." />
              </div>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option>All statuses</option><option>Open</option><option>In Progress</option><option>Resolved</option>
              </select>
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option>All categories</option><option>Incident</option><option>Bug</option><option>Question</option>
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>TICKET</th><th>REQUESTER</th><th>CATEGORY</th><th>STATUS</th><th>PRIORITY</th><th>CREATED</th></tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan="6" className="empty-state">Loading tickets from Frappe...</td></tr>
                  ) : filteredTickets.map((ticket) => (
                    <tr key={ticket.id} className={selectedId === ticket.id ? 'selected-row' : ''} onClick={() => openTicket(ticket.id)}>
                      <td><div className="ticket-title"><strong>{ticket.subject}</strong><span>#{ticket.id}</span></div></td>
                      <td>
                        <div className="requester-cell">
                          <div className="mini-avatar">{ticket.requester.charAt(0).toUpperCase()}</div>
                          <span>{ticket.requester}</span>
                        </div>
                      </td>
                      <td><span className="category-tag">{ticket.category}</span></td>
                      <td><span className={`status-pill ${statusClass(ticket.status)}`}><i />{ticket.status}</span></td>
                      <td><span className={`priority ${ticket.priority.toLowerCase()}`}>{ticket.priority}</span></td>
                      <td className="date-cell">{ticket.created}</td>
                    </tr>
                  ))}
                  {!loading && filteredTickets.length === 0 && (
                    <tr><td colSpan="6" className="empty-state">No tickets match your filters.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="table-footer">
              Showing <strong>{loading ? '—' : filteredTickets.length}</strong> of <strong>{loading ? '—' : tickets.length}</strong> tickets
            </div>
          </section>

          {showDetails && selected && (
            <section className="detail-panel">
              <div className="detail-heading">
                <div><p className="eyebrow">TICKET DETAILS · #{selected.id}</p><h2>{selected.subject}</h2></div>
                <button className="icon-button" onClick={() => { setShowDetails(false); setActionError('') }} aria-label="Close details"><X size={18} /></button>
              </div>

               {detailsLoading ? (
                  <p className="muted">Loading ticket details and history...</p>
               ) : actionError ? (
                  <p className="error-message">{actionError}</p>
               ) : selectedTicket  && (
                <>
                  <div className="detail-grid">
                    <div>
                      <span className="detail-label">Requester</span>
                      <strong>{selectedTicket.requester}</strong>
                      <small>{selectedTicket.email || 'Email unavailable'}</small>
                    </div>
                    <div><span className="detail-label">Category</span><strong>{selectedTicket.category}</strong></div>
                    <div>
                      <span className="detail-label">Status</span>
                      <span className={`status-pill ${statusClass(selectedTicket.status)}`}><i />{selectedTicket.status}</span>
                    </div>
                  </div>

                  <div className="description-block">
                    <span className="detail-label">Description</span>
                    <p>{selectedTicket.description || 'No description provided.'}</p>
                  </div>

                  <div className="history-block">
                    <h3>Activity history</h3>
                    {selectedTicket.history?.length ? selectedTicket.history.map((item, index) => (
                      <p key={item.name ?? `${item.text}-${index}`} className="history-item">
                        <CheckCircle2 size={16} />
                        <span>{item.text}{item.date ? ` · ${item.date}` : ''}</span>
                      </p>
                    )) : <p className="muted">No status changes recorded yet.</p>}
                    {selectedTicket.notes && (
                      <p className="resolution-note"><strong>Resolution notes:</strong> {selectedTicket.notes}</p>
                    )}
                  </div>

                  {selectedTicket.status !== 'Resolved' && selectedTicket.status !== 'Closed' && (
                    <div className="update-block">
                      {selectedTicket.status === 'In Progress' && (
                        <textarea
                          value={resolutionNotes}
                          onChange={(event) => setResolutionNotes(event.target.value)}
                          placeholder="Enter resolution notes before resolving..."
                        />
                      )}
                      <button className="primary-button" onClick={updateStatus} disabled={actionLoading}>
                        {actionLoading ? 'Updating...' : selectedTicket.status === 'Open' ? 'Move to In Progress' : 'Resolve ticket'}
                        <ChevronDown size={16} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          )}
        </section>
      </main>

      {showCreate && (
        <div className="modal-backdrop" onClick={() => !actionLoading && setShowCreate(false)}>
          <form className="create-modal" onSubmit={createTicket} onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div><p className="eyebrow">NEW REQUEST</p><h2>Create a ticket</h2></div>
              <button type="button" className="icon-button" onClick={() => setShowCreate(false)} disabled={actionLoading}><X size={18} /></button>
            </div>
            {actionError && <p role="alert" style={{ color: '#b91c1c' }}>{actionError}</p>}
            <label>Subject
              <input required maxLength="140" value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} placeholder="Briefly describe the issue" />
            </label>
            <label>Requester email
              <input required type="email" value={form.requester_email} onChange={(event) => setForm({ ...form, requester_email: event.target.value })} placeholder="name@example.com" />
            </label>
            <label>Category
              <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                <option>Incident</option><option>Bug</option><option>Question</option>
              </select>
            </label>
            <label>Description
              <textarea required value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Provide details about the request..." />
            </label>
            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={() => setShowCreate(false)} disabled={actionLoading}>Cancel</button>
              <button type="submit" className="primary-button" disabled={actionLoading}>
                <Plus size={17} /> {actionLoading ? 'Creating...' : 'Create ticket'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, icon, tone, detail }) {
  return (
    <article className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<StudentPortal />} />
      <Route path="/admin" element={<AdminGate />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
