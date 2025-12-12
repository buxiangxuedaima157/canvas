// TextToolbar.jsx
import React from 'react';

const TextToolbar = ({ 
  textProperties, 
  onPropertyChange, 
  onTextToolClick 
}) => {
  const fontFamilies = [
    'Arial, sans-serif',
    'Helvetica, sans-serif',
    'Georgia, serif',
    'Times New Roman, serif',
    'Microsoft YaHei, sans-serif',
    'SimHei, sans-serif',
    'SimSun, serif',
    'PingFang SC, sans-serif'
  ];

  const fontSizes = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72];

  return (
    <div className="text-properties">
      <div className="text-toolbar">
        <button 
          className={`text-tool ${textProperties.bold ? 'active' : ''}`}
          onClick={() => onTextToolClick('bold')}
          title="加粗"
        >
          <strong>B</strong>
        </button>
        <button 
          className={`text-tool ${textProperties.italic ? 'active' : ''}`}
          onClick={() => onTextToolClick('italic')}
          title="斜体"
        >
          <em>I</em>
        </button>
        <button 
          className={`text-tool ${textProperties.underline ? 'active' : ''}`}
          onClick={() => onTextToolClick('underline')}
          title="下划线"
        >
          <u>U</u>
        </button>
        <button 
          className={`text-tool ${textProperties.strikethrough ? 'active' : ''}`}
          onClick={() => onTextToolClick('strikethrough')}
          title="删除线"
        >
          <s>S</s>
        </button>

        <div className="text-property">
          <select
            className="font-family-select"
            value={textProperties.fontFamily}
            onChange={(e) => onPropertyChange('fontFamily', e.target.value)}
          >
            {fontFamilies.map(font => (
              <option key={font} value={font}>
                {font.split(',')[0]}
              </option>
            ))}
          </select>
        </div>

        <div className="text-property">
          <select
            className="font-size-select"
            value={textProperties.fontSize}
            onChange={(e) => onPropertyChange('fontSize', parseInt(e.target.value))}
          >
            {fontSizes.map(size => (
              <option key={size} value={size}>
                {size}px
              </option>
            ))}
          </select>
        </div>

        <div className="color-picker-wrapper">
          <label title="文字颜色">颜色:</label>
          <input
            type="color"
            className="color-picker"
            value={textProperties.color}
            onChange={(e) => onPropertyChange('color', e.target.value)}
          />
        </div>

        <div className="color-picker-wrapper">
          <label title="背景颜色">背景:</label>
          <input
            type="color"
            className="color-picker"
            value={textProperties.backgroundColor}
            onChange={(e) => onPropertyChange('backgroundColor', e.target.value)}
          />
        </div>
      </div>

      <div className="text-property">
        <label>文本内容:</label>
        <textarea
          className="text-content-input"
          value={textProperties.text}
          onChange={(e) => onPropertyChange('text', e.target.value)}
          placeholder="请输入文本内容..."
        />
      </div>
    </div>
  );
};

export default TextToolbar;