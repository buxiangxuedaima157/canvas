import React, { useState, useEffect } from 'react';
import { hexToNumber } from '../utils/colorUtils';

const PropertiesDialog = ({ 
  selectedGraphics, 
  isOpen, 
  onClose, 
  onUpdateProperties 
}) => {
  const [properties, setProperties] = useState({
    x: 0,
    y: 0,
    rotation: 0,
    alpha: 1,
    fillColor: '#ffffff',
    strokeColor: '#000000',
    strokeWidth: 2,
    text: '文本',
    fontFamily: 'Arial, sans-serif',
    fontSize: 16,
    color: '#000000',
    backgroundColor: 'transparent',
    bold: false,
    italic: false,
    underline: false
  });

  const [activeTab, setActiveTab] = useState('general');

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

  const isObjectValid = (item) => {
    return item && 
           !item.destroyed && 
           item.transform && 
           typeof item.x === 'number' && 
           typeof item.y === 'number';
  };

  const getSafeProperty = (item, prop, defaultValue) => {
    if (!isObjectValid(item)) return defaultValue;
    
    try {
      if (item.isText && item.textData) {
        return item.textData.style[prop] !== undefined ? item.textData.style[prop] : defaultValue;
      }
      const value = item[prop];
      return value !== undefined && value !== null ? value : defaultValue;
    } catch (error) {
      return defaultValue;
    }
  };

  useEffect(() => {
    const validGraphics = selectedGraphics.filter(isObjectValid);
    
    if (validGraphics.length >= 1) {
      const firstItem = validGraphics[0];
      const isText = getSafeProperty(firstItem, 'isText', false);
      
      // 对于多对象选择，只显示通用属性
      const newProperties = {
        x: Math.round(getSafeProperty(firstItem, 'x', 0)),
        y: Math.round(getSafeProperty(firstItem, 'y', 0)),
        rotation: Math.round((getSafeProperty(firstItem, 'rotation', 0) * (180 / Math.PI))),
        alpha: getSafeProperty(firstItem, 'alpha', 1),
      };

      // 只有单选时才显示特定属性
      if (validGraphics.length === 1) {
        if (isText) {
          Object.assign(newProperties, {
            text: firstItem.textData?.text || '文本',
            fontFamily: getSafeProperty(firstItem, 'fontFamily', 'Arial, sans-serif'),
            fontSize: getSafeProperty(firstItem, 'fontSize', 16),
            color: getSafeProperty(firstItem, 'color', '#000000'),
            backgroundColor: getSafeProperty(firstItem, 'backgroundColor', 'transparent'),
            bold: getSafeProperty(firstItem, 'bold', false),
            italic: getSafeProperty(firstItem, 'italic', false),
            underline: getSafeProperty(firstItem, 'underline', false)
          });
        } else {
          Object.assign(newProperties, {
            fillColor: getSafeProperty(firstItem, 'fillColor', '#ffffff'),
            strokeColor: getSafeProperty(firstItem, 'strokeColor', '#000000'),
            strokeWidth: getSafeProperty(firstItem, 'strokeWidth', 2)
          });
        }
      }

      setProperties(prev => ({ ...prev, ...newProperties }));
      setActiveTab(validGraphics.length === 1 ? (isText ? 'text' : 'graphic') : 'general');
      
    } else if (validGraphics.length === 0) {
      setProperties({
        x: 0, y: 0, rotation: 0, alpha: 1,
        fillColor: '#ffffff', strokeColor: '#000000', strokeWidth: 2,
        text: '文本', fontFamily: 'Arial, sans-serif', fontSize: 16,
        color: '#000000', backgroundColor: 'transparent',
        bold: false, italic: false, underline: false
      });
    }
  }, [selectedGraphics]);

  const validSelectedGraphics = selectedGraphics.filter(isObjectValid);
  
  const isTextSelected = validSelectedGraphics.length === 1 && 
    getSafeProperty(validSelectedGraphics[0], 'isText', false);
  
  const isGraphicSelected = validSelectedGraphics.length === 1 && 
    !getSafeProperty(validSelectedGraphics[0], 'isText', true);

  const handlePropertyChange = (property, value) => {
    setProperties(prev => ({
      ...prev,
      [property]: value
    }));
  };

  const handleTextToolClick = (tool) => {
    setProperties(prev => ({
      ...prev,
      [tool]: !prev[tool]
    }));
  };

  const handleApply = () => {
    onUpdateProperties(properties);
  };

  const handleClose = () => {
    onClose();
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="properties-dialog-overlay" onClick={handleClose} />
      <div className="properties-dialog" style={{ minWidth: '500px' }}>
        <div className="properties-header">
          <h3 className="properties-title">
            {validSelectedGraphics.length === 1
              ? (isTextSelected ? '文本属性' : '图形属性')
              : `批量编辑 (${validSelectedGraphics.length}个对象) - 仅通用属性`
            }
          </h3>
          <button className="close-btn" onClick={handleClose}>×</button>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', borderBottom: '1px solid #e1e5e9' }}>
          <button
            className={`btn-secondary ${activeTab === 'general' ? 'active' : ''}`}
            onClick={() => setActiveTab('general')}
            style={{ 
              background: activeTab === 'general' ? '#2f80ed' : 'transparent',
              color: activeTab === 'general' ? 'white' : '#666'
            }}
          >
            通用属性
          </button>
          {isGraphicSelected && validSelectedGraphics.length === 1 && (
            <button
              className={`btn-secondary ${activeTab === 'graphic' ? 'active' : ''}`}
              onClick={() => setActiveTab('graphic')}
              style={{ 
                background: activeTab === 'graphic' ? '#2f80ed' : 'transparent',
                color: activeTab === 'graphic' ? 'white' : '#666'
              }}
            >
              图形属性
            </button>
          )}
          {isTextSelected && validSelectedGraphics.length === 1 && (
            <button
              className={`btn-secondary ${activeTab === 'text' ? 'active' : ''}`}
              onClick={() => setActiveTab('text')}
              style={{ 
                background: activeTab === 'text' ? '#2f80ed' : 'transparent',
                color: activeTab === 'text' ? 'white' : '#666'
              }}
            >
              文本属性
            </button>
          )}
        </div>

        <div className="properties-content">
          {activeTab === 'general' && (
            <>
              <div className="property-row">
                <div className="property-group">
                  <label className="property-label">X 位置</label>
                  <input
                    type="number"
                    className="property-input"
                    value={properties.x}
                    onChange={(e) => handlePropertyChange('x', Number(e.target.value))}
                  />
                </div>
                <div className="property-group">
                  <label className="property-label">Y 位置</label>
                  <input
                    type="number"
                    className="property-input"
                    value={properties.y}
                    onChange={(e) => handlePropertyChange('y', Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="property-row">
                <div className="property-group">
                  <label className="property-label">旋转角度</label>
                  <input
                    type="number"
                    className="property-input"
                    value={properties.rotation}
                    onChange={(e) => handlePropertyChange('rotation', Number(e.target.value))}
                    min="0"
                    max="360"
                  />
                </div>
                <div className="property-group">
                  <label className="property-label">透明度</label>
                  <input
                    type="number"
                    className="property-input"
                    value={properties.alpha}
                    onChange={(e) => handlePropertyChange('alpha', Number(e.target.value))}
                    min="0"
                    max="1"
                    step="0.1"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'graphic' && (
            <div className="graphic-properties">
              <div className="graphic-color-group">
                <div className="graphic-color-picker">
                  <label>填充颜色</label>
                  <div className="color-input-wrapper">
                    <input
                      type="color"
                      value={properties.fillColor}
                      onChange={(e) => handlePropertyChange('fillColor', e.target.value)}
                    />
                    <div 
                      className="color-preview-box"
                      style={{ backgroundColor: properties.fillColor }}
                    />
                  </div>
                </div>
                <div className="graphic-color-picker">
                  <label>边框颜色</label>
                  <div className="color-input-wrapper">
                    <input
                      type="color"
                      value={properties.strokeColor}
                      onChange={(e) => handlePropertyChange('strokeColor', e.target.value)}
                    />
                    <div 
                      className="color-preview-box"
                      style={{ backgroundColor: properties.strokeColor }}
                    />
                  </div>
                </div>
              </div>
              
              <div className="property-group">
                <label className="property-label">边框宽度</label>
                <input
                  type="number"
                  className="property-input"
                  value={properties.strokeWidth}
                  onChange={(e) => handlePropertyChange('strokeWidth', Number(e.target.value))}
                  min="0"
                  max="10"
                />
              </div>
            </div>
          )}

          {activeTab === 'text' && (
            <div className="text-properties">
              <div className="text-toolbar">
                {/* 字体选择 */}
                <div className="text-property">
                  <label>字体</label>
                  <select
                    value={properties.fontFamily}
                    onChange={(e) => handlePropertyChange('fontFamily', e.target.value)}
                    className="property-input"
                  >
                    {fontFamilies.map(font => (
                      <option key={font.value} value={font.value}>
                        {font.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 字号选择 */}
                <div className="text-property">
                  <label>字号</label>
                  <select
                    value={properties.fontSize}
                    onChange={(e) => handlePropertyChange('fontSize', parseInt(e.target.value))}
                    className="property-input"
                  >
                    {fontSizeOptions.map(size => (
                      <option key={size} value={size}>
                        {size}px
                      </option>
                    ))}
                  </select>
                </div>

                {/* 颜色选择 */}
                <div className="text-property">
                  <label>文字颜色</label>
                  <div className="color-input-wrapper">
                    <input
                      type="color"
                      value={properties.color}
                      onChange={(e) => handlePropertyChange('color', e.target.value)}
                    />
                    <input
                      type="text"
                      value={properties.color}
                      onChange={(e) => handlePropertyChange('color', e.target.value)}
                      className="property-input"
                      style={{ width: '80px' }}
                    />
                  </div>
                </div>

                {/* 背景颜色 */}
                <div className="text-property">
                  <label>背景颜色</label>
                  <div className="color-input-wrapper">
                    <input
                      type="color"
                      value={properties.backgroundColor}
                      onChange={(e) => handlePropertyChange('backgroundColor', e.target.value)}
                    />
                    <input
                      type="text"
                      value={properties.backgroundColor}
                      onChange={(e) => handlePropertyChange('backgroundColor', e.target.value)}
                      className="property-input"
                      style={{ width: '80px' }}
                    />
                  </div>
                </div>
              </div>

              {/* 样式按钮 */}
              <div className="text-toolbar" style={{ marginTop: '12px' }}>
                <button 
                  className={`text-tool ${properties.bold ? 'active' : ''}`}
                  onClick={() => handleTextToolClick('bold')}
                >
                  <strong>B</strong>
                </button>
                <button 
                  className={`text-tool ${properties.italic ? 'active' : ''}`}
                  onClick={() => handleTextToolClick('italic')}
                >
                  <em>I</em>
                </button>
                <button 
                  className={`text-tool ${properties.underline ? 'active' : ''}`}
                  onClick={() => handleTextToolClick('underline')}
                >
                  <u>U</u>
                </button>
              </div>

              {/* 文本内容 */}
              <div className="text-property" style={{ marginTop: '12px' }}>
                <label>文本内容</label>
                <textarea
                  className="text-content-input"
                  value={properties.text}
                  onChange={(e) => handlePropertyChange('text', e.target.value)}
                  placeholder="请输入文本内容..."
                  rows={4}
                />
              </div>
            </div>
          )}
        </div>

        <div className="properties-actions">
          <button className="btn-secondary" onClick={handleClose}>
            取消
          </button>
          <button className="btn-primary" onClick={handleApply}>
            应用更改
          </button>
        </div>
      </div>
    </>
  );
};

export default PropertiesDialog;