const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../../models/User');
const emailService = require('../../services/email/email.service');

const hashOTP = (otp) => crypto.createHash('sha256').update(String(otp).trim()).digest('hex');

const generateAccessToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET || 'fallback_jwt_secret',
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m' }
  );
};

const generateRefreshToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_REFRESH_SECRET || 'fallback_jwt_refresh_secret',
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d' }
  );
};

const signup = async (userData) => {
  const { name, email, password } = userData;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error('Email is already registered');
  }

  const hasEmailService = emailService.isEmailConfigured();

  // When email delivery is active, generate a secure 6-digit OTP and store only its SHA-256 hash
  if (hasEmailService) {
    const otp = crypto.randomInt(100000, 1000000).toString();
    const user = await User.create({
      name,
      email,
      password,
      verificationToken: hashOTP(otp)
    });

    let emailSent = false;
    try {
      await emailService.sendWelcomeEmail(user.email, user.name, otp);
      emailSent = true;
    } catch (err) {
      console.warn('Welcome + OTP email could not be sent:', err.message);
    }

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      verified: user.verified,
      emailSent
    };
  }

  // Fallback for local dev / unit tests without email service configured
  const verificationToken = crypto.randomBytes(20).toString('hex');

  const user = await User.create({
    name,
    email,
    password,
    verificationToken
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    verified: user.verified,
    verificationToken
  };
};

const login = async (email, password) => {
  const user = await User.findOne({ email });
  if (!user) {
    throw new Error('Invalid email or password');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new Error('Invalid email or password');
  }

  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Save refresh token to user model
  user.refreshToken = refreshToken;
  await user.save();

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      verified: user.verified
    },
    accessToken,
    refreshToken
  };
};

const logout = async (userId) => {
  const user = await User.findById(userId);
  if (user) {
    user.refreshToken = undefined;
    await user.save();
  }
  return true;
};

const refreshAccessToken = async (token) => {
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'fallback_jwt_refresh_secret');
    const user = await User.findById(decoded.id);

    if (!user || user.refreshToken !== token) {
      throw new Error('Invalid refresh token');
    }

    const newAccessToken = generateAccessToken(user._id);
    return { accessToken: newAccessToken };
  } catch (err) {
    throw new Error('Refresh token verification failed');
  }
};

const verifyEmail = async (token) => {
  const clean = String(token || '').trim();
  const lookupToken = /^\d{6}$/.test(clean) ? hashOTP(clean) : clean;

  const user = await User.findOne({ verificationToken: lookupToken });
  if (!user) {
    throw new Error('Invalid or expired verification code');
  }

  user.verified = true;
  user.verificationToken = undefined;
  await user.save();

  return { success: true, email: user.email };
};

const resendVerificationOTP = async (email) => {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (!emailService.isEmailConfigured()) {
    const err = new Error('Email service is not configured on the server yet.');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new Error('No account found with this email');
  }
  if (user.verified) {
    return { alreadyVerified: true };
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  user.verificationToken = hashOTP(otp);
  await user.save();

  await emailService.sendWelcomeEmail(user.email, user.name, otp);
  return { emailSent: true };
};

const forgotPassword = async (email) => {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const hasEmailService = emailService.isEmailConfigured();

  // Fail clearly in production if no email provider key is configured yet
  if (!hasEmailService && process.env.NODE_ENV === 'production') {
    const err = new Error('Email service is not configured yet. Add BREVO_API_KEY (or RESEND_API_KEY) and EMAIL_FROM in Render Environment Variables.');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    // Do not reveal whether an account exists when real email delivery is active
    if (hasEmailService) {
      return { emailSent: true };
    }
    throw new Error('User not found with this email');
  }

  // Generate secure 6-digit OTP and store only its SHA-256 hash
  const otp = crypto.randomInt(100000, 1000000).toString();
  user.resetPasswordToken = hashOTP(otp);
  user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save();

  if (hasEmailService) {
    try {
      await emailService.sendPasswordResetOTP(user.email, otp, user.name);
      return { emailSent: true };
    } catch (err) {
      // Clean up unused token if email delivery failed
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      throw err;
    }
  }

  // Local development fallback only (when NODE_ENV !== 'production' and no email key set)
  return { emailSent: false, resetToken: otp };
};

const resetPassword = async (token, newPassword) => {
  const cleanCode = String(token || '').trim();
  const hashedCode = hashOTP(cleanCode);

  if (!newPassword || newPassword.length < 6) {
    throw new Error('Password must be at least 6 characters');
  }

  const user = await User.findOne({
    resetPasswordToken: hashedCode,
    resetPasswordExpires: { $gt: Date.now() }
  });

  if (!user) {
    throw new Error('Reset code is invalid or has expired. Please request a new code.');
  }

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.refreshToken = undefined; // force fresh sign-in on all devices
  await user.save();

  return { success: true };
};

const updateProfile = async (userId, updateData) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('User not found');
  }

  if (updateData.name) {
    user.name = updateData.name;
  }

  if (updateData.password) {
    user.password = updateData.password;
  }

  await user.save();

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    verified: user.verified
  };
};

module.exports = {
  signup,
  login,
  logout,
  refreshAccessToken,
  verifyEmail,
  resendVerificationOTP,
  forgotPassword,
  resetPassword,
  updateProfile
};
