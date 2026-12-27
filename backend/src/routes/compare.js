const express = require('express');
const { protect } = require('../modules/auth/auth.middleware');
const Document = require('../models/Document');
const aiService = require('../services/ai/ai.service');
const logger = require('../config/logger');

const router = express.Router();

/**
 * POST /api/compare
 * Side-by-side AI comparison of any two uploaded documents owned by the user.
 */
router.post('/', protect, async (req, res) => {
  try {
    const { docAId, docBId, focus } = req.body || {};
    if (!docAId || !docBId) {
      return res.status(400).json({ error: 'Please select two documents to compare.' });
    }
    if (docAId === docBId) {
      return res.status(400).json({ error: 'Please select two different documents.' });
    }

    const [docA, docB] = await Promise.all([
      Document.findById(docAId),
      Document.findById(docBId)
    ]);

    if (!docA || docA.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Document A not found or access denied.' });
    }
    if (!docB || docB.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Document B not found or access denied.' });
    }
    if (!docA.extractedText || !docB.extractedText) {
      return res.status(400).json({
        error: 'Both documents must have extracted text. Re-upload any older document if needed.'
      });
    }

    const result = await aiService.compareDocuments(
      docA.extractedText,
      docA.fileName,
      docB.extractedText,
      docB.fileName,
      (focus || '').trim()
    );

    res.json({
      success: true,
      docA: { id: docA._id, fileName: docA.fileName, documentType: docA.documentType },
      docB: { id: docB._id, fileName: docB.fileName, documentType: docB.documentType },
      comparison: result
    });
  } catch (err) {
    logger.error(`Compare route error: ${err.message}`);
    res.status(500).json({ error: err.message || 'Document comparison failed.' });
  }
});

/**
 * POST /api/compare/followup
 * Ask further follow-up questions grounded in BOTH compared documents.
 */
router.post('/followup', protect, async (req, res) => {
  try {
    const { docAId, docBId, question, comparisonSummary, history } = req.body || {};
    if (!docAId || !docBId) {
      return res.status(400).json({ error: 'Both documents are required for a follow-up question.' });
    }
    if (!question || !String(question).trim()) {
      return res.status(400).json({ error: 'Please type a follow-up question.' });
    }

    const [docA, docB] = await Promise.all([
      Document.findById(docAId),
      Document.findById(docBId)
    ]);

    if (!docA || docA.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Document A not found or access denied.' });
    }
    if (!docB || docB.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Document B not found or access denied.' });
    }
    if (!docA.extractedText || !docB.extractedText) {
      return res.status(400).json({ error: 'Both documents must contain extracted text.' });
    }

    const answer = await aiService.chatAboutComparison(
      String(question).trim().slice(0, 1500),
      docA.extractedText,
      docA.fileName,
      docB.extractedText,
      docB.fileName,
      String(comparisonSummary || '').slice(0, 1200),
      Array.isArray(history) ? history.slice(-6) : []
    );

    res.json({
      success: true,
      answer
    });
  } catch (err) {
    logger.error(`Compare follow-up route error: ${err.message}`);
    res.status(500).json({ error: err.message || 'Follow-up answer failed.' });
  }
});

module.exports = router;
