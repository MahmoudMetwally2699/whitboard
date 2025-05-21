const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createWhiteboard,
  getMyWhiteboards,
  getWhiteboard,
  updateWhiteboard,
  addCollaborator,
  removeCollaborator,
  deleteWhiteboard
} = require('../controllers/whiteboardController');

// Protected routes
router.route('/')
  .post(protect, createWhiteboard)
  .get(protect, getMyWhiteboards);

router.route('/:id')
  .get(protect, getWhiteboard)
  .put(protect, updateWhiteboard)
  .delete(protect, deleteWhiteboard);

router.post('/:id/collaborators', protect, addCollaborator);
router.delete('/:id/collaborators/:userId', protect, removeCollaborator);

module.exports = router;
