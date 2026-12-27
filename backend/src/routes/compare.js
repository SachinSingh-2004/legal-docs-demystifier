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

module.exports = router;
