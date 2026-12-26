const express = require('express');
const rateLimit = require('express-rate-limit');
const emailService = require('../services/email/email.service');
const logger = require('../config/logger');

const router = express.Router();

const supportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many support requests. Please wait a few minutes and try again.' }
});

router.post('/', supportLimiter, async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim();
    const topic = String(req.body.topic || 'General Question').trim();
    const message = String(req.body.message || '').trim();

    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Name, email, and message are required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: 'Please provide a brief description (at least 10 characters).' });
    }
    if (message.length > 3000) {
      return res.status(400).json({ error: 'Message is too long (maximum 3000 characters).' });
    }

    await emailService.sendSupportQuery({ name, email, topic, message });
    logger.info(`Support query sent from ${email} (Topic: ${topic})`);

    res.json({
      success: true,
      message: 'Your message has been sent to our support team! We will reply to your email soon.'
    });
  } catch (err) {
    logger.error(`Support email error: ${err.message}`);
    const status = err.code === 'EMAIL_NOT_CONFIGURED' ? 503 : 500;
    res.status(status).json({
      error: err.code === 'EMAIL_NOT_CONFIGURED'
        ? 'Support email service is not configured right now. Please email us directly at legaldocsdemystifier@gmail.com.'
        : 'Could not send your message right now. Please try again or email legaldocsdemystifier@gmail.com directly.'
    });
  }
});

module.exports = router;
