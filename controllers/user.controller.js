import crypto from "crypto";
import nodemailer from "nodemailer";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/User.model.js";


export const registeredUser = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });
  }

  try {
    const existingUser = await User.findOne({ email });

    console.log("Existing User", existingUser);

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "user Already Register",
      });
    }

    // Hashing the password 1way "its is simple but not efficient and 2nd way using Hook in User model"
    // const hashedPassword = await bcrypt.hash(password, 10)

    const user = await User.create({
      name,
      email,
      // password: hashedPassword,
      password,
    });

    if (!user) {
      return res.status(402).json({
        success: false,
        message: "user not register",
      });
    }

    const token = crypto.randomBytes(32).toString("hex");
    console.log("Token", token);
    user.VerificationToken = token;
    await user.save();

    const transporter = nodemailer.createTransport({
      host: process.env.NODEMAILER_HOST,
      port: process.env.NODEMAILER_PORT,
      secure: process.env.NODEMAILER_SECURE === "true", // true for 465, false for other ports
      auth: {
        user: process.env.NODEMAILER_USER,
        pass: process.env.NODEMAILER_PASSWORD,
      },
    });

    const nodeMailerOptions = {
      from: `Basic Auth from Nitin`,
      to: user.email,
      subject: `Verify your email`,
      text: `${process.env.BASE_URL}/api/v1/user/verify/${token}`, // plain‑text body
    };

    const info = await transporter.sendMail(nodeMailerOptions);
    console.log("MailInfo", info);
    console.log("Mail Id", info.messageId);

    res.status(201).json({
      success: true,
      message: "User register Successfully",
    });
  } catch (error) {
    console.error("USER REGISTERED FAILED", error);
    res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
};

// ---------------------------- verify user email -----------------------
export const verifyUser = async (req, res) => {
  const { token } = req.params;

  if (!token) {
    return res.status(400).json({
      success: false,
      message: "Invalid token",
    });
  }

  try {
    const user = await User.findOne({ VerificationToken: token });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid token",
      });
    }

    user.isVerified = true;
    user.VerificationToken = undefined;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Login Success",
    });
  } catch (error) {
    console.error("EMAIL VERIFY FAILED", error);
    res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
};

// -------------------------- user login ---------------------------------------
export const userLogin = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({
      success: false,
      message: "Invalid email address format",
    });
  }

  try {
    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "24h",
      }
    );

    const cookieOptions = {
      httpOnly: true,
      secure: true,
      maxAge: 24 * 60 * 60 * 1000,
      sameSite: "strict",
      path: "/",
    };

    res.cookie("token", token, cookieOptions);

    res.status(200).json({
      success: true,
      message: "Login Successful",
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("LOGIN FAILED:", error);
    return res.status(500).json({
      success: false,
      message: "An internal server error occurred.",
    });
  }
};

// ----------------------- user profile ---------------------------------
export const userProfile = async (req, res) => {

  const userId = req.user.id
  
  console.log("USER ID form COOKIE",  req.user.id)
  try {
    const user = await User.findById(userId).select("-password");

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "user not found",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("USE PROFILE FAILED", error);
    res.status(500).json({
      success: false,
      message: "An internal server error occurred.",
    });
  }
};

// ----------------------------- user logout ----------------------------
export const userLoggedOut = async (req, res) => {
  try {
    res.clearCookie("token", { path: "/", httpOnly: true, secure: true });
    res.status(200).json({
      success: true,
      message: "user logout successfully",
    });
  } catch (error) {
    console.error("USER LOGOUT FAILED", error);
    res.status(500).json({
      status: false,
      message: "An internal server error occurred",
    });
  }
};

// -------------------------- forget password -------------------
export const forgetPassword = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({
      success: false,
      message: "email feild is required",
    });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User with this email does not exist",
      });
    }

    const forgetPasswordToken = crypto.randomBytes(32).toString("hex");

    user.passwordResetToken = forgetPasswordToken;
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000;

    const saveUSer = await user.save();

    console.log("SAVE USER", saveUSer);

    return res.status(200).json({
      success: true,
      // message: "Password reset email sent successfully",
      message: `${process.env.BASE_URL}/api/v1/user/resetpassword/${forgetPasswordToken}`,
    });
  } catch (error) {
    console.error("FORGET PASSWORD FAILED", error);
    res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
};

// ------------------------- reset password --------------------------

export const resetPassword = async (req, res) => {
  const { password, confirmPassword } = req.body;

  const { token } = req.params;

  if (password !== confirmPassword) {
    return res.status(400).json({
      success: false,
      message: "doesn't match password",
    });
  }
  try {
    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    const changeUserPassword = await user.save();

    console.log("PASSWORD SAVE", changeUserPassword);

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("PASSWORD UPDATE FAILED", error);
    res.status(500).json({
      success: false,
      message: "An internal server error occurred",
    });
  }
};
