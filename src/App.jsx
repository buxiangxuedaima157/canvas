import React, { useState } from 'react';
import HomePage from './components/HomePage';
import GraphicEditor from './components/GraphicEditor';
import FunctionEditor from './components/FunctionEditor';
import CanvasEditor from './components/CanvasEditor';
import './styles/App.css';

function App() {
  const [currentView, setCurrentView] = useState('home');
  const [currentCanvasId, setCurrentCanvasId] = useState(null);

  const handleNavigate = (view, canvasId = null) => {
    setCurrentView(view);
    if (canvasId) {
      setCurrentCanvasId(canvasId);
    }
  };

  const handleBack = () => {
    setCurrentView('home');
    setCurrentCanvasId(null);
  };

  const renderView = () => {
    switch (currentView) {
      case 'graphic':
        return (
          <div className="studio">
            <header className="studio-header">
              <button className="back-btn" onClick={handleBack}>
                ← 返回
              </button>
              <div className="studio-title">画布编辑器</div>
              <span></span>
            </header>
            <CanvasEditor mode="graphic" canvasId={currentCanvasId} />
          </div>
        );
      case 'function':
        return (
          <div className="studio">
            <header className="studio-header">
              <button className="back-btn" onClick={handleBack}>
                ← 返回
              </button>
              <div className="studio-title">画布编辑器 - 增强版</div>
              <span></span>
            </header>
            <CanvasEditor mode="function" canvasId={currentCanvasId} />
          </div>
        );
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  };

  return renderView();
}

export default App;
