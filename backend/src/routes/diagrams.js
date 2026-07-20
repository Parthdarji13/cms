const express = require('express');
const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai');
const auth = require('../middleware/auth');
const Diagram = require('../models/Diagram');
const router = express.Router();

// Initialize Gemini
// We'll lazy initialize it during the route to ensure process.env.GEMINI_API_KEY is loaded
const getGeminiModel = () => {
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY.includes('your_gemini')) {
        throw new Error('Valid Gemini API Key is missing in environment variables.');
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    // Use an appropriate version of gemini. The schema parameter ensures structured output
    return genAI.getGenerativeModel({
        model: "gemini-3.1-flash-lite-preview",
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: SchemaType.OBJECT,
                properties: {
                    nodes: {
                        type: SchemaType.ARRAY,
                        items: {
                            type: SchemaType.OBJECT,
                            properties: {
                                id: { type: SchemaType.STRING, description: "Unique identifier for the node, e.g., '1', '2'" },
                                type: { type: SchemaType.STRING, description: "Optional node type: 'default', 'input', or 'output'" },
                                position: {
                                    type: SchemaType.OBJECT,
                                    properties: {
                                        x: { type: SchemaType.NUMBER },
                                        y: { type: SchemaType.NUMBER }
                                    },
                                    required: ["x", "y"]
                                },
                                data: {
                                    type: SchemaType.OBJECT,
                                    properties: {
                                        label: { type: SchemaType.STRING, description: "The text to display inside the node" }
                                    },
                                    required: ["label"]
                                }
                            },
                            required: ["id", "position", "data"]
                        }
                    },
                    edges: {
                        type: SchemaType.ARRAY,
                        items: {
                            type: SchemaType.OBJECT,
                            properties: {
                                id: { type: SchemaType.STRING, description: "Unique identifier for the edge, e.g., 'e1'" },
                                source: { type: SchemaType.STRING, description: "The id of the node where the edge starts" },
                                target: { type: SchemaType.STRING, description: "The id of the node where the edge ends" },
                                label: { type: SchemaType.STRING, description: "Optional text label to display on the edge" },
                                animated: { type: SchemaType.BOOLEAN, description: "Whether the edge should have an animation" }
                            },
                            required: ["id", "source", "target"]
                        }
                    }
                },
                required: ["nodes", "edges"]
            }
        }
    });
};


// Generate Diagram Endpoint
// Does not strictly require auth (for guest mode support)
router.post('/generate-diagram', async (req, res) => {
    console.log('[API] /generate-diagram hit with body:', req.body);
    try {
        const { prompt } = req.body;
        
        if (!prompt) {
            console.log('[API] /generate-diagram missing prompt');
            return res.status(400).json({ error: 'Prompt is required.' });
        }

        try {
            console.log('[API] Getting Gemini Model instance...');
            const model = getGeminiModel();
            
            const systemInstruction = `You are an expert system architecture and flowchart diagram generation AI.
Convert the user's description into a clean React Flow diagram as structured JSON.

Return format:
{
  "nodes": [{ "id": "1", "data": { "label": "User Browser" }, "position": { "x": 100, "y": 100 } }],
  "edges": [{ "id": "e1-2", "source": "1", "target": "2", "animated": true }]
}

Design & Layout Guidelines:
- Arrange nodes in a logical left-to-right (horizontal offset +250px) or top-to-bottom (vertical offset +150px) flow.
- Ensure node positions never overlap. Keep minimal 200px gap on X and 120px gap on Y.
- Every edge MUST connect valid node IDs.
- Mark active data flow connections with animated: true for enhanced visual clarity.
- Keep node labels descriptive, concise, and formatted clearly (e.g. "API Gateway (Express)", "Database (MongoDB)", "Cache (Redis)").

User description: ${prompt}`;

            console.log('[API] Sending request to Gemini...');
            const result = await model.generateContent(systemInstruction);
            console.log('[API] Received response from Gemini. Extracting text...');
            const responseText = result.response.text();
            console.log('[API] Raw Gemini Response:', responseText);
            
            // The response should be pure JSON due to the responseSchema configured above
            console.log('[API] Parsing JSON...');
            const diagramJSON = JSON.parse(responseText);
            console.log('[API] JSON parsed cleanly. Sending map output.');
            
            res.json(diagramJSON);
        } catch (genError) {
            console.error('[API] Gemini Generation Error Full Object:', genError);
            console.error('[API] Gemini Generation Error Message:', genError.message);
            console.error('[API] Gemini Status / Details:', genError.status, genError.statusText, genError.errorDetails);
            res.status(500).json({ error: 'Failed to generate diagram from AI.', details: genError.message, stack: genError.stack });
        }

    } catch (error) {
        console.error('[API] General Error in /generate-diagram:', error);
        res.status(500).json({ error: 'Internal server error', details: error.message });
    }
});


// -------------------------------------------------------------------
// Protected CRUD Routes for Diagrams
// All routes below require authentication
// -------------------------------------------------------------------

// Create/Save a Diagram
router.post('/', auth, async (req, res) => {
    try {
        const { title, diagramJSON } = req.body;
        
        const diagram = new Diagram({
            userId: req.user._id,
            title: title || 'Untitled Diagram',
            diagramJSON
        });

        await diagram.save();
        res.status(201).json(diagram);
    } catch (error) {
        res.status(500).json({ error: 'Failed to save diagram.' });
    }
});

// Get all user's diagrams
router.get('/', auth, async (req, res) => {
    try {
        const diagrams = await Diagram.find({ userId: req.user._id }).sort({ updatedAt: -1 });
        res.json(diagrams);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch diagrams.' });
    }
});

// Get a single diagram
router.get('/:id', auth, async (req, res) => {
    try {
        const diagram = await Diagram.findOne({ _id: req.params.id, userId: req.user._id });
        if (!diagram) {
            return res.status(404).json({ error: 'Diagram not found.' });
        }
        res.json(diagram);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch diagram.' });
    }
});

// Update a diagram
router.put('/:id', auth, async (req, res) => {
    try {
        const updates = Object.keys(req.body);
        const allowedUpdates = ['title', 'diagramJSON'];
        const isValidOperation = updates.every(update => allowedUpdates.includes(update));

        if (!isValidOperation) {
            return res.status(400).json({ error: 'Invalid updates!' });
        }

        const diagram = await Diagram.findOne({ _id: req.params.id, userId: req.user._id });
        
        if (!diagram) {
            return res.status(404).json({ error: 'Diagram not found.' });
        }

        updates.forEach(update => diagram[update] = req.body[update]);
        await diagram.save();
        
        res.json(diagram);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update diagram.' });
    }
});

// Delete a diagram
router.delete('/:id', auth, async (req, res) => {
    try {
        const diagram = await Diagram.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
        
        if (!diagram) {
            return res.status(404).json({ error: 'Diagram not found.' });
        }
        
        res.json({ message: 'Diagram deleted successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete diagram.' });
    }
});


module.exports = router;
