import React, { useState, useRef } from 'react';
import * as PIXI from 'pixi.js';

const ImageEditor = ({
  isOpen,
  selectedImages = [],
  onClose,
  onUpdateImageProperties
}) => {
  const [properties, setProperties] = useState({
    width: 100,
    height: 100,
    alpha: 1,
    rotation: 0,
    tint: 0xFFFFFF, // 白色表示无色调
    filters: [] // 滤镜列表
  });

  const fileInputRef = useRef(null);

  // 预设滤镜
  const availableFilters = [
    { id: 'grayscale', name: '灰度', apply: () => new PIXI.filters.ColorMatrixFilter().grayscale(1, false) },
    { id: 'invert', name: '反色', apply: () => new PIXI.filters.ColorMatrixFilter().negative() },
    { id: 'sepia', name: '复古', apply: () => new PIXI.filters.ColorMatrixFilter().sepia() },
    { id: 'brighten', name: '变亮', apply: () => new PIXI.filters.ColorMatrixFilter().brightness(0.3) },
    { id: 'darken', name: '变暗', apply: () => new PIXI.filters.ColorMatrixFilter().brightness(-0.2) }
  ];

  // 初始化状态
  React.useEffect(() => {
    if (selectedImages.length === 1) {
      const image = selectedImages[0];
      setProperties({
        width: Math.round(image.width || 100),
        height: Math.round(image.height || 100),
        alpha: image.alpha || 1,
        rotation: Math.round((image.rotation || 0) * (180 / Math.PI)),
        tint: image.tint !== undefined ? image.tint : 0xFFFFFF,
        filters: image.filters || []
      });
    }
  }, [selectedImages]);

  const handlePropertyChange = (property, value) => {
    setProperties(prev => ({
      ...prev,
      [property]: value
    }));
  };

  const handleFilterToggle = (filterId) => {
    setProperties(prev => {
      const currentFilters = prev.filters || [];
      const filterIndex = currentFilters.findIndex(f => f.id === filterId);
      
      if (filterIndex > -1) {
        // 移除滤镜
        const newFilters = [...currentFilters];
        newFilters.splice(filterIndex, 1);
        return { ...prev, filters: newFilters };
      } else {
        // 添加滤镜
        const filter = availableFilters.find(f => f.id === filterId);
        if (filter) {
          const filterObj = { id: filterId, name: filter.name };
          return { ...prev, filters: [...currentFilters, filterObj] };
        }
      }
      return prev;
    });
  };

  const handleApply = () => {
    onUpdateImageProperties(properties);
  };

  const handleTintChange = (color) => {
    const tint = parseInt(color.replace('#', '0x'), 16);
    handlePropertyChange('tint', tint);
  };

  const handleUploadImage = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      onUpdateImageProperties({
        ...properties,
        imageData: e.target.result,
        fileName: file.name
      });
    };
    reader.readAsDataURL(file);
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="properties-dialog-overlay" onClick={onClose} />
      <div className="properties-dialog" style={{ minWidth: '500px' }}>
        <div className="properties-header">
          <h3 className="properties-title">
            {selectedImages.length === 1 ? '图片属性' : `批量编辑图片 (${selectedImages.length}个)`}
          </h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>


<div className="properties-content" style={{ maxHeight: '400px', overflowY: 'auto', padding: '8px' }}>
  {/* 图片上传（仅当没有选中图片时显示） */}
  {selectedImages.length === 0 && (
    <div className="image-upload-section" style={{ padding: '12px', textAlign: 'center' }}>
      <input
        type="file"
        ref={fileInputRef}
        accept=".png,.jpg,.jpeg,.gif"
        onChange={handleUploadImage}
        style={{ display: 'none' }}
      />
      <button
        className="btn-primary"
        onClick={() => fileInputRef.current?.click()}
        style={{ 
          marginBottom: '6px', 
          padding: '6px 12px',
          fontSize: '12px'
        }}
      >
        上传图片
      </button>
      <p style={{ fontSize: '11px', color: '#666' }}>
        支持 PNG, JPG, JPEG, GIF 格式
      </p>
    </div>
  )}

  {/* 通用属性 */}
  <div className="property-section">
    <h4 style={{ marginBottom: '8px', color: '#2f80ed', fontSize: '13px', fontWeight: '600' }}>通用属性</h4>
    <div className="property-row" style={{ gap: '8px', marginBottom: '8px' }}>
      <div className="property-group" style={{ flex: 1 }}>
        <label className="property-label" style={{ fontSize: '11px', marginBottom: '2px' }}>宽度</label>
        <input
          type="number"
          className="property-input"
          value={properties.width}
          onChange={(e) => handlePropertyChange('width', Number(e.target.value))}
          min="10"
          max="1000"
          style={{ 
            padding: '4px 6px',
            fontSize: '12px',
            height: '28px'
          }}
        />
      </div>
      <div className="property-group" style={{ flex: 1 }}>
        <label className="property-label" style={{ fontSize: '11px', marginBottom: '2px' }}>高度</label>
        <input
          type="number"
          className="property-input"
          value={properties.height}
          onChange={(e) => handlePropertyChange('height', Number(e.target.value))}
          min="10"
          max="1000"
          style={{ 
            padding: '4px 6px',
            fontSize: '12px',
            height: '28px'
          }}
        />
      </div>
    </div>

    <div className="property-row" style={{ gap: '8px' }}>
      <div className="property-group" style={{ flex: 1 }}>
        <label className="property-label" style={{ fontSize: '11px', marginBottom: '2px' }}>旋转角度</label>
        <input
          type="number"
          className="property-input"
          value={properties.rotation}
          onChange={(e) => handlePropertyChange('rotation', Number(e.target.value))}
          min="0"
          max="360"
          style={{ 
            padding: '4px 6px',
            fontSize: '12px',
            height: '28px'
          }}
        />
      </div>
      <div className="property-group" style={{ flex: 1 }}>
        <label className="property-label" style={{ fontSize: '11px', marginBottom: '2px' }}>透明度</label>
        <input
          type="number"
          className="property-input"
          value={properties.alpha}
          onChange={(e) => handlePropertyChange('alpha', Number(e.target.value))}
          min="0"
          max="1"
          step="0.1"
          style={{ 
            padding: '4px 6px',
            fontSize: '12px',
            height: '28px'
          }}
        />
      </div>
    </div>
  </div>

  {/* 色调调整 */}
  <div className="property-section" style={{ marginTop: '12px' }}>
    <h4 style={{ marginBottom: '8px', color: '#2f80ed', fontSize: '13px', fontWeight: '600' }}>色调调整</h4>
    <div className="property-group">
      <label className="property-label" style={{ fontSize: '11px', marginBottom: '4px' }}>色调颜色</label>
      <div className="color-input-wrapper" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <input
          type="color"
          value={'#' + properties.tint.toString(16).padStart(6, '0')}
          onChange={(e) => handleTintChange(e.target.value)}
          style={{ 
            width: '32px', 
            height: '32px',
            border: '1px solid #e1e5e9',
            borderRadius: '4px'
          }}
        />
        <div 
          className="color-preview-box"
          style={{ 
            backgroundColor: '#' + properties.tint.toString(16).padStart(6, '0'), 
            width: '60px', 
            height: '24px', 
            borderRadius: '3px',
            border: '1px solid #e1e5e9'
          }}
        />
        <input
          type="text"
          value={'#' + properties.tint.toString(16).padStart(6, '0')}
          onChange={(e) => {
            if (e.target.value.match(/^#[0-9A-Fa-f]{6}$/)) {
              handleTintChange(e.target.value);
            }
          }}
          style={{ 
            flex: 1,
            padding: '4px 6px',
            fontSize: '11px',
            height: '28px',
            border: '1px solid #e1e5e9',
            borderRadius: '4px'
          }}
        />
      </div>
      <p style={{ fontSize: '10px', color: '#999', marginTop: '4px' }}>
        白色( #FFFFFF )表示无色调
      </p>
    </div>
  </div>

  {/* 滤镜 */}
  <div className="property-section" style={{ marginTop: '12px' }}>
    <h4 style={{ marginBottom: '8px', color: '#2f80ed', fontSize: '13px', fontWeight: '600' }}>滤镜效果</h4>
    <div className="filter-grid" style={{ 
      display: 'grid', 
      gridTemplateColumns: 'repeat(3, 1fr)', 
      gap: '6px',
      marginBottom: '8px'
    }}>
      {availableFilters.map(filter => (
        <button
          key={filter.id}
          className={`filter-btn ${properties.filters.some(f => f.id === filter.id) ? 'active' : ''}`}
          onClick={() => handleFilterToggle(filter.id)}
          style={{ 
            padding: '6px 4px',
            fontSize: '11px',
            height: '30px'
          }}
        >
          {filter.name}
        </button>
      ))}
    </div>
    {properties.filters.length > 0 && (
      <div style={{ 
        marginTop: '8px', 
        padding: '6px', 
        background: '#f5f7fa', 
        borderRadius: '4px',
        border: '1px solid #e1e5e9'
      }}>
        <p style={{ fontSize: '11px', color: '#666', marginBottom: '4px', fontWeight: '500' }}>已应用滤镜:</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {properties.filters.map(filter => (
            <span key={filter.id} style={{ 
              background: '#2f80ed', 
              color: 'white', 
              padding: '2px 6px', 
              borderRadius: '3px',
              fontSize: '10px'
            }}>
              {filter.name}
            </span>
          ))}
        </div>
      </div>
    )}
  </div>
</div>


        <div className="properties-actions">
          <button className="btn-secondary" onClick={onClose}>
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

export default ImageEditor;