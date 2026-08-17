import User from "../models/user.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET,
    {
      expiresIn: "30d",
    }
  );
};

export const registerUser = async (
  req,
  res
) => {
  const {
    name,
    email,
    password,
  } = req.body;

  const userExists =
    await User.findOne({ email });

  if (userExists) {
    return res
      .status(400)
      .json({
        message:
          "User already exists",
      });
  }

  const hashedPassword =
    await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: "student",
  });

  if (user) {
    res.status(201).json({
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(
        user.id,
        user.role
      ),
    });
  } else {
    res.status(400).json({
      message: "Invalid user data",
    });
  }
};

export const loginUser = async (
  req,
  res
) => {
  const {
    email,
    password,
  } = req.body;

  const user =
    await User.findOne({ email });

  if (
    user &&
    (await bcrypt.compare(
      password,
      user.password
    ))
  ) {
    res.json({
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      assignedLibrary:
        user.assignedLibrary,
      token: generateToken(
        user.id,
        user.role
      ),
    });
  } else {
    res.status(401).json({
      message:
        "Invalid email or password",
    });
  }
};

/*
|--------------------------------------------------------------------------
| GET PROFILE
|--------------------------------------------------------------------------
*/

export const getProfile = async (
  req,
  res
) => {
  try {
    const user =
      await User.findById(
        req.user._id
      ).select(
        "-password"
      );

    if (!user) {
      return res
        .status(404)
        .json({
          message:
            "User not found",
        });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error(
      "Get profile error:",
      error
    );

    res.status(500).json({
      message:
        "Unable to load profile",
    });
  }
};

/*
|--------------------------------------------------------------------------
| UPDATE PROFILE
|--------------------------------------------------------------------------
*/

export const updateProfile = async (
  req,
  res
) => {
  try {
    const {
      name,
      email,
    } = req.body;

    if (
      !name ||
      !name.trim()
    ) {
      return res
        .status(400)
        .json({
          message:
            "Name is required",
        });
    }

    if (
      !email ||
      !email.trim()
    ) {
      return res
        .status(400)
        .json({
          message:
            "Email is required",
        });
    }

    const existingUser =
      await User.findOne({
        email:
          email.trim().toLowerCase(),
        _id: {
          $ne: req.user._id,
        },
      });

    if (existingUser) {
      return res
        .status(400)
        .json({
          message:
            "This email is already in use",
        });
    }

    const user =
      await User.findById(
        req.user._id
      );

    if (!user) {
      return res
        .status(404)
        .json({
          message:
            "User not found",
        });
    }

    user.name =
      name.trim();

    user.email =
      email
        .trim()
        .toLowerCase();

    await user.save();

    res.status(200).json({
      success: true,
      message:
        "Profile updated successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        assignedLibrary:
          user.assignedLibrary,
        createdAt:
          user.createdAt,
        updatedAt:
          user.updatedAt,
      },
    });
  } catch (error) {
    console.error(
      "Update profile error:",
      error
    );

    res.status(500).json({
      message:
        "Unable to update profile",
    });
  }
};