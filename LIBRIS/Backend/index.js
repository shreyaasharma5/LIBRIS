import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import User from './models/user.js';
import authRoutes from './routes/authRoutes.js';
import libraryRoutes from './routes/libraryRoutes.js';
import bookRoutes from './routes/bookRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import wishlistRoutes from './routes/wishlistRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import { understandLibrarySearch } from './services/geminiSearchService.js';

connectDB();


const app = express();
app.use(express.json());
app.use(cors());

app.get('/', (req, res) => {
    res.send('Hello, World!');
});

// ============================================================
// AI SEARCH INTELLIGENCE MIDDLEWARE
//
// The existing /api/books/search/global endpoint remains the
// actual search engine. This middleware only rewrites natural-
// language queries before that existing endpoint runs.
//
// If Gemini is unavailable, not configured, the request is not
// authenticated, or the AI request fails, the original query
// is left untouched and the existing search continues normally.
// ============================================================

const shouldUseAiSearch = (query) => {
  const cleanQuery = String(query || '').trim();

  if (cleanQuery.length < 18) {
    return false;
  }

  const naturalLanguageSignals = [
    'i want',
    'i need',
    'find me',
    'find books',
    'recommend',
    'suggest',
    'looking for',
    'something',
    'similar to',
    'similar books',
    'books like',
    'beginner',
    'learn',
    'help me',
    'mood',
    'romantic',
    'psychological',
    'thriller',
    'programming',
    'for beginners',
  ];

  const normalized = cleanQuery.toLowerCase();

  return (
    naturalLanguageSignals.some((signal) =>
      normalized.includes(signal)
    ) ||
    cleanQuery.split(/\s+/).length >= 5
  );
};

const aiSearchMiddleware = async (req, res, next) => {
  const originalQuery = String(req.query?.query || '').trim();

  if (!originalQuery || !shouldUseAiSearch(originalQuery)) {
    return next();
  }

  // Only authenticated users get AI enhancement. This keeps the
  // existing public search behavior intact and avoids exposing an
  // AI-backed quota to unauthenticated traffic.
  const authorization = String(
    req.headers.authorization || ''
  );

  if (!authorization.startsWith('Bearer ')) {
    return next();
  }

  try {
    jwt.verify(
      authorization.split(' ')[1],
      process.env.JWT_SECRET
    );
  } catch {
    return next();
  }

  try {
    const result = await understandLibrarySearch(
      originalQuery
    );

    if (result.success && result.searchQuery) {
      req.librisOriginalQuery = originalQuery;
      req.librisAiIntent = result.intent || '';
      req.query.query = result.searchQuery;

      console.log(
        `AI SEARCH: "${originalQuery}" -> "${result.searchQuery}"`
      );
    }
  } catch (error) {
    // This is intentionally non-fatal. The original search must
    // always remain available if AI has any problem.
    console.warn(
      'AI SEARCH MIDDLEWARE FALLBACK:',
      error?.message || error
    );
  }

  return next();
};

app.use('/api/auth', authRoutes);
app.use('/api/libraries', libraryRoutes);
app.use('/api/books/search/global', aiSearchMiddleware);
app.use('/api/books', bookRoutes);
app.use('/api/request', requestRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/ai', aiRoutes);


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});