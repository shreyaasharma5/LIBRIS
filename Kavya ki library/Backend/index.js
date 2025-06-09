import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './config/db.js';
import bcrypt from 'bcryptjs';

import User from './models/user.js';
import authRoutes from './routes/authRoutes.js';
import libraryRoutes from './routes/libraryRoutes.js';
import bookRoutes from './routes/bookRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';

dotenv.config();
connectDB();

// const createAdmin = async () => {
//     const adminExists = await User.findOne({ role: 'admin' });
  
//     if (adminExists) {
//       console.log('Admin already exists');
//       process.exit();
//     }
  
//     const hashedPassword = await bcrypt.hash('Kavya@123', 10);
  
//     const admin = await User.create({
//       name: 'Kavya',
//       email: 'admin@gmail.com',
//       password: hashedPassword,
//       role: 'admin',
//     });
  
//     if (admin) {
//       console.log('Admin created successfully');
//     } else {
//       console.log('Failed to create admin');
//     }
//     process.exit();
//   };
//   createAdmin();

const app = express();
app.use(express.json());
app.use(cors());

app.get('/', (req, res) => {
    res.send('Hello, World!');
});

app.use('/api/auth', authRoutes);
app.use('/api/libraries', libraryRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/request', requestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wishlist', wishlistRoutes);


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});