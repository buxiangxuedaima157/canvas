import React, { useState, useEffect } from 'react';
import { getRecentCanvases, deleteCanvas, renameCanvas, formatDate } from '../utils/storage';
import RenameDialog from './RenameDialog';

const HomePage = ({ onNavigate }) => {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [recentCanvases, setRecentCanvases] = useState([]);
  const [renameDialog, setRenameDialog] = useState({ isOpen: false, canvasId: '', currentName: '' });

  // 加载最近使用的画布
  useEffect(() => {
    loadRecentCanvases();
  }, []);

  const loadRecentCanvases = () => {
    const recent = getRecentCanvases();
    setRecentCanvases(recent);
  };

  // 删除画布
  const handleDeleteCanvas = (canvasId, event) => {
    event.stopPropagation();
    if (window.confirm('确定要删除这个画布吗？此操作不可恢复。')) {
      if (deleteCanvas(canvasId)) {
        loadRecentCanvases();
        alert('画布已删除');
      } else {
        alert('删除失败，请重试');
      }
    }
  };

  // 重命名画布
  const handleRenameCanvas = (canvasId, currentName, event) => {
    event.stopPropagation();
    setRenameDialog({
      isOpen: true,
      canvasId,
      currentName
    });
  };

  const handleRenameSave = (newName) => {
    if (renameCanvas(renameDialog.canvasId, newName)) {
      loadRecentCanvases();
      setRenameDialog({ isOpen: false, canvasId: '', currentName: '' });
    } else {
      alert('重命名失败，请重试');
    }
  };

  const handleRenameCancel = () => {
    setRenameDialog({ isOpen: false, canvasId: '', currentName: '' });
  };

  // 在 HomePage.jsx 中修改打开画布的函数
  const handleOpenCanvas = (canvasId) => {
    onNavigate('graphic', canvasId);
  };

  // 创建新画布
  const handleCreateNewCanvas = (type) => {
    onNavigate(type);
  };

  return (
    <main>
      <div className="hero">
        <h1>画布</h1>
        <p style={{ fontSize: '18px', color: '#666', marginBottom: '32px' }}>
          创建和编辑您的图形设计
        </p>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center' }}>
          <button 
            className="primary-btn" 
            onClick={() => handleCreateNewCanvas('graphic')}
          >
            新建图形编辑器
          </button>
          <button 
            className="primary-btn" 
            style={{ background: '#4ecdc4' }}
            onClick={() => handleCreateNewCanvas('function')}
          >
            新建功能编辑器
          </button>
        </div>
      </div>
      
      <div className="recent">
        <h2>最近使用的画布</h2>
        
        {recentCanvases.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <p>暂无最近使用的画布</p>
            <p style={{ fontSize: '14px', color: '#999', marginTop: '8px' }}>
              创建新画布后，它们会显示在这里
            </p>
          </div>
        ) : (
          <div className="recent-list">
            {recentCanvases.map((canvas) => (
              <div 
                key={canvas.id}
                className="recent-canvas-item"
                onClick={() => handleOpenCanvas(canvas.id)}
              >
                <div className="canvas-thumbnail">
                  <div className="canvas-thumbnail-placeholder">
                    🎨 画布预览
                  </div>
                </div>
                <div className="canvas-info">
                  <div>
                    <div className="canvas-name">{canvas.name}</div>
                    <div className="canvas-date">{formatDate(canvas.timestamp)}</div>
                  </div>
                  <div className="canvas-actions">
                    <button 
                      className="canvas-action-btn rename"
                      onClick={(e) => handleRenameCanvas(canvas.id, canvas.name, e)}
                      title="重命名"
                    >
                      重命名
                    </button>
                    <button 
                      className="canvas-action-btn delete"
                      onClick={(e) => handleDeleteCanvas(canvas.id, e)}
                      title="删除"
                    >
                      删除
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 删除确认对话框 */}
      {dialogOpen && (
        <dialog open>
          <p>是否删除当前画布？</p>
          <div className="dialog-actions">
            <button className="btn-text" onClick={() => setDialogOpen(false)}>取消</button>
            <button className="btn-danger" onClick={() => {
              setDialogOpen(false);
              alert('已删除画布');
            }}>确定</button>
          </div>
        </dialog>
      )}

      {/* 重命名对话框 */}
      <RenameDialog
        isOpen={renameDialog.isOpen}
        currentName={renameDialog.currentName}
        onSave={handleRenameSave}
        onCancel={handleRenameCancel}
      />
    </main>
  );
};

export default HomePage;