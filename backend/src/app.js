const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const diagramRoutes = require('./routes/diagrams');

const app = express();

// Middleware
app.use(cors({
    origin: [
        "http://localhost:3000",
        "https://cms-brown-theta.vercel.app",
        process.env.FRONTEND_URL
    ].filter(Boolean),
    credentials: true
}));
app.use(express.json());

// Routes
app.use('/auth', authRoutes);
app.use('/diagrams', diagramRoutes);

// Health check endpoint
app.get('/', (req, res) => {
    res.json({ status: 'ok', service: 'AI Diagram Generator API' });
});

module.exports = app;
