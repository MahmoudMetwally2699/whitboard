const mongoose = require('mongoose');

const WhiteboardSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Whiteboard name is required'],
    trim: true,
    maxlength: [50, 'Name cannot exceed 50 characters']
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  isPublic: {
    type: Boolean,
    default: false
  },
  password: {
    type: String,
    default: ''
  },
  collaborators: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['editor', 'viewer'],
      default: 'editor'
    }
  }],
  canvasState: {
    type: Object,
    default: {}
  },
  history: [{
    timestamp: {
      type: Date,
      default: Date.now
    },
    state: {
      type: Object
    }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastModified: {
    type: Date,
    default: Date.now
  },
  shapes: {
    type: Array,
    default: []
  },
  backgroundColor: {
    type: String,
    default: '#ffffff'
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Create index for searching whiteboards
WhiteboardSchema.index({ name: 'text' });

module.exports = mongoose.model('Whiteboard', WhiteboardSchema);
