import { useEffect, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import {
  ArrowRight, Bell, Box, Check, Compass, FileText, Heart,
  Home as HomeIcon, Inbox, LogOut, MapPin, Menu, MessageCircle,
  PackageSearch, Search, ShieldCheck, Upload, User, Users, X,
} from 'lucide-react'
import './App.css'
import { AuthProvider, useAuth } from './AuthContext'
import { authClient } from './auth-client'
import { getApiBaseURL } from './api'

const categories = ['Electronics', 'Keys', 'Documents', 'Bags', 'Clothing', 'Books', 'Other']

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="logo" aria-label="Seekly home">
      <span className="logo-mark"><PackageSearch size={22} strokeWidth={2.4} /></span>
      {!compact && <span>SEEKLY</span>}
    </Link>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const { user, loading, logout } = useAuth()
  async function handleLogout() {
    await logout()
  }
  return (
    <header className="header">
      <div className="nav-shell">
        <Logo />
        <nav className={open ? 'nav open' : 'nav'} aria-label="Main navigation">
          <Link to="/" onClick={() => setOpen(false)}>Home</Link>
          <a href="/#how-it-works" onClick={() => setOpen(false)}>How it works</a>
          <Link to="/browse" onClick={() => setOpen(false)}>Browse items</Link>
          <a href="/#about" onClick={() => setOpen(false)}>About</a>
        </nav>
        <div className="nav-actions">
          {loading ? null : user ? (
            <>
              <Link className="text-link" to="/dashboard">Dashboard</Link>
              <button className="button button-dark" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link className="text-link" to="/login">Login</Link>
              <Link className="button button-dark" to="/register">Register</Link>
            </>
          )}
        </div>
        <button className="menu-button" onClick={() => setOpen(!open)} aria-label="Toggle navigation">
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  )
}

function SetupNotice() {
  return (
    <div className="setup-notice">
      <ShieldCheck size={16} />
      <span><strong>Preview mode:</strong> Database and authentication are ready to configure. No live records are shown.</span>
    </div>
  )
}

function Landing() {
  return (
    <>
      <Header />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <span className="eyebrow"><span /> Lost. Found. Connected.</span>
            <h1>Lost something?<br /><em>Let’s bring it home.</em></h1>
            <p>A smarter way to reconnect lost belongings with the people who are looking for them.</p>
            <div className="hero-actions">
              <Link className="button button-primary" to="/login?type=lost"><Box size={18} /> Report Lost Item</Link>
              <Link className="button button-outline" to="/login?type=found"><Heart size={18} /> Report Found Item</Link>
            </div>
            <Link className="explore-link" to="/browse">Explore items <ArrowRight size={16} /></Link>
          </div>
          <div className="hero-visual" aria-label="Seekly item recovery illustration">
            <div className="search-orbit orbit-one" />
            <div className="search-orbit orbit-two" />
            <div className="hero-card">
              <div className="item-illustration">
                <PackageSearch size={82} strokeWidth={1.25} />
              </div>
              <div className="match-pill"><span><Check size={13} /></span> Possible match found</div>
            </div>
            <div className="floating-card location-card"><MapPin size={18} /><div><small>Last seen near</small><strong>College Campus</strong></div></div>
            <div className="floating-card safe-card"><ShieldCheck size={18} /><div><small>Protected by</small><strong>Safe handover</strong></div></div>
          </div>
        </section>

        <section className="category-strip" aria-label="Popular categories">
          {categories.map((category) => (
            <Link key={category} to={`/browse?category=${encodeURIComponent(category)}`}>
              <span className="category-icon">
                {category === 'Electronics' ? '⌘' : category === 'Keys' ? '◆' : category === 'Documents' ? '▤' : category === 'Bags' ? '◒' : category === 'Clothing' ? '♙' : category === 'Books' ? '▥' : '•••'}
              </span>
              {category}
            </Link>
          ))}
        </section>

        <section id="how-it-works" className="how-section">
          <div className="section-heading">
            <span className="eyebrow"><span /> Simple by design</span>
            <h2>How Seekly works</h2>
            <p>One clear process to help belongings find their way back.</p>
          </div>
          <div className="steps">
            <article><div className="step-number">01</div><div className="step-icon"><FileText /></div><h3>Report it</h3><p>Submit a lost or found application with useful details and a reference image.</p></article>
            <article><div className="step-number">02</div><div className="step-icon"><Compass /></div><h3>Find a match</h3><p>Review transparent matches based on item details, category and location.</p></article>
            <article><div className="step-number">03</div><div className="step-icon"><Users /></div><h3>Reconnect safely</h3><p>Confirm the match and coordinate privately through protected messaging.</p></article>
          </div>
        </section>

        <section id="about" className="trust-section">
          <div className="trust-copy">
            <span className="eyebrow light"><span /> Built for trust</span>
            <h2>Every connection is handled with care.</h2>
            <p>Seekly is designed around consent, privacy and safe verification.</p>
            <ul>
              <li><Check size={16} /> Applications are reviewed before public browsing</li>
              <li><Check size={16} /> Private information stays private</li>
              <li><Check size={16} /> Match confirmation requires both people</li>
            </ul>
          </div>
          <div className="trust-card">
            <ShieldCheck size={44} />
            <strong>Privacy-first</strong>
            <p>No public contact details. No unsolicited messages.</p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}

function Footer() {
  return (
    <footer>
      <div className="footer-main">
        <div><Logo /><p>Every lost item deserves to be found.</p></div>
        <div><strong>Platform</strong><Link to="/browse">Browse items</Link><Link to="/login">Report an item</Link></div>
        <div><strong>Support</strong><a href="mailto:support@seekly.app">Contact support</a><a href="#trust">Trust & safety</a></div>
      </div>
      <div className="footer-bottom"><span>© 2026 Seekly</span><span>Privacy · Terms</span></div>
    </footer>
  )
}

function Browse() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('')
  const [type, setType] = useState('')
  const [items, setItems] = useState<Array<{ id: string; public_id: string; type: string; item_name: string; description: string; category: string | null; location_name: string; created_at: string }>>([])
  const [loading, setLoading] = useState(true)
  const apiBaseURL = getApiBaseURL()

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    const params = new URLSearchParams()
    if (query.trim()) params.set('q', query.trim())
    if (category) params.set('category', category)
    if (type) params.set('type', type.toLowerCase())

    fetch(`${apiBaseURL}/api/applications/public?${params.toString()}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async response => {
        if (!response.ok) return { items: [] }
        return await response.json() as { items: typeof items }
      })
      .then(data => setItems(data.items))
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setItems([])
      })
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [query, category, type, apiBaseURL])
  return (
    <>
      <Header />
      <main className="inner-page">
        <SetupNotice />
        <div className="page-title"><span className="eyebrow"><span /> Community listings</span><h1>Explore items</h1></div>
        <div className="filters">
          <label className="search-field"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by item name" /></label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select>
          <select value={type} onChange={(e) => setType(e.target.value)}><option value="">Lost & found</option><option>Lost</option><option>Found</option></select>
          <button className="button button-primary" onClick={() => setQuery(query.trim())}>Search</button>
        </div>
        {loading ? (
          <div className="empty-state"><div className="empty-icon"><Search size={28} /></div><h2>Loading approved listings</h2></div>
        ) : items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Inbox size={34} /></div>
            <h2>No approved listings found</h2>
            <p>Approved lost and found applications will appear here when available.</p>
            <Link className="button button-dark" to="/login">Sign in to submit an item</Link>
          </div>
        ) : (
          <div className="public-item-grid">
            {items.map(item => (
              <article className="public-item-card" key={item.id}>
                <span className="public-item-type">{item.type === 'lost' ? 'Lost' : 'Found'}</span>
                <h2>{item.item_name}</h2>
                <p>{item.description}</p>
                <div><MapPin size={15} /> {item.location_name}</div>
                {item.category && <small>{item.category}</small>}
              </article>
            ))}
          </div>
        )}
      </main>
    </>
  )
}

function AuthPage({ register = false }: { register?: boolean }) {
  const navigate = useNavigate()
  const { refreshSession } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!email || !password || (register && !name)) {
      setError('Please complete all required fields.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      if (register) {
        const result = await authClient.signUp.email({ name, email, password })
        if (result.error) {
          setError(result.error.message || 'Registration failed.')
          return
        }
      } else {
        const result = await authClient.signIn.email({ email, password })
        if (result.error) {
          setError(result.error.message || 'Login failed.')
          return
        }
      }
      await refreshSession()
      navigate('/dashboard')
    } catch {
      setError(register ? 'Unable to create account.' : 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-brand"><Logo /><p>Every lost item deserves to be found.</p></div>
      <div className="auth-card">
        <Link className="back-link" to="/">← Back to Seekly</Link>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p>{register ? 'Start reporting and reconnecting belongings.' : 'Sign in to manage your applications.'}</p>
        <form onSubmit={handleSubmit}>
          {register && <label>Full name<input value={name} onChange={e => setName(e.target.value)} placeholder="Your name" /></label>}
          <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" /></label>
          <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={loading}>{loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
        </form>
        <div className="auth-alt">{register ? 'Already have an account?' : 'New to Seekly?'} <Link to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></div>
      </div>
    </div>
  )
}

function Dashboard() {
  const [active, setActive] = useState('Overview')
  const [refreshKey, setRefreshKey] = useState(0)
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [adminVerified, setAdminVerified] = useState(false)
  const [adminChecking, setAdminChecking] = useState(true)
  useEffect(() => {
    let cancelled = false
    if (!user) {
      setAdminChecking(false)
      setAdminVerified(false)
      return
    }
    if (user.role !== 'admin') {
      setAdminChecking(false)
      setAdminVerified(false)
      return
    }
    const apiBaseURL = getApiBaseURL()
    void fetch(`${apiBaseURL}/api/admin/session-check`, {
      credentials: 'include',
    }).then(response => {
      if (!cancelled) {
        setAdminVerified(response.ok)
        setAdminChecking(false)
      }
    }).catch(() => {
      if (!cancelled) {
        setAdminVerified(false)
        setAdminChecking(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [user])
  if (loading) {
    return <div className="dashboard-loading">Checking your session…</div>
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  const items = [
    ['Overview', <HomeIcon key="overview" />], ['Lost Items', <PackageSearch key="lost" />], ['Found Items', <Box key="found" />],
    ['New Application', <FileText key="new" />], ['Matches', <Compass key="matches" />], ['Messages', <MessageCircle key="messages" />],
    ['Notifications', <Bell key="notifications" />], ['Profile', <User key="profile" />], ['Settings', <ShieldCheck key="settings" />],
  ] as const
  const visibleItems = adminVerified
    ? [...items, ['Admin', <ShieldCheck key="admin" />] as const]
    : items
  if (adminChecking && user.role === 'admin') {
    return <div className="dashboard-loading">Verifying administrator access…</div>
  }
  return (
    <div className="dashboard">
      <aside>
        <Logo />
        <nav>{visibleItems.map(([label, icon]) => <button key={label} className={active === label ? 'active' : ''} onClick={() => setActive(label)}>{icon}<span>{label}</span></button>)}</nav>
        <button className="logout" onClick={async () => { await logout(); navigate('/') }}><LogOut size={18} /> Sign out</button>
      </aside>
      <main className="dashboard-main">
        <header><div><small>Dashboard</small><h1>{active}</h1></div><div className="avatar">{user.name?.slice(0, 2).toUpperCase() || 'SE'}</div></header>
        {active === 'New Application' ? <ApplicationForm onSubmitted={() => setRefreshKey(value => value + 1)} /> : <DashboardPanel active={active} refreshKey={refreshKey} setRefreshKey={setRefreshKey} />}
      </main>
    </div>
  )
}

function DashboardPanel({ active, refreshKey, setRefreshKey }: { active: string; refreshKey: number; setRefreshKey: (value: (current: number) => number) => void }) {
  const { configStatus, configLoading } = useAuth()
  const [ownerApplications, setOwnerApplications] = useState<Array<{ id: string; publicId: string; type: 'lost' | 'found'; itemName: string; description: string; status: string; publicLocationName: string; eventDate: string; createdAt: string }>>([])
  const [ownerLoading, setOwnerLoading] = useState(false)
  const [matches, setMatches] = useState<Array<{ id: string; score_percent: number; status: string; lost_confirmed: boolean; found_confirmed: boolean; lost_item_name: string; found_item_name: string }>>([])
  const [conversations, setConversations] = useState<Array<{ id: string; match_id: string }>>([])
  const [messageText, setMessageText] = useState('')
  const [messages, setMessages] = useState<Array<{ id: string; sender_id: string; body: string; created_at: string }>>([])
  const [selectedMatchId, setSelectedMatchId] = useState('')
  const apiBaseURL = getApiBaseURL()

  useEffect(() => {
    if (active !== 'Lost Items' && active !== 'Found Items') return
    const controller = new AbortController()
    const type = active === 'Lost Items' ? 'lost' : 'found'
    setOwnerLoading(true)
    fetch(`${apiBaseURL}/api/applications/mine?type=${type}`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then(async response => {
        if (!response.ok) return { applications: [] }
        return await response.json() as { applications: typeof ownerApplications }
      })
      .then(data => setOwnerApplications(data.applications))
      .catch(error => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setOwnerApplications([])
      })
      .finally(() => setOwnerLoading(false))
    return () => controller.abort()
  }, [active, refreshKey, apiBaseURL])

  useEffect(() => {
    if (active !== 'Matches') return
    void fetch(`${apiBaseURL}/api/matches/mine`, { credentials: 'include' })
      .then(async response => response.ok ? await response.json() : { matches: [] })
      .then((data: { matches: typeof matches }) => setMatches(data.matches))
      .catch(() => setMatches([]))
  }, [active, refreshKey, apiBaseURL])

  useEffect(() => {
    if (active !== 'Messages') return
    void fetch(`${apiBaseURL}/api/conversations`, { credentials: 'include' })
      .then(async response => response.ok ? await response.json() : { conversations: [] })
      .then((data: { conversations: typeof conversations }) => {
        setConversations(data.conversations)
        if (!selectedMatchId && data.conversations[0]) setSelectedMatchId(data.conversations[0].match_id)
      })
      .catch(() => setConversations([]))
  }, [active, refreshKey, apiBaseURL, selectedMatchId])

  useEffect(() => {
    if (active !== 'Messages' || !selectedMatchId) return
    void fetch(`${apiBaseURL}/api/conversations/${selectedMatchId}/messages`, { credentials: 'include' })
      .then(async response => response.ok ? await response.json() : { messages: [] })
      .then((data: { messages: typeof messages }) => setMessages(data.messages))
      .catch(() => setMessages([]))
  }, [active, apiBaseURL, selectedMatchId])
  if (active === 'Admin') return (
    <div className="dashboard-empty"><ShieldCheck size={34} /><h2>Administrator review</h2><p>Access to applications, fraud reports and audit history is restricted to verified administrators.</p></div>
  )
  if (active === 'Overview') return (
    <>
      {!configLoading && configStatus && (!configStatus.databaseConfigured || !configStatus.drizzleConfigured || !configStatus.authConfigured) ? (
        <div className="setup-banner"><ShieldCheck size={20} /><div><strong>Database setup required</strong><p>Database or authentication configuration is incomplete. Live application data is unavailable until the server is configured.</p></div></div>
      ) : null}
      <div className="stat-grid"><article><span>Lost applications</span><strong>—</strong></article><article><span>Found applications</span><strong>—</strong></article><article><span>Potential matches</span><strong>—</strong></article></div>
      <div className="dashboard-empty"><Inbox size={34} /><h2>No applications yet</h2><p>Submit a lost or found item to start your first application.</p></div></>
  )
  if (active === 'Matches') {
    if (matches.length === 0) return <div className="dashboard-empty"><Compass size={34} /><h2>No matches to review</h2><p>Matches will appear after your application is approved and another application qualifies.</p></div>
    return <div className="owner-application-grid">{matches.map(match => (
      <article className="owner-application-card" key={match.id}>
        <div><span>{match.status}</span><strong>{match.score_percent}%</strong></div>
        <h2>{match.lost_item_name} ↔ {match.found_item_name}</h2>
        <p>Lost confirmed: {match.lost_confirmed ? 'Yes' : 'No'} · Found confirmed: {match.found_confirmed ? 'Yes' : 'No'}</p>
        {match.status !== 'confirmed' && <button className="button button-dark" onClick={async () => {
          await fetch(`${apiBaseURL}/api/matches/${match.id}/confirm`, { method: 'POST', credentials: 'include' })
          setRefreshKey(value => value + 1)
        }}>Confirm match</button>}
      </article>
    ))}</div>
  }
  if (active === 'Messages') {
    if (conversations.length === 0) return <div className="dashboard-empty"><MessageCircle size={34} /><h2>No conversations</h2><p>Private conversations become available after both users confirm a match.</p></div>
    async function sendMessage(e: React.FormEvent) {
      e.preventDefault()
      if (!messageText.trim() || !selectedMatchId) return
      const response = await fetch(`${apiBaseURL}/api/conversations/${selectedMatchId}/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: messageText }),
      })
      if (response.ok) {
        setMessageText('')
        setRefreshKey(value => value + 1)
      }
    }
    return (
      <div className="dashboard-empty">
        <div className="file-list">{conversations.map(conversation => <button key={conversation.id} type="button" className={selectedMatchId === conversation.match_id ? 'active' : ''} onClick={() => setSelectedMatchId(conversation.match_id)}>Conversation</button>)}</div>
        <div className="owner-application-grid">{messages.map(message => <article className="owner-application-card" key={message.id}><p>{message.body}</p><small>{new Date(message.created_at).toLocaleString()}</small></article>)}</div>
        <form onSubmit={sendMessage} className="application-form"><label>Message<textarea value={messageText} onChange={e => setMessageText(e.target.value)} rows={3} /></label><button className="button button-primary" type="submit">Send</button></form>
      </div>
    )
  }
  if (active === 'Notifications') return <div className="dashboard-empty"><Bell size={34} /><h2>You’re all caught up</h2><p>Email notifications will be configured through the notification provider.</p></div>
  if (active === 'Lost Items' || active === 'Found Items') {
    if (ownerLoading) return <div className="dashboard-empty"><Inbox size={34} /><h2>Loading applications</h2></div>
    if (ownerApplications.length === 0) return <div className="dashboard-empty"><Inbox size={34} /><h2>No {active.toLowerCase()} yet</h2><p>Submit a new application to get started.</p></div>
    return (
      <div className="owner-application-grid">
        {ownerApplications.map(application => (
          <article className="owner-application-card" key={application.id}>
            <div><span>{application.type === 'lost' ? 'Lost' : 'Found'}</span><strong>{application.status.replace(/_/g, ' ')}</strong></div>
            <h2>{application.itemName}</h2>
            <p>{application.description}</p>
            <small>{application.publicLocationName}</small>
          </article>
        ))}
      </div>
    )
  }
  return <div className="dashboard-empty"><FileText size={34} /><h2>No {active.toLowerCase()} yet</h2><p>This section is ready and will populate once the database is connected.</p></div>
}

function ApplicationForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [type, setType] = useState('Lost')
  const [files, setFiles] = useState<File[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting) return
    const data = new FormData(e.currentTarget)
    const name = String(data.get('name') ?? '').trim()
    const description = String(data.get('description') ?? '').trim()
    const category = String(data.get('category') ?? '').trim()
    const publicLocation = String(data.get('publicLocation') ?? '').trim()
    const location = String(data.get('location') ?? '').trim()
    const date = String(data.get('date') ?? '').trim()
    const details = String(data.get('details') ?? '').trim()

    if (!name || !description || !category || !publicLocation || !location || !date) {
      setError('Please complete all required fields.')
      return
    }
    if (name.length < 2 || description.length < 10) {
      setError('Item name and description are too short.')
      return
    }

    setError('')
    setSubmitting(true)
    try {
      const apiBaseURL = getApiBaseURL()
      const response = await fetch(`${apiBaseURL}/api/applications`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: type.toLowerCase(),
          name,
          description,
          category,
          publicLocation,
          location,
          date,
          details,
        }),
      })
      const body = await response.json().catch(() => ({ error: 'Unable to process the server response.' })) as { application?: { id: string }; error?: string }
      if (!response.ok) {
        setError(body.error || 'Application submission failed.')
        return
      }
      if (body.application?.id && files.length > 0) {
        for (const file of files) {
          const form = new FormData()
          form.set('file', file)
          const upload = await fetch(`${apiBaseURL}/api/applications/${body.application.id}/images`, {
            method: 'POST',
            credentials: 'include',
            body: form,
          })
          if (!upload.ok) {
            const uploadBody = await upload.json().catch(() => ({ error: 'Image upload failed.' })) as { error?: string }
            setError(uploadBody.error || 'Image upload failed.')
            return
          }
        }
      }
      setSubmitted(true)
      onSubmitted()
    } catch {
      setError('Unable to submit the application. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }
  if (submitted) return <div className="submission-success"><div><Check size={30} /></div><h2>Application submitted</h2><p>Your application has been saved and is queued for review.</p><button className="button button-dark" onClick={() => setSubmitted(false)}>Create another application</button></div>
  return (
    <form className="application-form" onSubmit={submit}>
      <div className="form-section">
        <h2>Application details</h2>
        <label>Application type<div className="type-toggle"><button type="button" className={type === 'Lost' ? 'active' : ''} onClick={() => setType('Lost')}>Lost item</button><button type="button" className={type === 'Found' ? 'active' : ''} onClick={() => setType('Found')}>Found item</button></div></label>
        <div className="form-grid"><label>Item name *<input name="name" placeholder="e.g. Black laptop bag" /></label><label>Category *<select name="category"><option value="">Select a category</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label></div>
        <label>Description *<textarea name="description" rows={4} placeholder="Describe the item, visible markings and distinguishing features" /></label>
        <div className="form-grid">
          <label>Public location *<input name="publicLocation" placeholder="Campus or neighbourhood" /></label>
          <label>Exact location (private) *<input name="location" placeholder="Building, room or handoff point" /></label>
        </div>
        <div className="form-grid"><label>Date *<input name="date" type="date" /></label></div>
        <label>Additional identifying information<textarea name="details" rows={3} placeholder="Optional details that would help verify ownership" /></label>
      </div>
      <div className="form-section">
        <h2>Reference images</h2>
        <label className="upload-box"><Upload size={24} /><strong>Choose images</strong><span>PNG or JPG, up to 5 MB each</span><input type="file" accept="image/png,image/jpeg" multiple onChange={e => setFiles(Array.from(e.target.files ?? []).slice(0, 5))} /></label>
        {files.length > 0 && <div className="file-list">{files.map(file => <div key={file.name}><span>{file.name}</span><button type="button" onClick={() => setFiles(files.filter(f => f !== file))}><X size={14} /></button></div>)}</div>}
      </div>
      {error && <div className="form-error">{error}</div>}
      <button className="button button-primary" type="submit" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit application'} <ArrowRight size={17} /></button>
    </form>
  )
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/browse" element={<Browse />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
