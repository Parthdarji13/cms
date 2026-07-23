const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const app = require('./app');

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ai-diagram-generator';

const startServer = async () => {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB at:', MONGODB_URI.replace(/:([^:@]+)@/, ':****@'));

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
