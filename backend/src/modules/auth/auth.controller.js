const authService = require('./auth.service');

const isDatabaseError = (err) => {
  const msg = (err && err.message) || '';
  return (
    err?.name === 'MongooseError' ||
    err?.name === 'MongoNetworkError' ||
    err?.name === 'MongoServerSelectionError' ||
    msg.includes('buffering timed out') ||
    msg.includes('ECONNREFUSED')
  );
};

const handleError = (res, err, fallbackStatus = 400) => {
  if (isDatabaseError(err)) {
    return res.status(503).json({
      error: 'Database is waking up or temporarily unavailable. Please wait a few seconds and try again.',
      code: 'DB_UNAVAILABLE'
    });
  }
  if (err?.code === 'EMAIL_NOT_CONFIGURED') {
    return res.status(503).json({
      error: err.message,
      code: 'EMAIL_NOT_CONFIGURED'
    });
  }
  return res.status(fallbackStatus).json({ error: err.message });
};

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    const result = await authService.signup({ name, email, password });
    res.status(201).json({ success: true, user: result, emailSent: !!result.emailSent });
  } catch (err) {
    handleError(res, err, 400);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const result = await authService.login(email, password);
    res.json({ success: true, ...result });
  } catch (err) {
    handleError(res, err, 400);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user.id);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    handleError(res, err, 500);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }
    const result = await authService.refreshAccessToken(refreshToken);
    res.json({ success: true, ...result });
  } catch (err) {
    handleError(res, err, 401);
  }
};

const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(400).json({ error: 'Verification token is required' });
    }
    const result = await authService.verifyEmail(token);
    res.json({ success: true, message: 'Email verified successfully', data: result });
  } catch (err) {
    handleError(res, err, 400);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    const result = await authService.forgotPassword(email);
    res.json({
      success: true,
      emailSent: !!result.emailSent,
      message: result.emailSent
        ? 'If that email is registered, a 6-digit verification code has been sent to your inbox.'
        : 'Development reset code generated.',
      ...(result.resetToken ? { token: result.resetToken } : {})
    });
  } catch (err) {
    handleError(res, err, 400);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ error: 'Token and password are required' });
    }
    const result = await authService.resetPassword(token, password);
    res.json({ success: true, message: 'Password reset successful' });
  } catch (err) {
    handleError(res, err, 400);
  }
};

const getProfile = async (req, res, next) => {
  try {
    res.json({ success: true, user: req.user });
  } catch (err) {
    handleError(res, err, 500);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, password } = req.body;
    const result = await authService.updateProfile(req.user.id, { name, password });
    res.json({ success: true, user: result, message: 'Profile updated successfully' });
  } catch (err) {
    handleError(res, err, 400);
  }
};

const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    const result = await authService.resendVerificationOTP(email);
    res.json({
      success: true,
      ...result,
      message: result.alreadyVerified
        ? 'Your email is already verified. You can sign in now.'
        : 'A new 6-digit verification OTP has been sent to your email.'
    });
  } catch (err) {
    handleError(res, err, 400);
  }
};

module.exports = {
  register,
  login,
  logout,
  refresh,
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile
};
