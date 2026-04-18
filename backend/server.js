const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// FIFO Algorithm
function fifo(referenceString, frameCount) {
    const frames = [];
    const steps = [];
    let hits = 0;
    let faults = 0;
    let frameQueue = [];

    for (let i = 0; i < referenceString.length; i++) {
        const page = referenceString[i];
        const currentStep = {
            page: page,
            frames: [...frames],
            hit: false,
            fault: false
        };

        // Check if page is already in frames (hit)
        const pageIndex = frames.indexOf(page);
        if (pageIndex !== -1) {
            hits++;
            currentStep.hit = true;
        } else {
            // Page fault
            faults++;
            currentStep.fault = true;

            if (frames.length < frameCount) {
                // Add page to frame if space available
                frames.push(page);
                frameQueue.push(page);
            } else {
                // Replace the oldest page (FIFO)
                const pageToReplace = frameQueue.shift();
                const replaceIndex = frames.indexOf(pageToReplace);
                frames[replaceIndex] = page;
                frameQueue.push(page);
            }
        }

        currentStep.frames = [...frames];
        steps.push(currentStep);
    }

    return { steps, hits, faults };
}

// LRU Algorithm
function lru(referenceString, frameCount) {
    const frames = [];
    const steps = [];
    let hits = 0;
    let faults = 0;

    for (let i = 0; i < referenceString.length; i++) {
        const page = referenceString[i];
        const currentStep = {
            page: page,
            frames: [...frames],
            hit: false,
            fault: false
        };

        // Check if page is already in frames (hit)
        const pageIndex = frames.indexOf(page);
        if (pageIndex !== -1) {
            hits++;
            currentStep.hit = true;
            // Move page to end (most recently used)
            const pageToMove = frames.splice(pageIndex, 1)[0];
            frames.push(pageToMove);
        } else {
            // Page fault
            faults++;
            currentStep.fault = true;

            if (frames.length < frameCount) {
                // Add page to frame if space available
                frames.push(page);
            } else {
                // Replace the least recently used page (first in array)
                frames.shift();
                frames.push(page);
            }
        }

        currentStep.frames = [...frames];
        steps.push(currentStep);
    }

    return { steps, hits, faults };
}

// Optimal Algorithm
function optimal(referenceString, frameCount) {
    const frames = [];
    const steps = [];
    let hits = 0;
    let faults = 0;

    for (let i = 0; i < referenceString.length; i++) {
        const page = referenceString[i];
        const currentStep = {
            page: page,
            frames: [...frames],
            hit: false,
            fault: false
        };

        // Check if page is already in frames (hit)
        const pageIndex = frames.indexOf(page);
        if (pageIndex !== -1) {
            hits++;
            currentStep.hit = true;
        } else {
            // Page fault
            faults++;
            currentStep.fault = true;

            if (frames.length < frameCount) {
                // Add page to frame if space available
                frames.push(page);
            } else {
                // Find the page that won't be used for longest time
                let pageToReplace = -1;
                let farthestUse = -1;

                for (let j = 0; j < frames.length; j++) {
                    const framePage = frames[j];
                    let nextUse = -1;

                    // Find next use of this frame page
                    for (let k = i + 1; k < referenceString.length; k++) {
                        if (referenceString[k] === framePage) {
                            nextUse = k;
                            break;
                        }
                    }

                    // If page is never used again, replace it
                    if (nextUse === -1) {
                        pageToReplace = j;
                        break;
                    }

                    // Keep track of page used farthest in future
                    if (nextUse > farthestUse) {
                        farthestUse = nextUse;
                        pageToReplace = j;
                    }
                }

                if (pageToReplace !== -1) {
                    frames[pageToReplace] = page;
                }
            }
        }

        currentStep.frames = [...frames];
        steps.push(currentStep);
    }

    return { steps, hits, faults };
}

// API endpoint
app.post('/solve', (req, res) => {
    try {
        const { referenceString, frames, algorithm } = req.body;

        // Validate input
        if (!referenceString || !Array.isArray(referenceString) || referenceString.length === 0) {
            return res.status(400).json({ error: 'Invalid reference string' });
        }

        if (!frames || frames <= 0) {
            return res.status(400).json({ error: 'Invalid frame count' });
        }

        if (!algorithm || !['fifo', 'lru', 'optimal'].includes(algorithm.toLowerCase())) {
            return res.status(400).json({ error: 'Invalid algorithm' });
        }

        let result;
        switch (algorithm.toLowerCase()) {
            case 'fifo':
                result = fifo(referenceString, frames);
                break;
            case 'lru':
                result = lru(referenceString, frames);
                break;
            case 'optimal':
                result = optimal(referenceString, frames);
                break;
        }

        res.json(result);
    } catch (error) {
        console.error('Error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Serve static files from React app
app.use(express.static(path.join(__dirname, '../frontend/build')));

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend/build', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
