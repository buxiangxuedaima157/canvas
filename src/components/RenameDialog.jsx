import React, { useState, useEffect } from 'react';

const RenameDialog = ({ 
  isOpen, 
  currentName, 
  onSave, 
  onCancel 
}) => {
  const [name, setName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setName(currentName);
    }
  }, [isOpen, currentName]);

  const handleSave = () => {
    if (name.trim()) {
      onSave(name.trim());
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="properties-dialog-overlay" onClick={onCancel} />
      <div className="rename-dialog">
        <h3>重命名画布</h3>
        <input
          type="text"
          className="rename-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="请输入画布名称"
          autoFocus
        />
        <div className="properties-actions">
          <button className="btn-secondary" onClick={onCancel}>
            取消
          </button>
          <button className="btn-primary" onClick={handleSave}>
            保存
          </button>
        </div>
      </div>
    </>
  );
};

export default RenameDialog;