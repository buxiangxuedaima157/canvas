import { useEffect } from 'react';

export const useKeyboardShortcuts = ({
  onCopy,
  onPaste,
  onDelete,
  onUndo,
  onRedo,
  onSave
}) => {
  useEffect(() => {
    const handleKeyDown = (event) => {
      // Ctrl+C 复制
      if (event.ctrlKey && event.key === 'c') {
        event.preventDefault();
        onCopy?.();
      }
      
      // Ctrl+V 粘贴
      if (event.ctrlKey && event.key === 'v') {
        event.preventDefault();
        onPaste?.();
      }
      
      // Delete 键删除
      if (event.key === 'Delete') {
        event.preventDefault();
        onDelete?.();
      }
      
      // Ctrl+Z 撤销
      if (event.ctrlKey && event.key === 'z') {
        event.preventDefault();
        onUndo?.();
      }
      
      // Ctrl+Y 或 Ctrl+Shift+Z 重做
      if ((event.ctrlKey && event.key === 'y') || (event.ctrlKey && event.shiftKey && event.key === 'z')) {
        event.preventDefault();
        onRedo?.();
      }
      
      // Ctrl+S 保存
      if (event.ctrlKey && event.key === 's') {
        event.preventDefault();
        onSave?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onCopy, onPaste, onDelete, onUndo, onRedo, onSave]);
};