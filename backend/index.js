const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')

const app = express()
const PORT = process.env.PORT || 8000

app.use(cors())
app.use(express.json())

// MongoDB Connection (cached for serverless)
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/Queries'

let isConnected = false
let seededOnce = false

async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    isConnected = true
    return
  }

  if (!isConnected) {
    await mongoose.connect(MONGO_URI)
    isConnected = true
    console.log('MongoDB Connected')
  }

  if (!seededOnce) {
    seededOnce = true
    await insertUsers()
  }
}

// Middleware to ensure DB is connected before handling routes
app.use(async (req, res, next) => {
  try {
    await connectDB()
    next()
  } catch (error) {
    console.error('MongoDB Connection Error:', error)
    res.status(500).json({ message: 'Database connection failed' })
  }
})

// User Schema
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  age: Number,
})

const USER = mongoose.model('USER', userSchema)

// Initial Users
const insertUsers = async () => {
  const count = await USER.countDocuments()

  if (count === 0) {
    await USER.create([
      { name: "Ali", email: "ali@gmail.com", age: 23 },
      { name: "Ahmed", email: "ahmed@gmail.com", age: 17 },
      { name: "Sara", email: "sara@gmail.com", age: 19 },
      { name: "Ali", email: "ali2@gmail.com", age: 16 },
      { name: "Usman", email: "usman@gmail.com", age: 25 },
      { name: "Hassan", email: "hassan@gmail.com", age: 18 },
      { name: "Ayesha", email: "ayesha@gmail.com", age: 21 },
      { name: "Ahmed", email: "ahmed2@gmail.com", age: 14 },
      { name: "Ali", email: "ali3@gmail.com", age: 30 },
      { name: "Fatima", email: "fatima@gmail.com", age: 17 },
      { name: "Hassan", email: "hassan2@gmail.com", age: 22 },
      { name: "Zain", email: "zain@gmail.com", age: 28 },
      { name: "Sara", email: "sara2@gmail.com", age: 15 },
      { name: "Usman", email: "usman2@gmail.com", age: 18 },
      { name: "Ayesha", email: "ayesha2@gmail.com", age: 27 }
    ])

    console.log('Users inserted')
  } else {
    console.log('Users already exist')
  }
}

// Root health check route
app.get('/', (req, res) => {
  res.json({ status: 'MongoPulse Backend API is running' })
})

// =========================
// READ + MONGODB QUERIES
// =========================

app.get('/users', async (req, res) => {
  try {
    const { query, search } = req.query
    let users

    if (query === 'all' || !query) {
      users = await USER.find()
    } else if (query === 'age-eq') {
      users = await USER.find({ age: { $eq: 18 } })
    } else if (query === 'age-gt') {
      users = await USER.find({ age: { $gt: 18 } })
    } else if (query === 'age-gte') {
      users = await USER.find({ age: { $gte: 18 } })
    } else if (query === 'age-lt') {
      users = await USER.find({ age: { $lt: 18 } })
    } else if (query === 'age-lte') {
      users = await USER.find({ age: { $lte: 18 } })
    } else if (query === 'age-ne') {
      users = await USER.find({ age: { $ne: 18 } })
    } else if (query === 'name') {
      users = await USER.find({ name: "Ali" })
    } else if (query === 'email-only') {
      users = await USER.find({}, { email: 1, _id: 0 })
    } else if (query === 'name-only') {
      users = await USER.find({}, { name: 1, _id: 0 })
    } else if (query === 'age-only') {
      users = await USER.find({}, { age: 1, _id: 0 })
    } else if (query === 'age-between') {
      users = await USER.find({ age: { $gte: 18, $lte: 25 } })
    } else if (query === 'ali-age') {
      users = await USER.find({ name: "Ali", age: { $gte: 18 } })
    } else if (query === 'ali-or-ahmed') {
      users = await USER.find({ $or: [{ name: "Ali" }, { name: "Ahmed" }] })
    } else if (query === 'age-or') {
      users = await USER.find({ $or: [{ age: { $gte: 21 } }, { age: { $lt: 18 } }] })
    } else if (query === 'search') {
      const searchRegex = search ? String(search) : ''
      users = await USER.find({
        $or: [
          { name: { $regex: searchRegex, $options: 'i' } },
          { email: { $regex: searchRegex, $options: 'i' } }
        ]
      })
    } else {
      users = await USER.find()
    }

    res.json(users)
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "Something went wrong" })
  }
})

// =========================
// CREATE USER
// =========================

app.post('/users', async (req, res) => {
  try {
    const { name, email, age } = req.body
    const newUser = await USER.create({ name, email, age })

    res.status(201).json({
      message: "User created successfully",
      user: newUser
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "User creation failed" })
  }
})

// =========================
// UPDATE USER
// =========================

app.put('/users/:id', async (req, res) => {
  try {
    const { id } = req.params
    const { name, email, age } = req.body

    const updatedUser = await USER.findByIdAndUpdate(
      id,
      { name, email, age },
      { new: true }
    )

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" })
    }

    res.json({
      message: "User updated successfully",
      user: updatedUser
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "User update failed" })
  }
})

// =========================
// DELETE USER
// =========================

app.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params
    const deletedUser = await USER.findByIdAndDelete(id)

    if (!deletedUser) {
      return res.status(404).json({ message: "User not found" })
    }

    res.json({
      message: "User deleted successfully",
      user: deletedUser
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ message: "User deletion failed" })
  }
})

// Local development ke liye sirf tab chalega jab Vercel par na ho
if (!process.env.VERCEL) {
  connectDB()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Server is running on PORT ${PORT}`)
      })
    })
    .catch((err) => console.error('Local start error:', err))
}

module.exports = app