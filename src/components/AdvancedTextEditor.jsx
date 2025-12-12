import React, { useState, useRef, useEffect } from 'react';

const AdvancedTextEditor = ({
  initialText = '',
  initialStyle = {},
  position = { x: 100, y: 100 },
  onSave,
  onCancel
}) => {
  const [text, setText] = useState(initialText);
  const [style, setStyle] = useState({
    fontFamily: 'Arial, sans-serif',
    fontSize: 16,
    color: '#000000',
    backgroundColor: '#ffffff',
    bold: false,
    italic: false,
    underline: false,
    ...initialStyle
  });
  
  const editorRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [currentPosition, setCurrentPosition] = useState(position);

  // 字体选项
  const fontFamilies = [
    { name: '系统默认', value: 'system-ui, -apple-system, sans-serif' },
    { name: '苹方', value: 'PingFang SC, Microsoft YaHei, sans-serif' },
    { name: '黑体', value: 'SimHei, Heiti SC, sans-serif' },
    { name: '宋体', value: 'SimSun, serif' },
    { name: 'Arial', value: 'Arial, sans-serif' },
    { name: 'Helvetica', value: 'Helvetica, Arial, sans-serif' },
    { name: 'Georgia', value: 'Georgia, serif' },
    { name: 'Times New Roman', value: 'Times New Roman, serif' }
  ];

  const fontSizeOptions = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];

  // 预设颜色
  const colorPresets = [
    '#000000', '#434343', '#666666', '#999999', '#B7B7B7', '#CCCCCC', '#D9D9D9', '#EFEFEF', '#F3F3F3', '#FFFFFF',
    '#980000', '#FF0000', '#FF9900', '#FFFF00', '#00FF00', '#00FFFF', '#4A86E8', '#0000FF', '#9900FF', '#FF00FF',
    '#E6B8AF', '#F4CCCC', '#FCE5CD', '#FFF2CC', '#D9EAD3', '#D0E0E3', '#C9DAF8', '#CFE2F3', '#D9D2E9', '#EAD1DC'
  ];

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (editorRef.current && !editorRef.current.contains(event.target)) {
        handleSave();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [text, style]);

  const handleStyleChange = (property, value) => {
    setStyle(prev => ({ ...prev, [property]: value }));
  };

  const handleTextChange = (e) => {
    setText(e.target.value);
  };

  const handleSave = () => {
    if (onSave) {
      onSave({
        text,
        style,
        position: currentPosition
      });
    }
  };

  const handleDragStart = (e) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({
      x: e.clientX - currentPosition.x,
      y: e.clientY - currentPosition.y
    });
  };

  const handleDrag = (e) => {
    if (isDragging) {
      const newX = e.clientX - dragStart.x;
      const newY = e.clientY - dragStart.y;
      setCurrentPosition({ x: newX, y: newY });
    }
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleDrag);
      document.addEventListener('mouseup', handleDragEnd);
      
      return () => {
        document.removeEventListener('mousemove', handleDrag);
        document.removeEventListener('mouseup', handleDragEnd);
      };
    }
  }, [isDragging]);

  return (
    <div
      ref={editorRef}
      className="advanced-text-editor"
      style={{
        position: 'absolute',
        left: currentPosition.x,
        top: currentPosition.y,
        minWidth: '300px',
        minHeight: '200px',
        background: 'white',
        border: '2px solid #2f80ed',
        borderRadius: '8px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
        zIndex: 1000
      }}
    >
      {/* 拖拽栏 */}
      <div
        style={{
          padding: '8px 12px',
          background: '#2f80ed',
          color: 'white',
          borderTopLeftRadius: '6px',
          borderTopRightRadius: '6px',
          cursor: 'move',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
        onMouseDown={handleDragStart}
      >
        <span style={{ fontSize: '14px', fontWeight: '500' }}>文本编辑</span>
        <button
          onClick={onCancel}
          style={{
            background: 'none',
            border: 'none',
            color: 'white',
            fontSize: '16px',
            cursor: 'pointer',
            padding: '2px 6px'
          }}
        >
          ×
        </button>
      </div>

      {/* 工具栏 */}
      <div style={{ padding: '12px', borderBottom: '1px solid #e1e5e9' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* 字体选择 */}
          <select
            value={style.fontFamily}
            onChange={(e) => handleStyleChange('fontFamily', e.target.value)}
            style={{ padding: '4px 8px', border: '1px solid #e1e5e9', borderRadius: '4px' }}
          >
            {fontFamilies.map(font => (
              <option key={font.value} value={font.value}>
                {font.name}
              </option>
            ))}
          </select>

          {/* 字号选择 */}
          <select
            value={style.fontSize}
            onChange={(e) => handleStyleChange('fontSize', parseInt(e.target.value))}
            style={{ padding: '4px 8px', border: '1px solid #e1e5e9', borderRadius: '4px' }}
          >
            {fontSizeOptions.map(size => (
              <option key={size} value={size}>
                {size}px
              </option>
            ))}
          </select>

          {/* 文字颜色 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <label style={{ fontSize: '12px', color: '#666' }}>文字:</label>
            <input
              type="color"
              value={style.color}
              onChange={(e) => handleStyleChange('color', e.target.value)}
              style={{ width: '30px', height: '30px', border: '1px solid #e1e5e9', borderRadius: '4px' }}
            />
          </div>

          {/* 背景颜色 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <label style={{ fontSize: '12px', color: '#666' }}>背景:</label>
            <input
              type="color"
              value={style.backgroundColor}
              onChange={(e) => handleStyleChange('backgroundColor', e.target.value)}
              style={{ width: '30px', height: '30px', border: '1px solid #e1e5e9', borderRadius: '4px' }}
            />
          </div>

          {/* 样式按钮 */}
          <button
            onClick={() => handleStyleChange('bold', !style.bold)}
            style={{
              padding: '4px 8px',
              border: `1px solid ${style.bold ? '#2f80ed' : '#e1e5e9'}`,
              background: style.bold ? '#2f80ed' : 'white',
              color: style.bold ? 'white' : '#333',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            B
          </button>

          <button
            onClick={() => handleStyleChange('italic', !style.italic)}
            style={{
              padding: '4px 8px',
              border: `1px solid ${style.italic ? '#2f80ed' : '#e1e5e9'}`,
              background: style.italic ? '#2f80ed' : 'white',
              color: style.italic ? 'white' : '#333',
              borderRadius: '4px',
              cursor: 'pointer',
              fontStyle: 'italic'
            }}
          >
            I
          </button>

          <button
            onClick={() => handleStyleChange('underline', !style.underline)}
            style={{
              padding: '4px 8px',
              border: `1px solid ${style.underline ? '#2f80ed' : '#e1e5e9'}`,
              background: style.underline ? '#2f80ed' : 'white',
              color: style.underline ? 'white' : '#333',
              borderRadius: '4px',
              cursor: 'pointer',
              textDecoration: 'underline'
            }}
          >
            U
          </button>
        </div>

        {/* 颜色预设 */}
        <div style={{ marginTop: '8px', display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {colorPresets.slice(0, 10).map(color => (
            <button
              key={color}
              onClick={() => handleStyleChange('color', color)}
              style={{
                width: '20px',
                height: '20px',
                background: color,
                border: `1px solid ${color === '#FFFFFF' ? '#e1e5e9' : 'transparent'}`,
                borderRadius: '2px',
                cursor: 'pointer'
              }}
              title={color}
            />
          ))}
        </div>
      </div>

      {/* 文本编辑区域 */}
      <textarea
        value={text}
        onChange={handleTextChange}
        placeholder="请输入文本内容..."
        style={{
          width: '100%',
          minHeight: '120px',
          padding: '12px',
          border: 'none',
          outline: 'none',
          resize: 'vertical',
          fontFamily: style.fontFamily,
          fontSize: style.fontSize + 'px',
          color: style.color,
          background: style.backgroundColor,
          fontWeight: style.bold ? 'bold' : 'normal',
          fontStyle: style.italic ? 'italic' : 'normal',
          textDecoration: style.underline ? 'underline' : 'none',
          lineHeight: '1.5'
        }}
        autoFocus
      />

      {/* 操作按钮 */}
      <div style={{ 
        padding: '12px', 
        borderTop: '1px solid #e1e5e9',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '8px'
      }}>
        <button
          onClick={onCancel}
          style={{
            padding: '6px 12px',
            border: '1px solid #e1e5e9',
            background: 'white',
            color: '#666',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          取消
        </button>
        <button
          onClick={handleSave}
          style={{
            padding: '6px 12px',
            border: 'none',
            background: '#2f80ed',
            color: 'white',
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          完成
        </button>
      </div>
    </div>
  );
};

export default AdvancedTextEditor;