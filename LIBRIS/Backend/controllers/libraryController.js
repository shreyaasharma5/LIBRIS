import asyncHandler from 'express-async-handler';
import Library from '../models/library.js'
import User from '../models/user.js';


export const getAllLibraries = asyncHandler(async (req, res) => {
    const libraries = await Library.find().populate('librarian', 'name email');
  
  
    res.status(200).json({
      success: true,
      count: libraries.length,
      libraries,
    });
  });


export const addLibrary = async (req, res) => {
  const { name, location, librarianId } = req.body;
  const librarian = await User.findById(librarianId);

  if (!librarian || librarian.role !== 'librarian') {
    return res.status(400).json({ message: 'Invalid librarian' });
  }

  const library = await Library.create({
    name,
    location,
    librarian: [librarianId],
  });

  res.status(201).json(library);
};
