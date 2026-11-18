import React, { useState, useRef } from "react";
import { Target, Zap, Star, Trophy, Clock, Sparkles } from "lucide-react";

/**
 * Height Comparison Interactive
 * Compare Jyoti's pocket size against everyday objects
 * Drag and drop or click to reveal height differences
 */
function HeightComparison() {
  const [objects, setObjects] = useState([
    { name: "Smartphone", height: "14cm", relative: "kneecap", unlocked: false },
    { name: "Coffee Mug", height: "9cm", relative: "waist level", unlocked: false },
    { name: "Refrigerator", height: "150cm", relative: "top shelf", unlocked: true },
    { name: "Basketball Hoop", height: "305cm", relative: "way above", unlocked: false },
    { name: "Front Door Handle", height: "100cm", relative: "chest level", unlocked: false },
  ]);

  const [jyotiHeight, setJyotiHeight] = useState(150); // in cm, playful "pocket size"
  const [showComparison, setShowComparison] = useState(false);
  const comparisonRef = useRef(null);

  // Unlock objects as "milestones"
  const unlockObject = (index) => {
    const updated = [...objects];
    updated[index].unlocked = true;
    setObjects(updated);
  };

  const handleHeightInput = (e) => {
    const val = parseInt(e.target.value);
    if (!isNaN(val) && val > 0) {
      setJyotiHeight(val);
    }
  };

  const getComparisonClass = (obj) => {
    const diff = jyotiHeight - parseInt(obj.height);
    if (diff > 0) return "taller";
    if (diff < -50) return "much-shorter";
    return "shorter";
  };

  // Toggle comparison results visibility
  const toggleComparison = () => setShowComparison(!showComparison);

  return (
    <div className="height-comparison-section">
      <div className="height-comparison-header">
        <h2>How Tall is Jyoti, Really?</h2>
        <p>Enter her height (cm) or use the playful defaults:</p>
        <button className="primary-btn small-btn" onClick={toggleComparison}>
          Show Comparison Results <Sparkles size={12}/>
        </button>
      </div>
      
      <div className="height-input-row">
        <input
          type="number"
          value={jyotiHeight}
          onChange={handleHeightInput}
          placeholder="150"
          className="height-input"
          aria-label="Jyoti's height in cm"
        />
        <span className="height-unit">cm</span>
      </div>
      
      <div className="height-ruler">
        <div className="ruler-markers">
          {/* Mark every 50cm */}
          {[0, 50, 100, 150, 200, 250, 300].map((cm) => (
            <div
              key={cm}
              className="ruler-mark"
              style={{ left: cm === 0 ? '0%' : cm === 300 ? '100%' : `${(cm / 300) * 100}%` }}
            >
              <span className="ruler-label">{cm > 0 ? cm + "cm" : "0"}</span>
            </div>
          ))}
        </div>
        
        {/* Jyoti's position marker */}
        <div
          className="jyoti-marker"
          style={{ left: (jyotiHeight / 300) * 100 + '%' }}
          aria-label="Jyoti's height position"
        />
        
        {/* Object positions */}
        {objects.map((obj, i) => (
          <div
            key={i}
            className={`object-label ${getComparisonClass(obj)}`}
            style={{ left: `${(parseInt(obj.height) / 300) * 100}%` }}
            onClick={() => unlockObject(i)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.code === 'Enter' && unlockObject(i)}
          >
            <span className="object-name">{obj.name}</span>
            <span className="object-height">{obj.height}cm</span>
          </div>
        ))}
      </div>
      
      <div className="height-results">
        <p>
          <strong>Jyoti:</strong> {jyotiHeight}cm {"pocket-sized 🎉".split(' ').map((w, i) => (
            <span key={i} className="height-badge">
              {w}
            </span>
          ))}
        </p>
        {showComparison && (
          <p>
            <strong>Comparison:</strong> Jyoti is{" "}
            {jyotiHeight > 300 ? "giant mode activated!" :
             jyotiHeight > 150 ? "taller than average!" :
             jyotiHeight > 100 ? "average height!" :
             "smaller than average, pocket dimensions!"}
          </p>
        )}
      </div>
      
      <div className="height-unlocked">
        <p>Unlocked objects: {objects.filter(o => o.unlocked).length} of {objects.length}</p>
        {objects.map((obj, i) => obj.unlocked && (
          <div key={i} className="unlock-hint">
            <Target size={12} className="text-pink-500" /> {obj.name} is now visible at its true height!
          </div>
        ))}
      </div>
    </div>
  );
}

export default HeightComparison;