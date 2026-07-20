const mongoose = require('mongoose');

const diagramSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    default: 'Untitled Diagram'
  },
  diagramJSON: {
    type: Object,
    required: true
  }
}, {
  timestamps: true
});

const Diagram = mongoose.model('Diagram', diagramSchema);
module.exports = Diagram;
