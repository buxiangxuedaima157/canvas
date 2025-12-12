import React from 'react';
import CanvasEditor from './CanvasEditor';

const GraphicEditor = ({ onBack }) => {
  return (
    <div className="studio">
      <header className="studio-header">
        <button className="back-btn" onClick={onBack}>
          ← 返回
        </button>
        <div className="studio-title">画布编辑器</div>
        <span></span>
      </header>
      <CanvasEditor mode="graphic" />
    </div>
  );
};

export default GraphicEditor;