import User from '../models/user.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
};

const serializeUser = (user) => ({
  _id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  assignedLibrary: user.assignedLibrary,
  onboardingCompleted: user.onboardingCompleted,
  interests: user.interests || [],
  preferredTopics: user.preferredTopics || [],
  preferredGenres: user.preferredGenres || [],
  learningGoals: user.learningGoals || [],
  skillLevel: user.skillLevel || 'not-specified',
  readingPreferences: user.readingPreferences || {},
});

export const registerUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name?.trim() || !email?.trim() || !password) {
    return res.status(400).json({
      message: 'Name, email and password are required.',
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  const userExists = await User.findOne({
    email: normalizedEmail,
  });

  if (userExists) {
    return res.status(400).json({
      message: 'User already exists',
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: 'student',
  });

  res.status(201).json({
    ...serializeUser(user),
    token: generateToken(user.id, user.role),
  });
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({
    email: email?.trim().toLowerCase(),
  });

  if (
    user &&
    user.password &&
    (await bcrypt.compare(password, user.password))
  ) {
    return res.json({
      ...serializeUser(user),
      token: generateToken(user.id, user.role),
    });
  }

  return res.status(401).json({
    message: 'Invalid email or password',
  });
};

/**
 * Google authentication
 *
 * Frontend sends Google's ID token as:
 * {
 *   credential: "GOOGLE_ID_TOKEN"
 * }
 *
 * Backend verifies the token with Google's servers before
 * trusting any identity information.
 */
export const googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: 'Google credential is required.',
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error('GOOGLE_CLIENT_ID is not configured.');

      return res.status(500).json({
        message: 'Google authentication is not configured on the server.',
      });
    }

    // --------------------------------------------------------------
    // Verify the Google ID token
    // --------------------------------------------------------------
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload) {
      return res.status(401).json({
        message: 'Unable to verify Google account.',
      });
    }

    const {
      sub: googleId,
      email,
      email_verified: emailVerified,
      name,
    } = payload;

    if (!googleId || !email) {
      return res.status(401).json({
        message: 'Google account information is incomplete.',
      });
    }

    if (!emailVerified) {
      return res.status(401).json({
        message: 'Your Google email address must be verified.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // --------------------------------------------------------------
    // 1. Find existing account by Google ID
    // --------------------------------------------------------------
    let user = await User.findOne({
      googleId,
    });

    if (user) {
      return res.json({
        ...serializeUser(user),
        token: generateToken(user.id, user.role),
      });
    }

    // --------------------------------------------------------------
    // 2. If email already exists, link Google to that account
    //
    // This prevents duplicate LIBRIS accounts.
    // The existing password is preserved.
    // --------------------------------------------------------------
    user = await User.findOne({
      email: normalizedEmail,
    });

    if (user) {
      user.googleId = googleId;

      // Only use Google's name if the existing account doesn't
      // already have a meaningful name.
      if (!user.name?.trim() && name?.trim()) {
        user.name = name.trim();
      }

      await user.save();

      return res.json({
        ...serializeUser(user),
        token: generateToken(user.id, user.role),
      });
    }

    // --------------------------------------------------------------
    // 3. Create a new LIBRIS student account
    // --------------------------------------------------------------
    user = await User.create({
      name: name?.trim() || 'LIBRIS Reader',
      email: normalizedEmail,
      googleId,
      role: 'student',
    });

    return res.status(201).json({
      ...serializeUser(user),
      token: generateToken(user.id, user.role),
    });
  } catch (error) {
    console.error('Google authentication error:', error);

    if (error.message?.includes('Token used too late')) {
      return res.status(401).json({
        message: 'Google sign-in expired. Please try again.',
      });
    }

    if (error.message?.includes('Invalid token')) {
      return res.status(401).json({
        message: 'Invalid Google authentication token.',
      });
    }

    return res.status(401).json({
      message: 'Google authentication failed. Please try again.',
    });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Get profile error:', error);

    res.status(500).json({
      message: 'Unable to load profile',
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, email } = req.body;

    if (!name?.trim() || !email?.trim()) {
      return res.status(400).json({
        message: 'Name and email are required',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: req.user._id },
    });

    if (existingUser) {
      return res.status(400).json({
        message: 'This email is already in use',
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    user.name = name.trim();
    user.email = normalizedEmail;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: serializeUser(user),
    });
  } catch (error) {
    console.error('Update profile error:', error);

    res.status(500).json({
      message: 'Unable to update profile',
    });
  }
};

export const updatePersonalization = async (req, res) => {
  try {
    const {
      interests = [],
      preferredTopics = [],
      preferredGenres = [],
      learningGoals = [],
      skillLevel = 'not-specified',
      readingPreferences = {},
    } = req.body;

    const allowedLevels = [
      'beginner',
      'intermediate',
      'advanced',
      'not-specified',
    ];

    const allowedLengths = [
      'short',
      'medium',
      'long',
      'any',
    ];

    const allowedDifficulties = [
      'beginner',
      'intermediate',
      'advanced',
      'any',
    ];

    const allowedPurposes = [
      'learning',
      'academic',
      'research',
      'leisure',
      'skill-building',
      'exploration',
      'any',
    ];

    if (
      !Array.isArray(interests) ||
      !Array.isArray(preferredTopics) ||
      !Array.isArray(preferredGenres) ||
      !Array.isArray(learningGoals)
    ) {
      return res.status(400).json({
        message: 'Personalization fields must be arrays.',
      });
    }

    if (!allowedLevels.includes(skillLevel)) {
      return res.status(400).json({
        message: 'Invalid skill level.',
      });
    }

    const cleanArray = (values) => [
      ...new Set(
        values
          .filter((value) => typeof value === 'string')
          .map((value) => value.trim())
          .filter(Boolean)
      ),
    ].slice(0, 30);

    const safePreferences = {
      preferredLength: allowedLengths.includes(
        readingPreferences.preferredLength
      )
        ? readingPreferences.preferredLength
        : 'any',

      difficulty: allowedDifficulties.includes(
        readingPreferences.difficulty
      )
        ? readingPreferences.difficulty
        : 'any',

      purpose: allowedPurposes.includes(
        readingPreferences.purpose
      )
        ? readingPreferences.purpose
        : 'any',

      language:
        typeof readingPreferences.language === 'string' &&
        readingPreferences.language.trim()
          ? readingPreferences.language.trim().slice(0, 50)
          : 'English',
    };

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    user.interests = cleanArray(interests);
    user.preferredTopics = cleanArray(preferredTopics);
    user.preferredGenres = cleanArray(preferredGenres);
    user.learningGoals = cleanArray(learningGoals);
    user.skillLevel = skillLevel;
    user.readingPreferences = safePreferences;
    user.onboardingCompleted = true;

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Your LIBRIS preferences are saved.',
      user: serializeUser(user),
    });
  } catch (error) {
    console.error('Update personalization error:', error);

    res.status(500).json({
      message: 'Unable to save personalization preferences.',
    });
  }
};

export const getPersonalization = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      'onboardingCompleted interests preferredTopics preferredGenres learningGoals skillLevel readingPreferences'
    );

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      personalization: user,
    });
  } catch (error) {
    console.error('Get personalization error:', error);

    res.status(500).json({
      message: 'Unable to load personalization.',
    });
  }
};