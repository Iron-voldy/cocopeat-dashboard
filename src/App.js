import React, { useState, useEffect, useRef } from 'react';
import { database } from './firebase';
import { ref, onValue, query, orderByChild, limitToLast } from 'firebase/database';

function App() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [highlightedEntry, setHighlightedEntry] = useState(null);
  const [showHighlight, setShowHighlight] = useState(false);
  const previousIdsRef = useRef(new Set());
  const isInitializedRef = useRef(false);
  const [stats, setStats] = useState({
    total: 0,
    good: 0,
    average: 0,
    poor: 0
  });

  useEffect(() => {
    // Reference to cocopeat_analysis in Firebase
    const analysisRef = ref(database, 'cocopeat_analysis');
    const analysisQuery = query(analysisRef, orderByChild('created_at'), limitToLast(50));

    // Listen for real-time updates
    const unsubscribe = onValue(analysisQuery, (snapshot) => {
      setConnected(true);
      setLoading(false);
      
      if (snapshot.exists()) {
        const data = snapshot.val();
        const analysisArray = Object.keys(data).map(key => ({
          id: key,
          ...data[key]
        }));
        
        // Sort by timestamp (newest first)
        analysisArray.sort((a, b) => {
          const timeA = a.created_at || parseInt(a.timestamp) || 0;
          const timeB = b.created_at || parseInt(b.timestamp) || 0;
          return timeB - timeA;
        });
        
        // Check for new entry (only after initial load)
        const currentIds = new Set(analysisArray.map(a => a.id));
        if (isInitializedRef.current) {
          // Find entries that weren't in the previous set
          const newEntry = analysisArray.find(a => !previousIdsRef.current.has(a.id));
          if (newEntry) {
            console.log('New entry detected:', newEntry.id);
            setHighlightedEntry(newEntry);
            setShowHighlight(true);
            // Hide modal after 5 seconds
            setTimeout(() => {
              setShowHighlight(false);
            }, 5000);
          }
        } else {
          isInitializedRef.current = true;
        }
        previousIdsRef.current = currentIds;
        
        setAnalyses(analysisArray);
        
        // Calculate stats
        const newStats = {
          total: analysisArray.length,
          good: analysisArray.filter(a => a.quality?.toLowerCase() === 'good').length,
          average: analysisArray.filter(a => a.quality?.toLowerCase() === 'average').length,
          poor: analysisArray.filter(a => a.quality?.toLowerCase() === 'poor').length
        };
        setStats(newStats);
      } else {
        setAnalyses([]);
        setStats({ total: 0, good: 0, average: 0, poor: 0 });
      }
    }, (error) => {
      console.error('Firebase error:', error);
      setConnected(false);
      setLoading(false);
    });

    // Cleanup subscription
    return () => unsubscribe();
  }, []);

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'Unknown time';
    
    const date = new Date(typeof timestamp === 'number' ? timestamp : parseInt(timestamp));
    if (isNaN(date.getTime())) return 'Unknown time';
    
    return date.toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatAnalysis = (text) => {
    if (!text) return 'No analysis available';
    // Clean up the text and format it nicely
    return text.split('\n').map((line, index) => (
      <React.Fragment key={index}>
        {line}
        <br />
      </React.Fragment>
    ));
  };

  const getQualityClass = (quality) => {
    if (!quality) return 'unknown';
    const q = quality.toLowerCase();
    if (q.includes('good')) return 'good';
    if (q.includes('average')) return 'average';
    if (q.includes('poor')) return 'poor';
    return 'unknown';
  };

  const getRecommendationClass = (recommendation) => {
    if (!recommendation) return '';
    const r = recommendation.toLowerCase();
    if (r.includes('accept')) return 'accept';
    if (r.includes('reject')) return 'reject';
    return '';
  };

  // Test function to trigger modal (for debugging)
  const testModal = () => {
    const testEntry = analyses[0] || {
      id: 'test',
      image_url: '',
      quality: 'Good',
      recommendation: 'Accept',
      analysis_raw: 'This is a test entry to verify the modal works correctly.',
      created_at: Date.now()
    };
    setHighlightedEntry(testEntry);
    setShowHighlight(true);
    setTimeout(() => setShowHighlight(false), 5000);
  };

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <h1>🥥 Cocopeat Quality Analyzer</h1>
        <p>Real-time AI-powered cocopeat quality assessment</p>
        {/* <button onClick={testModal} style={{
          marginTop: '10px',
          padding: '8px 16px',
          background: 'linear-gradient(90deg, #00d4aa, #7b68ee)',
          border: 'none',
          borderRadius: '20px',
          color: 'white',
          cursor: 'pointer',
          fontSize: '0.85rem',
          fontWeight: '600'
        }}>Test Modal</button> */}
      </header>

      {/* Live Indicator */}
      <div className="live-indicator">
        <div className="live-dot"></div>
        <span className="live-text">Live Updates</span>
      </div>

      {/* Highlighted New Entry Modal */}
      {showHighlight && highlightedEntry && (
        <div className="modal-backdrop" onClick={() => setShowHighlight(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowHighlight(false)}>&times;</button>
            <div className="modal-badge">🆕 NEW SCAN DETECTED</div>
            <div className="modal-image-container">
              {highlightedEntry.image_url ? (
                <img 
                  src={highlightedEntry.image_url} 
                  alt="New cocopeat sample" 
                  className="modal-image"
                />
              ) : (
                <div className="modal-image-placeholder">📷</div>
              )}
              <span className={`modal-quality-badge ${getQualityClass(highlightedEntry.quality)}`}>
                {highlightedEntry.quality || 'Unknown'}
              </span>
              {highlightedEntry.recommendation && (
                <span className={`modal-recommendation-badge ${getRecommendationClass(highlightedEntry.recommendation)}`}>
                  {highlightedEntry.recommendation}
                </span>
              )}
            </div>
            <div className="modal-info">
              <div className="modal-timestamp">
                {formatTimestamp(highlightedEntry.created_at || highlightedEntry.timestamp)}
              </div>
              <div className="modal-analysis">
                {formatAnalysis(highlightedEntry.analysis_raw)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="stats-container">
        <div className="stat-card total">
          <div className="stat-number">{stats.total}</div>
          <div className="stat-label">Total Scans</div>
        </div>
        <div className="stat-card good">
          <div className="stat-number">{stats.good}</div>
          <div className="stat-label">Good Quality</div>
        </div>
        <div className="stat-card average">
          <div className="stat-number">{stats.average}</div>
          <div className="stat-label">Average Quality</div>
        </div>
        <div className="stat-card poor">
          <div className="stat-number">{stats.poor}</div>
          <div className="stat-label">Poor Quality</div>
        </div>
      </div>

      {/* Analysis Cards */}
      <div className="cards-container">
        {loading ? (
          <div className="loading">
            <div className="loading-spinner"></div>
            <p>Connecting to Firebase...</p>
          </div>
        ) : analyses.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📷</div>
            <h3>No Analyses Yet</h3>
            <p>Waiting for ESP32-CAM to capture and analyze cocopeat samples. Trigger the sensor to start!</p>
          </div>
        ) : (
          <div className="cards-grid">
            {analyses.map((analysis, index) => (
              <div 
                key={analysis.id} 
                className={`analysis-card ${index === 0 ? 'new-entry' : ''}`}
              >
                <div className="card-image-container">
                  {analysis.image_url ? (
                    <img 
                      src={analysis.image_url} 
                      alt="Cocopeat sample" 
                      className="card-image"
                      onError={(e) => {
                        e.target.src = 'https://via.placeholder.com/400x200/1a1a2e/7b68ee?text=Image+Not+Available';
                      }}
                    />
                  ) : (
                    <div className="card-image" style={{
                      background: 'linear-gradient(135deg, #2a2a4e 0%, #1a1a2e 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#7b68ee',
                      fontSize: '3rem'
                    }}>
                      📷
                    </div>
                  )}
                  <span className={`quality-badge ${getQualityClass(analysis.quality)}`}>
                    {analysis.quality || 'Unknown'}
                  </span>
                  {analysis.recommendation && (
                    <span className={`recommendation-badge ${getRecommendationClass(analysis.recommendation)}`}>
                      {analysis.recommendation}
                    </span>
                  )}
                </div>
                <div className="card-content">
                  <div className="card-timestamp">
                    {formatTimestamp(analysis.created_at || analysis.timestamp)}
                  </div>
                  <div className="analysis-text">
                    {formatAnalysis(analysis.analysis_raw)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Connection Status */}
      <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
        <span>{connected ? '🟢' : '🔴'}</span>
        {connected ? 'Connected to Firebase' : 'Disconnected'}
      </div>
    </div>
  );
}

export default App;
