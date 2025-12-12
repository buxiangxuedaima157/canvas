import { useEffect, useRef, useState } from 'react';
import * as PIXI from 'pixi.js';

export const usePixi = (stageRef) => {
  const appRef = useRef(null);
  const [selectedGraphics, setSelectedGraphics] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isSelecting, setIsSelecting] = useState(false);

  useEffect(() => {
    if (!stageRef.current) return;

    const initialWidth = Math.max(100, stageRef.current.clientWidth);
    const initialHeight = Math.max(100, stageRef.current.clientHeight);

    const app = new PIXI.Application({
      width: initialWidth,
      height: initialHeight,
      background: 0xFFFFFF,
      antialias: true
    });

    app.view.style.width = '100%';
    app.view.style.height = '100%';
    stageRef.current.appendChild(app.view);
    appRef.current = app;

    // 选择框图形
    const selectionRect = new PIXI.Graphics();
    selectionRect.visible = false;
    app.stage.addChild(selectionRect);

    // 窗口调整大小
    const resizeRenderer = () => {
      if (!stageRef.current || !app) return;
      const w = Math.max(1, stageRef.current.clientWidth);
      const h = Math.max(1, stageRef.current.clientHeight);
      app.renderer.resize(w, h);
      app.stage.hitArea = new PIXI.Rectangle(0, 0, app.renderer.width, app.renderer.height);
    };

    resizeRenderer();
    window.addEventListener('resize', resizeRenderer);

    return () => {
      window.removeEventListener('resize', resizeRenderer);
      app.destroy(true, true);
    };
  }, [stageRef]);

  return {
    app: appRef.current,
    selectedGraphics,
    setSelectedGraphics,
    isDragging,
    setIsDragging,
    isSelecting,
    setIsSelecting
  };
};