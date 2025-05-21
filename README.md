# Real-Time Collaborative Whiteboard

A feature-rich collaborative whiteboard application with real-time drawing, room sharing, and user authentication.

## Features

### Core Features
- **Drawing Tools**: Pencil, shapes, text boxes, eraser
- **Color and Style Controls**: Color picker, opacity, line thickness
- **Canvas Interaction**: Pan/zoom, grid, responsive design
- **Real-Time Collaboration**: Live cursors, room sharing
- **User Authentication**: JWT-based auth, guest mode
- **File Handling**: Export as PNG, auto-save
- **UI/UX**: Responsive toolbar, keyboard shortcuts

### Advanced Features
- **Enhanced Collaboration**: Real-time chat
- **Canvas Features**: Selection, dragging
- **User Presence**: Status indicators (drawing/idle)

## Tech Stack

- **Frontend**: React, Konva.js, Socket.io client, Tailwind CSS
- **Backend**: Node.js, Express, Socket.io, MongoDB
- **Authentication**: JWT
- **Real-time**: Socket.io

## Getting Started

### Prerequisites

- Node.js >= 14.x
- MongoDB (local or Atlas)

### Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd whiteboard-app
   ```

2. Install backend dependencies:
   ```
   cd backend
   npm install
   ```

3. Install frontend dependencies:
   ```
   cd ../frontend
   npm install
   ```

4. Configure environment variables:
   - Create a `.env` file in the backend directory
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/whiteboard-app
   JWT_SECRET=your-secret-key
   FRONTEND_URL=http://localhost:3000
   ```

### Running the Application

1. Start the backend server:
   ```
   cd backend
   npm run dev
   ```

2. Start the frontend development server:
   ```
   cd frontend
   npm start
   ```

3. Open http://localhost:3000 in your browser

## Usage

1. Register for an account or continue as a guest
2. Create a new whiteboard or join an existing one
3. Use the toolbar to select different drawing tools
4. Share the whiteboard URL to collaborate in real-time

## Keyboard Shortcuts

- **P**: Pencil tool
- **L**: Line tool
- **R**: Rectangle tool
- **C**: Circle tool
- **A**: Arrow tool
- **T**: Text tool
- **E**: Eraser tool
- **S**: Select tool
- **G**: Toggle grid
- **Ctrl+Z**: Undo
- **Ctrl+Y**: Redo
