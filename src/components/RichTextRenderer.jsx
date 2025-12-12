import React, { useRef, useEffect, useState } from 'react';
import * as PIXI from 'pixi.js';
import { hexToNumber } from '../utils/colorUtils';

const RichTextRenderer = ({ 
  text, 
  style, 
  position = { x: 0, y: 0 },
  onTextUpdate,
  isEditing = false 
}) => {
  const containerRef = useRef(null);
  const appRef = useRef(null);
  const [textObjects, setTextObjects] = useState([]);

  useEffect(() => {
    if (!containerRef.current) return;

    // 初始化 PIXI 应用
    const app = new PIXI.Application({
      width: 800,
      height: 200,
      background: 0xffffff,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
    });

    containerRef.current.appendChild(app.view);
    appRef.current = app;

    return () => {
      if (appRef.current && !appRef.current.destroyed) {
        appRef.current.destroy(true, true);
      }
    };
  }, []);

  useEffect(() => {
    if (!appRef.current || !text) return;
    renderRichText();
  }, [text, style, position]);

  const renderRichText = () => {
    if (!appRef.current) return;

    const app = appRef.current;
    
    // 清除现有文本
    textObjects.forEach(obj => {
      if (obj && !obj.destroyed) {
        app.stage.removeChild(obj);
        obj.destroy();
      }
    });

    const newTextObjects = [];
    
    // 解析富文本格式
    const lines = text.split('\n');
    let currentY = position.y;

    lines.forEach((line, lineIndex) => {
      if (line.trim() === '') {
        // 空行处理
        currentY += style.fontSize * 1.5;
        return;
      }

      // 简单的富文本解析（支持基本的样式标记）
      const segments = parseRichTextSegments(line, style);
      let currentX = position.x;

      segments.forEach(segment => {
        const textStyle = new PIXI.TextStyle({
          fontFamily: segment.fontFamily || style.fontFamily,
          fontSize: segment.fontSize || style.fontSize,
          fill: hexToNumber(segment.color) || hexToNumber(style.color),
          fontStyle: segment.italic ? 'italic' : 'normal',
          fontWeight: segment.bold ? 'bold' : 'normal',
          align: 'left',
          wordWrap: false,
          lineHeight: style.fontSize * 1.2
        });

        const textObject = new PIXI.Text(segment.text, textStyle);
        textObject.x = currentX;
        textObject.y = currentY;
        textObject.eventMode = isEditing ? 'static' : 'none';
        
        // 添加背景色
        if (style.backgroundColor && style.backgroundColor !== 'transparent') {
          const background = new PIXI.Graphics();
          background.beginFill(hexToNumber(style.backgroundColor));
          background.drawRect(
            currentX - 2, 
            currentY - 2, 
            textObject.width + 4, 
            textObject.height + 4
          );
          background.endFill();
          app.stage.addChild(background);
          newTextObjects.push(background);
        }

        app.stage.addChild(textObject);
        newTextObjects.push(textObject);
        
        currentX += textObject.width;
      });

      currentY += style.fontSize * 1.5;
    });

    setTextObjects(newTextObjects);
  };

  const parseRichTextSegments = (text, baseStyle) => {
    // 简单的富文本解析器
    const segments = [];
    let currentText = '';
    let currentStyle = { ...baseStyle };
    
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      
      // 检测样式标记（简化版）
      if (char === '*' && text[i + 1] === '*') {
        // 加粗标记
        if (currentText) {
          segments.push({ text: currentText, ...currentStyle });
          currentText = '';
        }
        currentStyle.bold = !currentStyle.bold;
        i++; // 跳过下一个星号
      } else if (char === '_' && text[i + 1] === '_') {
        // 斜体标记
        if (currentText) {
          segments.push({ text: currentText, ...currentStyle });
          currentText = '';
        }
        currentStyle.italic = !currentStyle.italic;
        i++; // 跳过下一个下划线
      } else {
        currentText += char;
      }
    }
    
    if (currentText) {
      segments.push({ text: currentText, ...currentStyle });
    }
    
    return segments;
  };

  return <div ref={containerRef} />;
};

export default RichTextRenderer;