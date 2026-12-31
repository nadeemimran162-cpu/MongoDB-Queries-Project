import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// =========================
// ANIMATED COUNTER COMPONENT
// =========================
const AnimatedCounter = ({ target }) => {
  const [count, setCount] = useState(0)

  useEffect(() => {
    let start = 0
    if (target === 0) {
      setCount(0)
      return
    }

    const duration = 600
    const stepTime = Math.abs(Math.floor(duration / target))

    const timer = setInterval(() => {
      start += 1
      setCount(start)
      if (start >= target) {
        clearInterval(timer)
      }
    }, stepTime > 0 ? stepTime : 10)

    return () => clearInterval(timer)
  }, [target])

  return <span>{count}</span>
}

const App = () => {
  const [users, setUsers] = useState([])
  const [selectedQuery, setSelectedQuery] = useState('all')
  const [search, setSearch] = useState('')
  const [sortOption, setSortOption] = useState('default')
  const [darkMode, setDarkMode] = useState(false)
  const [loading, setLoading] = useState(false)

  // Bulk Selection State
  const [selectedUserIds, setSelectedUserIds] = useState([])

  // Modal State for Detailed View
  const [activeModalUser, setActiveModalUser] = useState(null)

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1)
  const usersPerPage = 6

  // Form States
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [age, setAge] = useState('')
  const [editingId, setEditingId] = useState(null)

  // Validation Error States
  const [errors, setErrors] = useState({})

  // Sync theme state with <html> for browser color-scheme hints
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = darkMode ? 'dark' : 'light'
    root.style.colorScheme = darkMode ? 'dark' : 'light'
  }, [darkMode])

  // =========================
  // FORM VALIDATION LOGIC
  // =========================
  const validateForm = () => {
    let newErrors = {}

    if (!name.trim()) {
      newErrors.name = 'Full Name is required'
    } else if (name.trim().length < 3) {
      newErrors.name = 'Name must be at least 3 characters'
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email.trim()) {
      newErrors.email = 'Email address is required'
    } else if (!emailRegex.test(email.trim())) {
      newErrors.email = 'Please enter a valid email (e.g. user@gmail.com)'
    }

    if (!age) {
      newErrors.age = 'Age is required'
    } else if (Number(age) <= 0 || Number(age) > 120) {
      newErrors.age = 'Age must be between 1 and 120'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // =========================
  // GET USERS
  // =========================
  const getUsers = async (query = 'all') => {
    try {
      setLoading(true)
      const res = await axios.get(`${API_URL}/users?query=${query}`)
      setUsers(res.data)
      setSelectedUserIds([])
      setCurrentPage(1)
    } catch (error) {
      console.log(error)
      toast.error('Failed to fetch users')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    getUsers()
  }, [])

  // =========================
  // SYSTEM HEALTH CHECK
  // =========================
  const checkSystemHealth = async () => {
    try {
      await axios.get(`${API_URL}/users?query=all`)
      toast.success('⚡ System Health Check: Server & Database Connected!')
    } catch (error) {
      console.log(error)
      toast.error('⚠️ System Health Check: Connection Failed!')
    }
  }

  // =========================
  // ADD / UPDATE USER
  // =========================
  const saveUser = async (e) => {
    e.preventDefault()

    if (!validateForm()) {
      toast.error('Please fix the form errors before submitting!')
      return
    }

    try {
      if (editingId) {
        await axios.put(`${API_URL}/users/${editingId}`, {
          name: name.trim(),
          email: email.trim(),
          age: Number(age)
        })
        toast.success('User updated successfully!')
      } else {
        await axios.post(`${API_URL}/users`, {
          name: name.trim(),
          email: email.trim(),
          age: Number(age)
        })
        toast.success('User added successfully!')
      }

      clearForm()
      getUsers(selectedQuery)
    } catch (error) {
      console.log(error)
      toast.error('Something went wrong')
    }
  }

  // =========================
  // DELETE SINGLE USER
  // =========================
  const deleteUser = async (id) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this user?')
    if (!confirmDelete) return

    try {
      await axios.delete(`${API_URL}/users/${id}`)
      toast.info('User deleted successfully')
      getUsers(selectedQuery)
    } catch (error) {
      console.log(error)
      toast.error('Deletion failed')
    }
  }

  // =========================
  // BULK DELETE USERS
  // =========================
  const handleBulkDelete = async () => {
    if (selectedUserIds.length === 0) return

    const confirmDelete = window.confirm(
      `Are you sure you want to delete ${selectedUserIds.length} selected user(s)?`
    )
    if (!confirmDelete) return

    try {
      setLoading(true)
      await Promise.all(selectedUserIds.map((id) => axios.delete(`${API_URL}/users/${id}`)))
      toast.success(`${selectedUserIds.length} users deleted successfully!`)
      setSelectedUserIds([])
      getUsers(selectedQuery)
    } catch (error) {
      console.log(error)
      toast.error('Bulk deletion failed')
    } finally {
      setLoading(false)
    }
  }

  // =========================
  // CHECKBOX SELECTION LOGIC
  // =========================
  const handleSelectUser = (id) => {
    if (selectedUserIds.includes(id)) {
      setSelectedUserIds(selectedUserIds.filter((itemId) => itemId !== id))
    } else {
      setSelectedUserIds([...selectedUserIds, id])
    }
  }

  const handleSelectAll = () => {
    const validUsers = currentUsers.filter((u) => u._id)
    if (selectedUserIds.length === validUsers.length) {
      setSelectedUserIds([])
    } else {
      setSelectedUserIds(validUsers.map((u) => u._id))
    }
  }

  // =========================
  // EDIT USER
  // =========================
  const editUser = (user) => {
    setEditingId(user._id)
    setName(user.name)
    setEmail(user.email)
    setAge(user.age)
    setErrors({})
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // =========================
  // CLEAR FORM
  // =========================
  const clearForm = () => {
    setEditingId(null)
    setName('')
    setEmail('')
    setAge('')
    setErrors({})
  }

  // =========================
  // QUERY & SEARCH
  // =========================
  const handleQuery = () => {
    getUsers(selectedQuery)
    setCurrentPage(1)
  }

  const handleSearch = async () => {
    if (!search.trim()) {
      getUsers()
      return
    }

    try {
      setLoading(true)
      const res = await axios.get(
        `${API_URL}/users?query=search&search=${encodeURIComponent(search.trim())}`
      )
      setUsers(res.data)
      setCurrentPage(1)
    } catch (error) {
      console.log(error)
      toast.error('Search failed')
    } finally {
      setLoading(false)
    }
  }

  // =========================
  // SORTING LOGIC
  // =========================
  const sortedUsers = [...users].sort((a, b) => {
    if (sortOption === 'name-asc') {
      return (a.name || '').localeCompare(b.name || '')
    } else if (sortOption === 'name-desc') {
      return (b.name || '').localeCompare(a.name || '')
    } else if (sortOption === 'age-asc') {
      return (a.age || 0) - (b.age || 0)
    } else if (sortOption === 'age-desc') {
      return (b.age || 0) - (a.age || 0)
    }
    return 0
  })

  // =========================
  // PAGINATION LOGIC
  // =========================
  const indexOfLastUser = currentPage * usersPerPage
  const indexOfFirstUser = indexOfLastUser - usersPerPage
  const currentUsers = sortedUsers.slice(indexOfFirstUser, indexOfLastUser)
  const totalPages = Math.ceil(sortedUsers.length / usersPerPage)

  const paginate = (pageNumber) => {
    setCurrentPage(pageNumber)
    setSelectedUserIds([])
    window.scrollTo({ top: 600, behavior: 'smooth' })
  }

  // =========================
  // EXPORT FUNCTIONS
  // =========================
  const exportToJSON = () => {
    if (sortedUsers.length === 0) {
      toast.warning('No users available to export!')
      return
    }

    const jsonContent = JSON.stringify(sortedUsers, null, 2)
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', 'users_export.json')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success('Users exported to JSON successfully!')
  }

  const exportToCSV = () => {
    if (sortedUsers.length === 0) {
      toast.warning('No users available to export!')
      return
    }

    const headers = ['ID', 'Full Name', 'Email Address', 'Age']
    const rows = sortedUsers.map((u) => [
      `"${u._id || ''}"`,
      `"${u.name || ''}"`,
      `"${u.email || ''}"`,
      u.age || ''
    ])

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', 'users_export.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success('Users exported to CSV successfully!')
  }

  // =========================
  // STATISTICS & CHART DATA
  // =========================
  const totalUsers = users.length
  const adults = users.filter((user) => user.age >= 18).length
  const minors = users.filter((user) => user.age < 18).length

  const pieData = [
    { name: 'Adults (18+)', value: adults, color: '#0d9488' },
    { name: 'Minors (<18)', value: minors, color: '#f59e0b' }
  ]

  const barData = sortedUsers.map((u) => ({
    name: u.name || 'User',
    age: u.age || 0
  }))

  return (
    <div className={`dashboard ${darkMode ? 'dark' : ''}`}>
      <ToastContainer position="top-right" autoClose={3000} />

      {/* USER DETAILS POPUP MODAL (FIXED POSITION BELOW NAVBAR & PROPER Z-INDEX) */}
      {activeModalUser && (
        <div
          style={{
            position: 'fixed',
            top: '80px',
            left: 0,
            width: '100vw',
            height: 'calc(100vh - 80px)',
            background: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
          onClick={() => setActiveModalUser(null)}
        >
          <div
            style={{
              background: darkMode ? '#1e293b' : '#ffffff',
              color: darkMode ? '#f8fafc' : '#0f172a',
              width: '100%',
              maxWidth: '480px',
              borderRadius: '20px',
              padding: '30px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
              position: 'relative',
              border: darkMode ? '1px solid #334155' : '1px solid #e2e8f0',
              animation: 'modalSlideIn 0.3s ease-out'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* CLOSE BUTTON */}
            <button
              onClick={() => setActiveModalUser(null)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: darkMode ? '#334155' : '#f1f5f9',
                border: 'none',
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                fontSize: '18px',
                cursor: 'pointer',
                color: darkMode ? '#f8fafc' : '#334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.2s'
              }}
            >
              ✕
            </button>

            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div
                style={{
                  width: '70px',
                  height: '70px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #0d9488, #14b8a6)',
                  color: '#fff',
                  fontSize: '30px',
                  fontWeight: 'bold',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 14px',
                  boxShadow: '0 10px 15px -3px rgba(13, 148, 136, 0.3)'
                }}
              >
                {activeModalUser.name ? activeModalUser.name.charAt(0).toUpperCase() : '?'}
              </div>
              <h2 style={{ fontSize: '22px', fontWeight: '700', letterSpacing: '-0.5px' }}>
                {activeModalUser.name || 'N/A'}
              </h2>
              <span
                style={{
                  display: 'inline-block',
                  marginTop: '8px',
                  padding: '6px 14px',
                  borderRadius: '30px',
                  fontSize: '12px',
                  fontWeight: '700',
                  letterSpacing: '0.5px',
                  background: activeModalUser.age >= 18 ? '#ccfbf1' : '#fef3c7',
                  color: activeModalUser.age >= 18 ? '#0f766e' : '#b45309'
                }}
              >
                {activeModalUser.age >= 18 ? '✦ ADULT (18+)' : '✦ MINOR (<18)'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '14px' }}>
              <div style={{ background: darkMode ? '#0f172a' : '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: darkMode ? '1px solid #334155' : '1px solid #e2e8f0' }}>
                <span style={{ color: '#94a3b8', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px', display: 'block', marginBottom: '2px' }}>Email Address</span>
                <strong style={{ fontSize: '15px' }}>📧 {activeModalUser.email || 'N/A'}</strong>
              </div>

              <div style={{ background: darkMode ? '#0f172a' : '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: darkMode ? '1px solid #334155' : '1px solid #e2e8f0' }}>
                <span style={{ color: '#94a3b8', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px', display: 'block', marginBottom: '2px' }}>User Age</span>
                <strong style={{ fontSize: '15px' }}>🎂 {activeModalUser.age ?? 'N/A'} Years Old</strong>
              </div>

              <div style={{ background: darkMode ? '#0f172a' : '#f8fafc', padding: '12px 16px', borderRadius: '12px', border: darkMode ? '1px solid #334155' : '1px solid #e2e8f0' }}>
                <span style={{ color: '#94a3b8', fontSize: '11px', textTransform: 'uppercase', fontWeight: '600', letterSpacing: '0.5px', display: 'block', marginBottom: '2px' }}>MongoDB Document ID</span>
                <code style={{ fontSize: '12px', color: '#14b8a6', wordBreak: 'break-all', fontWeight: '600' }}>
                  {activeModalUser._id || 'N/A'}
                </code>
              </div>
            </div>

            <button
              onClick={() => setActiveModalUser(null)}
              style={{
                width: '100%',
                marginTop: '24px',
                padding: '12px',
                background: 'linear-gradient(135deg, #0d9488, #0f766e)',
                color: '#fff',
                border: 'none',
                borderRadius: '12px',
                fontWeight: '600',
                fontSize: '15px',
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(13, 148, 136, 0.3)',
                transition: 'all 0.2s'
              }}
            >
              Close Details
            </button>
          </div>
        </div>
      )}

      {/* PROFESSIONAL HEADER */}
      <header className="header">
        <div className="brand-logo">
          <div className="brand-icon-wrapper">
            <div className="curd-ring">
              <span style={{ transform: 'rotate(0deg) translate(0, -22px)' }}>C</span>
              <span style={{ transform: 'rotate(90deg) translate(0, -22px)' }}>R</span>
              <span style={{ transform: 'rotate(180deg) translate(0, -22px)' }}>U</span>
              <span style={{ transform: 'rotate(270deg) translate(0, -22px)' }}>D</span>
            </div>
            <div className="brand-icon-center">✦</div>
          </div>
          <div className="brand-text">
            <h1>MongoPulse Pro</h1>
            <p>Enterprise CRUD & Query Dashboard</p>
          </div>
        </div>

        <div className="header-right">
          <div
            className="status-indicator"
            onClick={checkSystemHealth}
            title="Click to run system health check"
            style={{ cursor: 'pointer', userSelect: 'none' }}
          >
            <span className="status-dot"></span>
            <span>System Active</span>
          </div>
          <button className="theme-toggle-btn" onClick={() => setDarkMode(!darkMode)}>
            {darkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
          </button>
        </div>
      </header>

      <main className="container">
        {/* STATISTICS CARDS */}
        <section className="stats">
          <div className="stat-card">
            <div className="stat-icon">👥</div>
            <div>
              <p>Total Users</p>
              <h2><AnimatedCounter target={totalUsers} /></h2>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🔞</div>
            <div>
              <p>Adults (18+)</p>
              <h2><AnimatedCounter target={adults} /></h2>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🧒</div>
            <div>
              <p>Minors (&lt;18)</p>
              <h2><AnimatedCounter target={minors} /></h2>
            </div>
          </div>
        </section>

        {/* ANALYTICS & CHARTS SECTION */}
        <section className="panel" style={{ marginBottom: '24px' }}>
          <div className="panel-title" style={{ marginBottom: '20px' }}>
            <h2>📊 Analytics & Visualizations</h2>
            <p>Real-time visual breakdown of user demographics and age distribution</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '24px' }}>
            {/* PIE CHART */}
            <div style={{ background: darkMode ? '#1e293b' : '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '16px', marginBottom: '15px', color: darkMode ? '#f1f5f9' : '#334155', textAlign: 'center' }}>
                Adults vs Minors Ratio
              </h3>
              {totalUsers === 0 ? (
                <p style={{ textAlign: 'center', color: '#94a3b8', padding: '50px 0' }}>No data available for chart</p>
              ) : (
                <div style={{ width: '100%', height: '220px' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                        label
                      >
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* BAR CHART */}
            <div style={{ background: darkMode ? '#1e293b' : '#f8fafc', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
              <h3 style={{ fontSize: '16px', marginBottom: '15px', color: darkMode ? '#f1f5f9' : '#334155', textAlign: 'center' }}>
                User Age Distribution Bar Graph
              </h3>
              {totalUsers === 0 ? (
                <p style={{ textAlign: 'center', color: '#94a3b8', padding: '50px 0' }}>No data available for chart</p>
              ) : (
                <div style={{ width: '100%', height: '220px' }}>
                  <ResponsiveContainer>
                    <BarChart data={barData}>
                      <XAxis dataKey="name" stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={12} />
                      <YAxis stroke={darkMode ? '#94a3b8' : '#64748b'} fontSize={12} />
                      <Tooltip wrapperStyle={{ background: '#334155', borderRadius: '4px', color: '#fff' }} />
                      <Bar dataKey="age" fill="#0d9488" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ADD / UPDATE USER FORM PANEL */}
        <section className="panel">
          <div className="panel-title">
            <h2>{editingId ? '✏️ Update User Record' : '➕ Add New User'}</h2>
            <p>{editingId ? 'Modify the selected user details in MongoDB' : 'Register a new user document in the database'}</p>
          </div>

          <form className="user-form" onSubmit={saveUser} noValidate>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <input
                type="text"
                placeholder="Full Name"
                value={name}
                style={{ borderColor: errors.name ? '#ef4444' : '' }}
                onChange={(e) => {
                  setName(e.target.value)
                  if (errors.name) setErrors({ ...errors, name: '' })
                }}
              />
              {errors.name && <span style={{ color: '#ef4444', fontSize: '12px' }}>{errors.name}</span>}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <input
                type="email"
                placeholder="Email Address"
                value={email}
                style={{ borderColor: errors.email ? '#ef4444' : '' }}
                onChange={(e) => {
                  setEmail(e.target.value)
                  if (errors.email) setErrors({ ...errors, email: '' })
                }}
              />
              {errors.email && <span style={{ color: '#ef4444', fontSize: '12px' }}>{errors.email}</span>}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <input
                type="number"
                placeholder="Age"
                value={age}
                style={{ borderColor: errors.age ? '#ef4444' : '' }}
                onChange={(e) => {
                  setAge(e.target.value)
                  if (errors.age) setErrors({ ...errors, age: '' })
                }}
              />
              {errors.age && <span style={{ color: '#ef4444', fontSize: '12px' }}>{errors.age}</span>}
            </div>

            <button className="primary-btn" type="submit">
              {editingId ? 'UPDATE' : 'ADD USER'}
            </button>
            {editingId && (
              <button type="button" className="cancel-btn" onClick={clearForm}>
                CANCEL
              </button>
            )}
          </form>
        </section>

        {/* SEARCH, QUERIES & CONTROLS PANEL */}
        <section className="panel">
          <div className="tools-grid">
            <div className="search-query-row">
              <div className="search-box">
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearch()
                  }}
                />
                <button className="search-btn" onClick={handleSearch}>
                  🔎 Search
                </button>
              </div>

              <div className="query-box">
                <select value={selectedQuery} onChange={(e) => setSelectedQuery(e.target.value)}>
                  <option value="all">All Users</option>
                  <option value="age-eq">Age = 18</option>
                  <option value="age-gt">Age &gt; 18</option>
                  <option value="age-gte">Age &gt;= 18</option>
                  <option value="age-lt">Age &lt; 18</option>
                  <option value="age-lte">Age &lt;= 18</option>
                  <option value="age-ne">Age != 18</option>
                  <option value="name">Name = Ali</option>
                  <option value="email-only">Only Emails</option>
                  <option value="name-only">Only Names</option>
                  <option value="age-only">Only Ages</option>
                  <option value="age-between">Age 18 - 25</option>
                  <option value="ali-age">Ali AND Age &gt;= 18</option>
                  <option value="age-or">Age &gt;= 21 OR Age &lt; 18</option>
                  <option value="ali-or-ahmed">Ali OR Ahmed</option>
                </select>
                <button className="query-btn" onClick={handleQuery}>
                  Run Query
                </button>
              </div>
            </div>

            <div className="controls-row">
              <div className="sort-group">
                <span>Sort By:</span>
                <select
                  style={{ width: '220px' }}
                  value={sortOption}
                  onChange={(e) => {
                    setSortOption(e.target.value)
                    setCurrentPage(1)
                  }}
                >
                  <option value="default">Default Order</option>
                  <option value="name-asc">Name (A to Z)</option>
                  <option value="name-desc">Name (Z to A)</option>
                  <option value="age-asc">Age (Low to High)</option>
                  <option value="age-desc">Age (High to Low)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="export-btn" onClick={exportToJSON}>
                  📥 JSON
                </button>
                <button
                  className="export-btn"
                  onClick={exportToCSV}
                  style={{ background: '#059669', borderColor: '#047857' }}
                >
                  📊 CSV
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* USERS LIST / GRID & BULK ACTIONS */}
        <section>
          <div className="users-heading" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2>Directory Records</h2>
              <p>Showing {currentUsers.length} of {sortedUsers.length} record(s) (Page {currentPage} of {totalPages || 1})</p>
            </div>

            {/* BULK SELECTION CONTROLS */}
            {currentUsers.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', fontWeight: '500' }}>
                  <input
                    type="checkbox"
                    checked={
                      selectedUserIds.length > 0 &&
                      selectedUserIds.length === currentUsers.filter((u) => u._id).length
                    }
                    onChange={handleSelectAll}
                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#0d9488' }}
                  />
                  Select All
                </label>

                {selectedUserIds.length > 0 && (
                  <button
                    onClick={handleBulkDelete}
                    style={{
                      padding: '6px 14px',
                      background: '#ef4444',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: '13px'
                    }}
                  >
                    🔥 Delete Selected ({selectedUserIds.length})
                  </button>
                )}
              </div>
            )}
          </div>

          {loading ? (
            <div className="empty">
              <h2>Loading data...</h2>
              <p>Fetching records from MongoDB cluster.</p>
            </div>
          ) : currentUsers.length === 0 ? (
            <div className="empty">
              <h2>No Users Found</h2>
              <p>Try modifying your query or search term.</p>
            </div>
          ) : (
            <>
              <div className="user-grid">
                {currentUsers.map((user) => {
                  const isSelected = selectedUserIds.includes(user._id)
                  return (
                    <div
                      className="user-card"
                      key={user._id || user.email}
                      style={{
                        position: 'relative',
                        borderColor: isSelected ? '#0d9488' : ''
                      }}
                    >
                      {/* CHECKBOX ON CARD */}
                      {user._id && (
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectUser(user._id)}
                          style={{
                            position: 'absolute',
                            top: '12px',
                            right: '12px',
                            width: '18px',
                            height: '18px',
                            cursor: 'pointer',
                            zIndex: 2,
                            accentColor: '#0d9488'
                          }}
                        />
                      )}

                      <div className="card-top">
                        <div className="avatar">
                          {user.name ? user.name.charAt(0).toUpperCase() : '?'}
                        </div>
                        <div className="user-info">
                          {user.name && <h3>{user.name}</h3>}
                          {user.email && <p>📧 {user.email}</p>}
                          {user.age !== undefined && (
                            <span className="age-badge">Age: {user.age}</span>
                          )}
                        </div>
                      </div>

                      <div className="card-actions">
                        <button
                          type="button"
                          className="view-btn"
                          style={{
                            padding: '6px 10px',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontSize: '13px'
                          }}
                          onClick={() => setActiveModalUser(user)}
                        >
                          👁️ View
                        </button>
                        {user._id && (
                          <>
                            <button
                              type="button"
                              className="edit-btn"
                              onClick={() => editUser(user)}
                            >
                              ✏️ Edit
                            </button>
                            <button
                              type="button"
                              className="delete-btn"
                              onClick={() => deleteUser(user._id)}
                            >
                              🗑️ Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* PAGINATION CONTROLS */}
              {totalPages > 1 && (
                <div className="pagination" style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => paginate(currentPage - 1)}
                  >
                    Prev
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      type="button"
                      key={pageNum}
                      className={currentPage === pageNum ? 'active' : ''}
                      onClick={() => paginate(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => paginate(currentPage + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default App