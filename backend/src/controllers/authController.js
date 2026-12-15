import crypto from "crypto";
import jwt from "jsonwebtoken";
import { getSafeErrorMessage } from "../utils/safeError.js";
import nodemailer from "nodemailer";
import User from "../models/User.js";

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "secret", {
    expiresIn: "30d",
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const user = await User.create({
      name,
      email,
      password,
    });

    if (user) {
      res.status(201).json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
        },
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
        },
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (user) {
      res.json(user);
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};
// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user) {
      user.name = req.body.name || user.name;
      if (req.body.avatar !== undefined) {
        user.avatar = req.body.avatar;
      }

      const updatedUser = await user.save();

      res.json({
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        avatar: updatedUser.avatar,
        token: generateToken(updatedUser._id),
      });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Forgot password - send reset email
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Please provide an email address" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(404)
        .json({ message: "No account found with that email address" });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save({ validateBeforeSave: false });

    const frontendUrl =
      process.env.FRONTEND_URL || req.headers.origin || "http://localhost:5173";
    const resetUrl = `${frontendUrl}/reset-password/${resetToken}`;

    const emailHtml = `
      <div style="background-color: #f4f6f8; padding: 32px 16px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
        <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
          <div style="background: linear-gradient(135deg, #06b6d4, #3b82f6); padding: 24px 28px; text-align: center;">
            <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: 700; letter-spacing: 0.3px;">Quizzz-Zone</h1>
          </div>
          <div style="padding: 28px;">
            <h2 style="margin: 0 0 12px; color: #111827; font-size: 20px; font-weight: 700;">Reset Your Password</h2>
            <p style="margin: 0 0 16px; color: #4b5563; font-size: 15px; line-height: 1.6;">
              We received a request to reset the password for your <strong>Quizzz-Zone</strong> account.
            </p>
            <div style="background-color: #ecfeff; border: 1px solid #a5f3fc; border-radius: 8px; padding: 12px 14px; margin-bottom: 22px; color: #0e7490; font-size: 13px; font-weight: 600;">
              ⏱ This reset link is valid for <strong>15 minutes</strong>.
            </div>
            <div style="text-align: center; margin: 24px 0;">
              <a href="${resetUrl}" style="display: inline-block; padding: 12px 28px; background-color: #06b6d4; color: #ffffff; text-decoration: none; border-radius: 8px; font-size: 15px; font-weight: 600;">
                Reset Password
              </a>
            </div>
            <p style="margin: 20px 0 8px; color: #6b7280; font-size: 12px; line-height: 1.5;">
              If the button doesn&apos;t work, copy and paste this link into your browser:
            </p>
            <p style="margin: 0 0 20px; word-break: break-all; font-size: 12px;">
              <a href="${resetUrl}" style="color: #0891b2; text-decoration: underline;">${resetUrl}</a>
            </p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
            <p style="margin: 0; color: #9ca3af; font-size: 12px; text-align: center;">
              If you did not request a password reset, you can safely ignore this email.
            </p>
          </div>
          <div style="background-color: #f9fafb; padding: 14px 28px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="margin: 0; color: #9ca3af; font-size: 12px;">Quizzz-Zone &bull; Learn &bull; Practice &bull; Grow</p>
          </div>
        </div>
      </div>
    `;

    // 1. Prefer Brevo HTTP API (works on Render free tier & sends to any email without a custom domain)
    if (process.env.BREVO_API_KEY) {
      const senderEmail =
        process.env.BREVO_SENDER_EMAIL ||
        process.env.EMAIL_USER ||
        process.env.EMAIL_FROM;
      if (!senderEmail) {
        console.error("[Brevo Email Error] BREVO_SENDER_EMAIL or EMAIL_USER is not configured.");
        return res.status(502).json({
          message: "Unable to send reset email right now. Please try again later.",
        });
      }
      const brevoRes = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: {
            name: "Quizzz-Zone",
            email: senderEmail,
          },
          to: [{ email: user.email, name: user.name || user.email }],
          subject: "Password Reset Request - Quizzz-Zone",
          htmlContent: emailHtml,
        }),
      });

      if (!brevoRes.ok) {
        const errData = await brevoRes.json().catch(() => ({}));
        console.error("[Brevo Email Error]", errData);
        return res.status(502).json({
          message: "Unable to send reset email right now. Please try again later.",
        });
      }

      return res.json({
        message: "Password reset link has been sent to your email.",
      });
    }

    // 2. Resend HTTP API (works on Render free tier; requires verified domain for other recipients)
    if (process.env.RESEND_API_KEY) {
      const resendRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "Quizzz-Zone <onboarding@resend.dev>",
          to: [user.email],
          subject: "Password Reset Request - Quizzz-Zone",
          html: emailHtml,
        }),
      });

      if (!resendRes.ok) {
        const errData = await resendRes.json().catch(() => ({}));
        console.error("[Resend Email Error]", errData);
        return res.status(502).json({
          message: "Unable to send reset email right now. Please try again later.",
        });
      }

      return res.json({
        message: "Password reset link has been sent to your email.",
      });
    }

    const smtpUser = process.env.EMAIL_USER || process.env.SMTP_USER || process.env.GMAIL_USER;
    const rawPass = process.env.EMAIL_PASS || process.env.SMTP_PASS || process.env.GMAIL_PASS;
    const smtpPass = rawPass ? rawPass.replace(/\s+/g, "") : "";

    if (smtpUser && smtpPass) {
      const transporter = process.env.SMTP_HOST
        ? nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT) || 587,
            secure: process.env.SMTP_SECURE === "true",
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 10000,
            auth: {
              user: smtpUser,
              pass: smtpPass,
            },
          })
        : nodemailer.createTransport({
            service: "gmail",
            connectionTimeout: 10000,
            greetingTimeout: 10000,
            socketTimeout: 10000,
            auth: {
              user: smtpUser,
              pass: smtpPass,
            },
          });

      await transporter.sendMail({
        from: process.env.EMAIL_FROM || `"Quizzz-Zone" <${smtpUser}>`,
        to: user.email,
        subject: "Password Reset Request - Quizzz-Zone",
        html: emailHtml,
      });

      return res.json({
        message: "Password reset link has been sent to your email.",
      });
    }

    // Fallback when SMTP is not configured in environment variables
    console.log(`[Password Reset] Reset link for ${user.email}: ${resetUrl}`);
    return res.json({
      message: "Password reset link has been sent to your email.",
    });
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res
        .status(400)
        .json({ message: "Invalid or expired password reset token" });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({ message: "Password reset successful! You can now sign in." });
  } catch (error) {
    res.status(500).json({ message: getSafeErrorMessage(error) });
  }
};
