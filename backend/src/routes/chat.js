// Global chat router
const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');
const { protect } = require('../modules/auth/auth.middleware');
const Document = require('../models/Document');
const Chat = require('../models/Chat');

const retrievalService = require('../services/rag/retrieval.service');
const parserService = require('../services/file/parser.service');
const aiService = require('../services/ai/ai.service');
const logger = require('../config/logger');

const router = express.Router();

// Multer temp storage for optional file attachments inside AI chat
const chatUpload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 10) * 1024 * 1024 }
});

/**
 * Supports both JSON ({ question }) and multipart/form-data (question + optional attachment file).
 */
const handleOptionalUpload = (req, res, next) => {
  const contentType = req.headers['content-type'] || '';
  if (contentType.includes('multipart/form-data')) {
    return chatUpload.single('attachment')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: `Attachment upload error: ${err.message}` });
      }
      next();
    });
  }
  return next();
};

/**
 * @swagger
 * /api/chat/:documentId:
 *   post:
 *     summary: Chat about a legal document using RAG pipeline context (with optional file attachment)
 *     security:
 *       - bearerAuth: []
 */
router.post('/:documentId', protect, handleOptionalUpload, async (req, res) => {
  const attachedFile = req.file || null;
  try {
    const { documentId } = req.params;
    const rawQuestion = (req.body && req.body.question) || '';
    const question = rawQuestion.trim() || (attachedFile ? `Analyze and compare the attached file "${attachedFile.originalname}" with this document.` : '');

    if (!question) {
      return res.status(400).json({ error: 'Question or file attachment is required' });
    }

    // 1. Verify document ownership and fetch existing chat session in parallel
    const [document, existingChat] = await Promise.all([
      Document.findById(documentId),
      Chat.findOne({ documentId, userId: req.user.id })
    ]);

    if (!document || document.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Document not found or access denied' });
    }

    // 2. If user attached an extra file (JD, addendum, image, PDF, DOCX, TXT), extract its text
    let attachedText = '';
    let attachmentName = null;
    if (attachedFile) {
      parserService.validateFile(attachedFile);
      attachmentName = path.basename(attachedFile.originalname);
      logger.info(`Parsing chat attachment: ${attachmentName}`);
      attachedText = await parserService.extractText(attachedFile.path, attachmentName);
    }

    let chatSession = existingChat;
    if (!chatSession) {
      chatSession = await Chat.create({
        documentId,
        userId: req.user.id,
        messages: []
      });
    }

    const history = chatSession.messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // 3. Get primary document text context
    let chatContextText = '';
    let citations = [];

    if (document && document.extractedText) {
      chatContextText = document.extractedText;
      const snippet = aiService.extractRelevantSnippets(question, document.extractedText, 220);
      citations = [{
        pageNumber: 1,
        text: snippet,
        chunkId: 'full_text'
      }];
    } else {
      logger.info(`Extracted text missing. Falling back to RAG retrieval for Doc: ${documentId}`);
      const relevantChunks = await retrievalService.retrieveContext(documentId, question, 6);
      chatContextText = relevantChunks.map(c => c.text).join('\n\n');
      citations = relevantChunks.map(chunk => ({
        pageNumber: chunk.pageNumber,
        text: chunk.text.slice(0, 220) + (chunk.text.length > 220 ? '...' : ''),
        chunkId: chunk.chunkId
      }));
    }

    // Combine attached file text cleanly for comparison / follow-up Q&A
    if (attachedText) {
      const clippedAttached = attachedText.slice(0, 6000);
      chatContextText = `${chatContextText.slice(0, 9000)}\n\n--- ATTACHED FILE: ${attachmentName} ---\n${clippedAttached}`;
      citations.push({
        pageNumber: 1,
        text: `[Attached: ${attachmentName}] ${clippedAttached.slice(0, 180)}${clippedAttached.length > 180 ? '...' : ''}`,
        chunkId: 'chat_attachment'
      });
    }

    // 4. Generate chatbot response
    const answer = await aiService.chatAboutDocument(
      question,
      chatContextText,
      history,
      attachmentName ? `${document.fileName} + ${attachmentName}` : (document.fileName || 'uploaded document')
    );

    // 5. Save message exchange in MongoDB
    chatSession.messages.push({
      role: 'user',
      content: question,
      attachmentName
    });
    chatSession.messages.push({
      role: 'assistant',
      content: answer,
      citations
    });
    await chatSession.save();

    res.json({
      success: true,
      answer,
      citations,
      attachmentName,
      chatSession
    });

  } catch (err) {
    logger.error(`Error in chat route: ${err.message}`);
    res.status(500).json({ error: err.message || 'Chat processing failure' });
  } finally {
    // Always remove temp attachment file from disk
    if (attachedFile && attachedFile.path) {
      fs.unlink(attachedFile.path, () => {});
    }
  }
});

/**
 * @swagger
 * /api/chat/:documentId:
 *   get:
 *     summary: Retrieve chat history for a document
 *     security:
 *       - bearerAuth: []
 */
router.get('/:documentId', protect, async (req, res) => {
  try {
    const { documentId } = req.params;

    const document = await Document.findById(documentId);
    if (!document || document.userId.toString() !== req.user.id) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const chatSession = await Chat.findOne({ documentId, userId: req.user.id });
    res.json({
      success: true,
      chatSession: chatSession || { messages: [] }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
