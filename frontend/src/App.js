import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [particles, setParticles] = useState([]);
  const [cursorPosition, setCursorPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    // Generate sparkles with better distribution
    const generateSparkles = () => {
      const sparkles = [];
      for (let i = 0; i < 25; i++) {
        sparkles.push({
          id: `sparkle-${i}`,
          style: {
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 8}s`,
            animationDuration: `${3 + Math.random() * 4}s`,
            transform: `scale(${0.5 + Math.random() * 1.5})`
          }
        });
      }
      return sparkles;
    };

    // Generate smoke particles with better distribution
    const generateSmoke = () => {
      const smoke = [];
      for (let i = 0; i < 12; i++) {
        smoke.push({
          id: `smoke-${i}`,
          style: {
            left: `${Math.random() * 100}%`,
            bottom: '0px',
            animationDelay: `${Math.random() * 10}s`,
            animationDuration: `${4 + Math.random() * 6}s`,
            transform: `scale(${0.8 + Math.random() * 1.2})`
          }
        });
      }
      return smoke;
    };

    setParticles([...generateSparkles(), ...generateSmoke()]);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setCursorPosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);
  const [referenceString, setReferenceString] = useState('7 0 1 2 0 3 0 4 2 3 0 3 2');
  const [frames, setFrames] = useState('3');
  const [algorithm, setAlgorithm] = useState('fifo');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const refArray = referenceString.trim().split(/\s+/).map(Number);
      
      if (refArray.some(isNaN)) {
        throw new Error('Reference string must contain only numbers');
      }

      if (frames <= 0 || frames > 10) {
        throw new Error('Number of frames must be between 1 and 10');
      }

      const response = await fetch('http://localhost:5000/solve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          referenceString: refArray,
          frames: parseInt(frames),
          algorithm: algorithm
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server error');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateRatios = () => {
    if (!result) return { hitRatio: 0, faultRatio: 0 };
    
    const total = result.hits + result.faults;
    const hitRatio = total > 0 ? ((result.hits / total) * 100).toFixed(2) : 0;
    const faultRatio = total > 0 ? ((result.faults / total) * 100).toFixed(2) : 0;
    
    return { hitRatio, faultRatio };
  };

  const ratios = calculateRatios();

  return (
    <div className="App">
      {/* Cursor Following Glow Effect */}
      <div
        className="cursor-glow"
        style={{
          left: `${cursorPosition.x}px`,
          top: `${cursorPosition.y}px`,
        }}
      />
      
      {/* Animated Background Particles */}
      {particles.map(particle => (
        particle.id.startsWith('sparkle') ? (
          <div
            key={particle.id}
            className="sparkle"
            style={particle.style}
          />
        ) : (
          <div
            key={particle.id}
            className="smoke-particle"
            style={particle.style}
          />
        )
      ))}
      
      <div className="container">
        <h1>Page Replacement Algorithm Solver</h1>
        
        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label htmlFor="referenceString">Reference String (space-separated):</label>
            <input
              type="text"
              id="referenceString"
              value={referenceString}
              onChange={(e) => setReferenceString(e.target.value)}
              placeholder="e.g., 7 0 1 2 0 3 0 4 2 3 0 3 2"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="frames">Number of Frames:</label>
            <input
              type="number"
              id="frames"
              value={frames}
              onChange={(e) => setFrames(e.target.value)}
              min="1"
              max="10"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="algorithm">Algorithm:</label>
            <select
              id="algorithm"
              value={algorithm}
              onChange={(e) => setAlgorithm(e.target.value)}
            >
              <option value="fifo">FIFO</option>
              <option value="lru">LRU</option>
              <option value="optimal">Optimal</option>
            </select>
          </div>

          <button type="submit" disabled={loading} className="submit-btn">
            {loading ? 'Solving...' : 'Solve'}
          </button>
        </form>

        {error && <div className="error">{error}</div>}

        {result && (
          <div className="results">
            <h2>Results</h2>
            
            <div className="summary">
              <div className="summary-item">
                <span className="label">Total Hits:</span>
                <span className="value hits">{result.hits}</span>
              </div>
              <div className="summary-item">
                <span className="label">Total Faults:</span>
                <span className="value faults">{result.faults}</span>
              </div>
              <div className="summary-item">
                <span className="label">Hit Ratio:</span>
                <span className="value">{ratios.hitRatio}%</span>
              </div>
              <div className="summary-item">
                <span className="label">Fault Ratio:</span>
                <span className="value">{ratios.faultRatio}%</span>
              </div>
            </div>

            <h3>Step-by-Step Execution</h3>
            <div className="table-container">
              <table className="steps-table">
                <thead>
                  <tr>
                    <th>Step</th>
                    <th>Page</th>
                    <th>Frames</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {result.steps.map((step, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td className="page-number">{step.page}</td>
                      <td>
                        <div className="frames">
                          {step.frames.map((frame, frameIndex) => (
                            <span key={frameIndex} className="frame">
                              {frame !== undefined ? frame : '-'}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        {step.hit && <span className="hit">HIT</span>}
                        {step.fault && <span className="fault">FAULT</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
