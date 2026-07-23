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
                                id: { type: SchemaType.STRING, description: "Unique node id e.g. '1', '2'" },
                                type: { type: SchemaType.STRING, description: "Node type e.g. 'customNode'" },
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
                                        label: { type: SchemaType.STRING, description: "Short title or name of component e.g. 'API Gateway (Kong)'" },
                                        description: { type: SchemaType.STRING, description: "Explanatory subtext e.g. 'Routes traffic, rate-limits & validates JWT tokens'" },
                                        category: { type: SchemaType.STRING, description: "One of: 'client', 'server', 'database', 'cloud', 'auth', 'process', 'decision'" }
                                    },
                                    required: ["label", "description", "category"]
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
                                id: { type: SchemaType.STRING, description: "Unique edge id e.g. 'e1-2'" },
                                source: { type: SchemaType.STRING, description: "Source node id" },
                                target: { type: SchemaType.STRING, description: "Target node id" },
                                label: { type: SchemaType.STRING, description: "Connection description e.g. 'HTTPS POST /api', 'Async Event', 'SQL Query'" },
                                animated: { type: SchemaType.BOOLEAN, description: "True for active/dynamic data flow" }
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

// Helper function to refine layout spacing and prevent overlap based on graph topology
function refineNodeLayout(nodes, edges = []) {
    if (!nodes || !Array.isArray(nodes) || nodes.length === 0) return nodes;

    const inDegree = {};
    const adjList = {};
    const nodeMap = {};

    nodes.forEach(node => {
        inDegree[node.id] = 0;
        adjList[node.id] = [];
        nodeMap[node.id] = node;
    });

    if (Array.isArray(edges)) {
        edges.forEach(edge => {
            if (edge.source && edge.target && inDegree[edge.target] !== undefined) {
                inDegree[edge.target] = (inDegree[edge.target] || 0) + 1;
                if (adjList[edge.source]) {
                    adjList[edge.source].push(edge.target);
                }
            }
        });
    }

    // Determine topological levels (columns)
    const levelMap = {};
    const queue = [];

    // Nodes with 0 in-degree start at Level 0
    nodes.forEach(node => {
        if (inDegree[node.id] === 0) {
            levelMap[node.id] = 0;
            queue.push(node.id);
        }
    });

    // If graph has cycles or disconnected nodes, assign remaining to Level 0
    if (queue.length === 0) {
        nodes.forEach(node => {
            levelMap[node.id] = 0;
            queue.push(node.id);
        });
    }

    // BFS level assignment
    const visitCount = {};
    while (queue.length > 0) {
        const currId = queue.shift();
        const currLevel = levelMap[currId] || 0;

        const neighbors = adjList[currId] || [];
        neighbors.forEach(neighborId => {
            const nextLevel = currLevel + 1;
            // Prevent cycles: if nextLevel exceeds total number of nodes, it's a loop. Stop traversing.
            if (nextLevel > nodes.length) {
                return;
            }
            if (levelMap[neighborId] === undefined || levelMap[neighborId] < nextLevel) {
                levelMap[neighborId] = nextLevel;
                visitCount[neighborId] = (visitCount[neighborId] || 0) + 1;
                if (visitCount[neighborId] <= nodes.length) {
                    queue.push(neighborId);
                }
            }
        });
    }

    // Group nodes by assigned level
    const levelGroups = {};
    nodes.forEach(node => {
        const lvl = levelMap[node.id] !== undefined ? levelMap[node.id] : 0;
        if (!levelGroups[lvl]) {
            levelGroups[lvl] = [];
        }
        levelGroups[lvl].push(node);
    });

    const colWidth = 350;
    const rowHeight = 180;
    const resultNodes = [];

    Object.keys(levelGroups).sort((a, b) => Number(a) - Number(b)).forEach(lvlStr => {
        const lvl = Number(lvlStr);
        const group = levelGroups[lvl];
        
        // Calculate vertical centering offset
        const totalHeight = group.length * rowHeight;
        const startY = Math.max(100, 300 - (totalHeight / 2));

        group.forEach((node, index) => {
            const posX = 100 + (lvl * colWidth);
            const posY = startY + (index * rowHeight);

            resultNodes.push({
                ...node,
                position: { x: posX, y: posY }
            });
        });
    });

    return resultNodes;
}

// Helper to generate a specific diagram type
async function generateDiagramType(model, diagramType, prompt) {
    let systemInstruction = '';

    if (diagramType === 'flowchart') {
        systemInstruction = `You are a Flowchart Diagram Generator AI.
Convert the user prompt into a structured Flowchart diagram JSON matching standard flowchart conventions.

Flowchart Requirements:
1. Include standard flowchart shapes:
   - START node -> category: 'start' (label: 'START', description: 'Process start point')
   - DECISION node -> category: 'decision' (label: e.g. 'Validate Input?', 'Check Stock?')
   - PROCESS nodes -> category: 'process' (label: e.g. 'Process Order', 'Send Notification')
   - ACTION node -> category: 'action' (label: e.g. 'Submit Form', 'Redirect User')
   - STOP node -> category: 'stop' (label: 'STOP', description: 'End of process')
2. Connect all edges with clear labels ("Yes", "No", "Proceed", "On Complete").

User Prompt: ${prompt}`;
    } else if (diagramType === 'datapipeline') {
        systemInstruction = `You are a Data Engineering Pipeline Diagram AI.
Convert the user prompt into a structured Data Flow & ELT Pipeline diagram JSON.

Data Pipeline Requirements:
1. Model the complete end-to-end data lifecycle:
   - Data Sources -> category: 'database' or 'cloud' (e.g. 'SQL RDBMS', 'NoSQL DBMS', 'SaaS Apps', 'Log Files')
   - Data Warehouse / Transform -> category: 'server' or 'cloud' (e.g. 'Snowflake Data Warehouse', 'Spark ETL')
   - Analytics / Consumer -> category: 'client' or 'cloud' (e.g. 'Analytics Dashboard', 'ML Model')
2. For EVERY edge, provide stage label:
   - Edge from Data Sources -> Warehouse: label 'EXTRACT' or 'LOAD', animated: true
   - Edge inside Warehouse -> Analytics: label 'ANALYZE' or 'TRANSFORM', animated: true

User Prompt: ${prompt}`;
    } else {
        // Architecture
        systemInstruction = `You are a System Architecture Diagram AI.
Convert the user prompt into a structured System Architecture diagram JSON.

Architecture Guidelines:
1. Model key cloud & application components:
   - Client Apps (Web/Mobile) -> category: 'client'
   - Identity / Auth Service -> category: 'auth'
   - API Gateway / Nginx -> category: 'cloud' or 'server'
   - Backend Microservices / Containers -> category: 'server'
   - Database (MongoDB / PostgreSQL) -> category: 'database'
2. Every node MUST have:
   - "label": Short title (e.g. "ASP.NET WEB API", "POSTGRESQL DB", "NGINX GATEWAY")
   - "description": Component role (e.g. "Docker Container / Microservice", "Primary Relational DB")
   - "category": 'client' | 'server' | 'database' | 'cloud' | 'auth'
3. Every edge MUST have descriptive connection label (e.g. "HTTPS / JSON", "TLS SQL Query", "JWT Auth").

User Prompt: ${prompt}`;
    }

    const result = await model.generateContent(systemInstruction);
    const responseText = result.response.text();
    const diagramJSON = JSON.parse(responseText);
    
    if (diagramJSON.nodes) {
        diagramJSON.nodes = refineNodeLayout(diagramJSON.nodes, diagramJSON.edges || []);
    }
    
    return diagramJSON;
}

// Generate Diagram Endpoint (Generates ALL 3 Diagrams simultaneously!)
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
            
            console.log('[API] Generating all 3 diagram types concurrently with Promise.all...');
            const [architecture, flowchart, datapipeline] = await Promise.all([
                generateDiagramType(model, 'architecture', prompt),
                generateDiagramType(model, 'flowchart', prompt),
                generateDiagramType(model, 'datapipeline', prompt)
            ]);

            console.log('[API] Successfully generated all 3 diagrams!');
            
            res.json({
                architecture,
                flowchart,
                datapipeline
            });
        } catch (genError) {
            console.error('[API] Gemini Generation Error:', genError);
            res.status(500).json({ error: 'Failed to generate diagram from AI.', details: genError.message });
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
