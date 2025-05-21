const Whiteboard = require('../models/Whiteboard');
const { v4: uuidv4 } = require('uuid');

// Create a new whiteboard
exports.createWhiteboard = async (req, res) => {
  try {
    const { name, isPublic, password } = req.body;

    const whiteboard = await Whiteboard.create({
      name,
      owner: req.user.id,
      isPublic,
      password: password || '',
      canvasState: {},
      history: []
    });

    res.status(201).json({
      success: true,
      whiteboard
    });
  } catch (error) {
    console.error('Create whiteboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Get all whiteboards for current user
exports.getMyWhiteboards = async (req, res) => {
  try {
    const whiteboards = await Whiteboard.find({
      $or: [
        { owner: req.user.id },
        { 'collaborators.user': req.user.id }
      ]
    }).sort({ lastModified: -1 });

    res.status(200).json({
      success: true,
      count: whiteboards.length,
      whiteboards
    });
  } catch (error) {
    console.error('Get whiteboards error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Get single whiteboard by ID
exports.getWhiteboard = async (req, res) => {
  try {
    const whiteboard = await Whiteboard.findById(req.params.id)
      .populate('owner', 'username avatar')
      .populate('collaborators.user', 'username avatar');

    if (!whiteboard) {
      return res.status(404).json({
        success: false,
        message: 'Whiteboard not found'
      });
    }

    // Check if user has access to this whiteboard
    const isOwner = whiteboard.owner._id.toString() === req.user.id;
    const isCollaborator = whiteboard.collaborators.some(
      collab => collab.user._id.toString() === req.user.id
    );

    if (!isOwner && !isCollaborator && !whiteboard.isPublic) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // If whiteboard has password and user is not owner or collaborator
    if (whiteboard.password && !isOwner && !isCollaborator) {
      const { password } = req.body;

      if (!password || password !== whiteboard.password) {
        return res.status(401).json({
          success: false,
          message: 'Password required',
          passwordRequired: true
        });
      }
    }

    res.status(200).json({
      success: true,
      whiteboard,
      userRole: isOwner ? 'owner' : isCollaborator ?
        whiteboard.collaborators.find(
          collab => collab.user._id.toString() === req.user.id
        ).role : 'viewer'
    });
  } catch (error) {
    console.error('Get whiteboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Update whiteboard
exports.updateWhiteboard = async (req, res) => {
  try {
    const { name, isPublic, password, canvasState } = req.body;

    let whiteboard = await Whiteboard.findById(req.params.id);

    if (!whiteboard) {
      return res.status(404).json({
        success: false,
        message: 'Whiteboard not found'
      });
    }

    // Check ownership
    if (whiteboard.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this whiteboard'
      });
    }

    // Build update object
    const updateFields = { lastModified: Date.now() };
    if (name) updateFields.name = name;
    if (typeof isPublic !== 'undefined') updateFields.isPublic = isPublic;
    if (typeof password !== 'undefined') updateFields.password = password;
    if (canvasState) {
      updateFields.canvasState = canvasState;

      // Add to history (keeping only last 10 versions)
      whiteboard.history.push({
        timestamp: Date.now(),
        state: canvasState
      });

      if (whiteboard.history.length > 10) {
        whiteboard.history.shift();
      }

      updateFields.history = whiteboard.history;
    }

    // Update whiteboard
    whiteboard = await Whiteboard.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      whiteboard
    });
  } catch (error) {
    console.error('Update whiteboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Add collaborator to whiteboard
exports.addCollaborator = async (req, res) => {
  try {
    const { userId, role } = req.body;

    const whiteboard = await Whiteboard.findById(req.params.id);

    if (!whiteboard) {
      return res.status(404).json({
        success: false,
        message: 'Whiteboard not found'
      });
    }

    // Check ownership
    if (whiteboard.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this whiteboard'
      });
    }

    // Check if user is already a collaborator
    const existingCollaborator = whiteboard.collaborators.find(
      collab => collab.user.toString() === userId
    );

    if (existingCollaborator) {
      // Update role if different
      if (existingCollaborator.role !== role) {
        existingCollaborator.role = role;
        await whiteboard.save();
      }
    } else {
      // Add new collaborator
      whiteboard.collaborators.push({
        user: userId,
        role
      });

      await whiteboard.save();
    }

    res.status(200).json({
      success: true,
      whiteboard
    });
  } catch (error) {
    console.error('Add collaborator error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Remove collaborator from whiteboard
exports.removeCollaborator = async (req, res) => {
  try {
    const whiteboard = await Whiteboard.findById(req.params.id);

    if (!whiteboard) {
      return res.status(404).json({
        success: false,
        message: 'Whiteboard not found'
      });
    }

    // Check ownership
    if (whiteboard.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this whiteboard'
      });
    }

    // Remove collaborator
    whiteboard.collaborators = whiteboard.collaborators.filter(
      collab => collab.user.toString() !== req.params.userId
    );

    await whiteboard.save();

    res.status(200).json({
      success: true,
      whiteboard
    });
  } catch (error) {
    console.error('Remove collaborator error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// Delete whiteboard
exports.deleteWhiteboard = async (req, res) => {
  try {
    const whiteboard = await Whiteboard.findById(req.params.id);

    if (!whiteboard) {
      return res.status(404).json({
        success: false,
        message: 'Whiteboard not found'
      });
    }

    // Check ownership
    if (whiteboard.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this whiteboard'
      });
    }

    await whiteboard.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Whiteboard deleted'
    });
  } catch (error) {
    console.error('Delete whiteboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};
