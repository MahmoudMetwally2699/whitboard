require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const mongoose = require('mongoose');
const socketIo = require('socket.io');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const xss = require('xss-clean');
const rateLimit = require('express-rate-limit');

// Routes
const userRoutes = require('./routes/userRoutes');
const whiteboardRoutes = require('./routes/whiteboardRoutes');

const app = express();
const server = http.createServer(app);

// Apply middlewares
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(xss());

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use('/api', apiLimiter);

// Routes
app.use('/api/users', userRoutes);
app.use('/api/whiteboards', whiteboardRoutes);

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/whiteboard-app')
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('Could not connect to MongoDB', err));

// Socket.io setup
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Track active rooms and users
const activeRooms = new Map();

// Socket.io middleware for authentication
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  if (!token) {
    const guestId = uuidv4();
    socket.user = { id: guestId, username: `Guest-${guestId.slice(0, 4)}`, isGuest: true };
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = { id: decoded.id, username: decoded.username, isGuest: false };
    next();
  } catch (error) {
    const guestId = uuidv4();
    socket.user = { id: guestId, username: `Guest-${guestId.slice(0, 4)}`, isGuest: true };
    next();
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.user.username}`);

  // Join a whiteboard room
  socket.on('join-room', (roomId) => {
    socket.join(roomId);

    // Initialize room if it doesn't exist
    if (!activeRooms.has(roomId)) {
      activeRooms.set(roomId, {
        users: new Map(),
        history: []
      });
    }

    const room = activeRooms.get(roomId);
    room.users.set(socket.id, {
      id: socket.user.id,
      username: socket.user.username,
      isGuest: socket.user.isGuest,
      cursor: { x: 0, y: 0 },
      status: 'active'
    });

    // Send current users to the new user
    socket.emit('room-users', Array.from(room.users.values()));

    // Notify others about the new user
    socket.to(roomId).emit('user-joined', {
      id: socket.user.id,
      username: socket.user.username,
      isGuest: socket.user.isGuest,
      cursor: { x: 0, y: 0 },
      status: 'active'
    });

    // Send drawing history to the new user
    socket.emit('drawing-history', room.history);
  });

  // Handle cursor movement
  socket.on('cursor-move', (roomId, position) => {
    const room = activeRooms.get(roomId);
    if (room && room.users.has(socket.id)) {
      const user = room.users.get(socket.id);
      user.cursor = position;

      // Broadcast cursor position to all users in the room
      socket.to(roomId).emit('cursor-update', {
        id: socket.user.id,
        cursor: position
      });
    }
  });

  // Handle user status change (drawing/idle)
  socket.on('status-change', (roomId, status) => {
    const room = activeRooms.get(roomId);
    if (room && room.users.has(socket.id)) {
      const user = room.users.get(socket.id);
      user.status = status;

      // Broadcast status change to all users in the room
      socket.to(roomId).emit('user-status-update', {
        id: socket.user.id,
        status: status
      });
    }
  });

  // Handle drawing events
  socket.on('draw', (roomId, drawData) => {
    const room = activeRooms.get(roomId);
    if (room) {
      // Add to history
      room.history.push({
        ...drawData,
        userId: socket.user.id,
        username: socket.user.username,
        timestamp: Date.now()
      });

      // Broadcast to others in the room
      socket.to(roomId).emit('draw-update', {
        ...drawData,
        userId: socket.user.id,
        username: socket.user.username
      });
    }
  });

  // Handle chat messages
  socket.on('chat-message', (roomId, message) => {
    // Broadcast chat message to the room
    io.to(roomId).emit('chat-update', {
      userId: socket.user.id,
      username: socket.user.username,
      isGuest: socket.user.isGuest,
      text: message,
      timestamp: Date.now()
    });
  });

  // Handle canvas clear
  socket.on('clear-canvas', (roomId) => {
    const room = activeRooms.get(roomId);
    if (room) {
      room.history = [];
      socket.to(roomId).emit('canvas-cleared');
    }
  });

  // Handle user disconnection
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.username}`);

    // Remove user from all rooms they were part of
    activeRooms.forEach((room, roomId) => {
      if (room.users.has(socket.id)) {
        room.users.delete(socket.id);

        // Notify others that user left
        socket.to(roomId).emit('user-left', socket.user.id);

        // Clean up empty rooms
        if (room.users.size === 0) {
          activeRooms.delete(roomId);
        }
      }
    });
  });
});

// Start server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
