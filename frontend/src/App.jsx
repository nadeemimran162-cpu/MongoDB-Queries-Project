import React, { useEffect, useState } from 'react'
import axios from 'axios'
import './App.css'

const App = () => {

  const [users, setUsers] = useState([])
  const [selectedQuery, setSelectedQuery] = useState('all')
  const [search, setSearch] = useState('')

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [age, setAge] = useState('')

  const [editingId, setEditingId] = useState(null)

  // =========================
  // GET USERS
  // =========================

  const getUsers = async (query = 'all') => {

    try {

      const res = await axios.get(
        `http://localhost:8000/users?query=${query}`
      )

      setUsers(res.data)

    } catch (error) {

      console.log(error)

    }

  }


  // =========================
  // FIRST LOAD
  // =========================

  useEffect(() => {

    getUsers()

  }, [])


  // =========================
  // ADD / UPDATE USER
  // =========================

  const saveUser = async (e) => {

    e.preventDefault()

    if (!name || !email || !age) {
      alert('Please fill all fields')
      return
    }

    try {

      if (editingId) {

        await axios.put(
          `http://localhost:8000/users/${editingId}`,
          {
            name,
            email,
            age: Number(age)
          }
        )

        alert('User updated successfully')

      } else {

        await axios.post(
          'http://localhost:8000/users',
          {
            name,
            email,
            age: Number(age)
          }
        )

        alert('User added successfully')

      }

      clearForm()
      getUsers(selectedQuery)

    } catch (error) {

      console.log(error)
      alert('Something went wrong')

    }

  }


  // =========================
  // DELETE USER
  // =========================

  const deleteUser = async (id) => {

    const confirmDelete = window.confirm(
      'Are you sure you want to delete this user?'
    )

    if (!confirmDelete) return

    try {

      await axios.delete(
        `http://localhost:8000/users/${id}`
      )

      getUsers(selectedQuery)

    } catch (error) {

      console.log(error)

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

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })

  }


  // =========================
  // CLEAR FORM
  // =========================

  const clearForm = () => {

    setEditingId(null)
    setName('')
    setEmail('')
    setAge('')

  }


  // =========================
  // QUERY
  // =========================

  const handleQuery = () => {

    getUsers(selectedQuery)

  }


  // =========================
  // SEARCH
  // =========================

  const handleSearch = async () => {

    if (!search.trim()) {
      getUsers()
      return
    }

    try {

      const res = await axios.get(
        `http://localhost:8000/users?query=search&search=${search}`
      )

      setUsers(res.data)

    } catch (error) {

      console.log(error)

    }

  }


  // =========================
  // STATISTICS
  // =========================

  const totalUsers = users.length

  const adults = users.filter(
    (user) => user.age >= 18
  ).length

  const minors = users.filter(
    (user) => user.age < 18
  ).length


  return (

    <div className="dashboard">

      {/* HEADER */}

      <header className="header">

        <div>
          <h1>MongoDB User Manager</h1>

          <p>
            CRUD Operations & MongoDB Queries Dashboard
          </p>
        </div>

        <div className="header-badge">
          MongoDB + Express + React
        </div>

      </header>


      <main className="container">


        {/* =========================
            STATISTICS
        ========================= */}

        <section className="stats">

          <div className="stat-card">

            <div className="stat-icon">👥</div>

            <div>
              <p>Total Users</p>
              <h2>{totalUsers}</h2>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon">🔞</div>

            <div>
              <p>Adults</p>
              <h2>{adults}</h2>
            </div>

          </div>


          <div className="stat-card">

            <div className="stat-icon">🧒</div>

            <div>
              <p>Minors</p>
              <h2>{minors}</h2>
            </div>

          </div>

        </section>


        {/* =========================
            ADD / UPDATE USER
        ========================= */}

        <section className="panel">

          <div className="panel-title">

            <div>
              <h2>
                {editingId ? '✏️ Update User' : '➕ Add New User'}
              </h2>

              <p>
                {editingId
                  ? 'Update the selected user information'
                  : 'Create a new user in MongoDB'}
              </p>
            </div>

          </div>


          <form
            className="user-form"
            onSubmit={saveUser}
          >

            <input
              type="text"
              placeholder="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />


            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />


            <input
              type="number"
              placeholder="Age"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />


            <button
              className="primary-btn"
              type="submit"
            >
              {editingId ? 'UPDATE USER' : 'ADD USER'}
            </button>


            {editingId && (

              <button
                type="button"
                className="cancel-btn"
                onClick={clearForm}
              >
                CANCEL
              </button>

            )}

          </form>

        </section>


        {/* =========================
            SEARCH + QUERY
        ========================= */}

        <section className="panel">

          <div className="tools">

            <div className="search-box">

              <input
                type="text"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch()
                  }
                }}
              />

              <button
                className="search-btn"
                onClick={handleSearch}
              >
                🔎 SEARCH
              </button>

            </div>


            <div className="query-box">

              <select
                value={selectedQuery}
                onChange={(e) => setSelectedQuery(e.target.value)}
              >

                <option value="all">
                  All Users
                </option>

                <option value="age-eq">
                  Age = 18
                </option>

                <option value="age-gt">
                  Age &gt; 18
                </option>

                <option value="age-gte">
                  Age &gt;= 18
                </option>

                <option value="age-lt">
                  Age &lt; 18
                </option>

                <option value="age-lte">
                  Age &lt;= 18
                </option>

                <option value="age-ne">
                  Age != 18
                </option>

                <option value="name">
                  Name = Ali
                </option>

                <option value="email-only">
                  Only Emails
                </option>

                <option value="name-only">
                  Only Names
                </option>

                <option value="age-only">
                  Only Ages
                </option>

                <option value="age-between">
                  Age 18 - 25
                </option>

                <option value="ali-age">
                  Ali AND Age &gt;= 18
                </option>

                <option value="age-or">
                  Age &gt;= 21 OR Age &lt; 18
                </option>

                <option value="ali-or-ahmed">
                  Ali OR Ahmed
                </option>



              </select>


              <button
                className="query-btn"
                onClick={handleQuery}
              >
                RUN QUERY
              </button>

            </div>

          </div>

        </section>


        {/* =========================
            USERS
        ========================= */}

        <section className="users-section">

          <div className="users-heading">

            <div>
              <h2>Users</h2>
              <p>
                {users.length} result(s) found
              </p>
            </div>

          </div>


          {users.length === 0 ? (

            <div className="empty">
              <h2>No Users Found</h2>
              <p>
                Try another search or query.
              </p>
            </div>

          ) : (

            <div className="user-grid">

              {users.map((user) => (

                <div
                  className="user-card"
                  key={user._id}
                >

                  <div className="avatar">
                    {user.name
                      ? user.name.charAt(0).toUpperCase()
                      : '?'}
                  </div>


                  <div className="user-info">

                    {user.name && (
                      <h3>{user.name}</h3>
                    )}

                    {user.email && (
                      <p>
                        📧 {user.email}
                      </p>
                    )}

                    {user.age !== undefined && (
                      <span className="age-badge">
                        Age: {user.age}
                      </span>
                    )}

                  </div>


                  {user._id && (

                    <div className="card-actions">

                      <button
                        className="edit-btn"
                        onClick={() => editUser(user)}
                      >
                        ✏️ Edit
                      </button>


                      <button
                        className="delete-btn"
                        onClick={() => deleteUser(user._id)}
                      >
                        🗑️ Delete
                      </button>

                    </div>

                  )}

                </div>

              ))}

            </div>

          )}

        </section>


      </main>


      <footer>
        Made by: Nadeem
      </footer>

    </div>

  )

}

export default App