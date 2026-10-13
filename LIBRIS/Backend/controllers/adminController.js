import asyncHandler from 'express-async-handler';
import bcrypt from 'bcryptjs';

import User from '../models/user.js';
import Library from '../models/library.js';


export const getUsers = async (req, res) => {
  const users = await User.find().select('-password');
  res.json(users);
};  


export const getAllLibraries = async (req, res) => {
    try {
      const libraries = await Library.find().populate('librarian', 'name email');
      res.status(200).json(libraries);
    } catch (error) {
      res.status(500).json({ message: 'Error fetching libraries', error: error.message });
    }
  };


export const assignLibrarian = asyncHandler(async (req, res) => {
    const { libraryId } = req.params;
    const { name, email, password } = req.body;
  
    // Check if the library exists
    const library = await Library.findById(libraryId);
  
    if (!library) {
      res.status(404);
      throw new Error('Library not found');
    }
  
    // Check if the email is already used
    const existingUser = await User.findOne({ email });
  
    if (existingUser) {
      res.status(400);
      throw new Error('Email already registered');
    }
  
    // Create a new librarian
    const librarian = await User.create({
      name,
      email,
      password,
      role: 'librarian',
      assignedLibrary: libraryId,
    });
  
    if (!librarian) {
      res.status(400);
      throw new Error('Failed to create librarian');
    }
  
    // Push the new librarian to the library's librarian array
    library.librarian.push(librarian._id);
    await library.save();
  
    res.status(201).json({
      message: `Librarian ${librarian.name} assigned to ${library.name} successfully`,
      librarian,
    });
  });


export const addLibrary = asyncHandler(async (req, res) => {
  const { name, location, contactNumber, librarian } = req.body;

  
  if (!name || !location || !contactNumber || !librarian) {
    res.status(400);
    throw new Error('All fields are required');
  }

  const { name: librarianName, email: librarianEmail, password } = librarian;


  const existingLibrarian = await User.findOne({ email: librarianEmail });
  if (existingLibrarian) {
    res.status(400);
    throw new Error('Librarian with this email already exists');
  }

  
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  
  const library = await Library.create({
    name,
    location,
    contactNumber,
  });

  
  const newLibrarian = await User.create({
    name: librarianName,
    email: librarianEmail,
    password: hashedPassword,
    role: 'librarian',
    assignedLibrary: library._id,
  });

  
  library.librarian.push(newLibrarian._id);
  await library.save(); 

  if (library && newLibrarian) {
    res.status(201).json({
      message: 'Library and librarian created successfully',
      library: {
        _id: library._id,
        name: library.name,
        location: library.location,
        contactNumber: library.contactNumber,
        librarian: {
          _id: newLibrarian._id,
          name: newLibrarian.name,
          email: newLibrarian.email,
        },
      },
    });
  } else {
    res.status(500);
    throw new Error('Failed to create library or librarian');
  }
});

export const updateUserRole = async (req, res) => {
    const { userId } = req.params;
    const { role } = req.body;
  
    const validRoles = ['student', 'librarian', 'admin'];
  
    if (!validRoles.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
  
    try {
      const user = await User.findById(userId);
  
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
  
      user.role = role;
      await user.save();
  
      res.status(200).json({ message: 'User role updated successfully', user });
    } catch (error) {
      res.status(500).json({ message: 'Error updating user role', error: error.message });
    }
};


export const deleteUser = async (req, res) => {
    const { userId } = req.params;
  
    try {
      const user = await User.findById(userId);
  
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
  
      await user.deleteOne();
      res.status(200).json({ message: 'User deleted successfully' });
    } catch (error) {
      res.status(500).json({ message: 'Error deleting user', error: error.message });
    }
  };