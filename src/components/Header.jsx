import React from 'react';

const Header = ({ title, onBack }) => {
  return (
    <header className="studio-header">
      <button className="back-btn" onClick={onBack}>
        ← 返回
      </button>
      <div className="studio-title">{title}</div>
      <span></span>
    </header>
  );
};

export default Header;