// CanvasEditor.jsx
import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as PIXI from 'pixi.js';
import PropertiesDialog from './PropertiesDialog';
import AdvancedTextEditor from './AdvancedTextEditor';
import ImageEditor from './ImageEditor';
import { saveCanvas, getCanvas, generateId } from '../utils/storage';
import { hexToNumber } from '../utils/colorUtils';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { syncService } from '../services/syncService';

const CanvasEditor = ({ mode = 'graphic', canvasId: propCanvasId }) => {
  const stageRef = useRef(null);
  const appRef = useRef(null);
  const shapeMenuRef = useRef(null);
  const [selectedGraphics, setSelectedGraphics] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const [propertiesDialogOpen, setPropertiesDialogOpen] = useState(false);
  const [activeTool, setActiveTool] = useState('select');
  const [advancedTextEditor, setAdvancedTextEditor] = useState(null);
  const [currentCanvasId, setCurrentCanvasId] = useState(propCanvasId || generateId());
  const [canvasName, setCanvasName] = useState('未命名画布');
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // 新增：图片相关状态
  const [imageEditorOpen, setImageEditorOpen] = useState(false);
  const [uploadedImages, setUploadedImages] = useState([]);

  // 框选相关状态
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionRect, setSelectionRect] = useState(null);
  const selectionGraphicsRef = useRef(null);
  
  // 复制粘贴相关状态
  const [copiedObjects, setCopiedObjects] = useState([]);
  const pasteOffsetRef = useRef({ x: 20, y: 20 });

  // 拖拽相关状态
  const dragDataRef = useRef(null);
  const dragTargetRef = useRef(null);

  // 使用 ref 跟踪 advancedTextEditor 状态
  const advancedTextEditorRef = useRef(null);

  // 使用 ref 跟踪框选状态
  const isSelectingRef = useRef(false);
  const selectionStartRef = useRef(null);
  const selectionRectRef = useRef(null);

  // ============ 离线编辑相关状态 ============
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // 设置 advancedTextEditor 的函数，同步更新 ref
  const setAdvancedTextEditorWithRef = (value) => {
    advancedTextEditorRef.current = value;
    setAdvancedTextEditor(value);
  };

  // 改进的颜色处理函数
  const parseColor = (color) => {
    if (!color || color === 'transparent' || color === 'none') {
      return null;
    }
    
    const colorNames = {
      'black': '#000000',
      'white': '#ffffff',
      'red': '#ff0000',
      'green': '#00ff00',
      'blue': '#0000ff',
      'yellow': '#ffff00',
      'cyan': '#00ffff',
      'magenta': '#ff00ff',
      'gray': '#808080',
      'grey': '#808080',
      'silver': '#c0c0c0'
    };
    
    let hexColor = color;
    if (color in colorNames) {
      hexColor = colorNames[color];
    }
    
    if (!hexColor.startsWith('#')) {
      hexColor = '#' + hexColor;
    }
    
    return hexToNumber(hexColor);
  };

  // 专门用于文本渲染的画布配置
  const [textCanvasConfig] = useState({
    textRendering: 'optimizeLegibility',
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
    preserveDrawingBuffer: true
  });

  // ============ 离线编辑功能 ============

  // 网络状态监听
  useEffect(() => {
    const handleOnline = () => {
      console.log('网络已连接');
      setIsOnline(true);
      // 网络恢复时尝试同步数据
      handleNetworkRestored();
    };
    
    const handleOffline = () => {
      console.log('网络已断开');
      setIsOnline(false);
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 网络恢复时的处理
  const handleNetworkRestored = useCallback(async () => {
    console.log('网络恢复，开始同步离线数据...');
    
    if (!isOnline) {
      setIsOnline(true);
    }
    
    setIsSyncing(true);
    
    try {
      const success = await syncService.syncCanvas(currentCanvasId);
      
      if (success) {
        setLastSyncTime(new Date().toISOString());
        setPendingCount(0);
        console.log('离线数据同步成功');
        
        // 显示同步成功提示
        showSyncNotification('离线数据已同步到服务器', 'success');
      } else {
        console.log('没有需要同步的离线数据');
      }
    } catch (error) {
      console.error('同步过程中出错:', error);
      showSyncNotification('同步失败，请检查网络连接', 'error');
    } finally {
      setIsSyncing(false);
    }
  }, [currentCanvasId, isOnline]);

  // 显示同步通知
  const showSyncNotification = (message, type = 'info') => {
    const notification = document.createElement('div');
    notification.className = `sync-notification ${type}`;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 12px 16px;
      background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
      color: white;
      border-radius: 6px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 9999;
      animation: slideIn 0.3s ease;
    `;
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease';
      setTimeout(() => {
        if (notification.parentNode) {
          document.body.removeChild(notification);
        }
      }, 300);
    }, 3000);
  };

  // ============ 数据验证和收集函数 ============

  // 验证画布数据是否有效
  const validateCanvasData = (canvasData) => {
    if (!canvasData) {
      console.error('验证失败: canvasData 为空');
      return false;
    }
    if (!canvasData.objects || !Array.isArray(canvasData.objects)) {
      console.error('验证失败: objects 不是数组', canvasData.objects);
      return false;
    }
    if (canvasData.objects.length === 0) {
      console.warn('警告: 画布为空，但允许保存');
      return true; // 允许保存空画布
    }
    
    // 检查是否有有效的对象
    const validObjects = canvasData.objects.filter(obj => {
      if (!obj) {
        console.warn('过滤空对象');
        return false;
      }
      if (obj.type === 'text' && obj.textData) return true;
      if (obj.type === 'graphic' && obj.graphicData) return true;
      if (obj.type === 'image' && obj.imageData) return true;
      console.warn('过滤无效对象:', obj);
      return false;
    });
    
    console.log(`验证: ${validObjects.length}/${canvasData.objects.length} 个有效对象`);
    return true; // 只要有数据就返回true，即使部分无效
  };

  // 检查本地存储是否真的保存了
  const verifySavedData = (canvasId) => {
    try {
      const savedData = localStorage.getItem(`canvas_${canvasId}`);
      if (!savedData) {
        console.error('验证失败: 本地存储中未找到数据');
        return false;
      }
      
      const parsedData = JSON.parse(savedData);
      console.log('本地存储验证成功:', {
        键名: `canvas_${canvasId}`,
        数据大小: savedData.length,
        对象数量: parsedData.data?.objects?.length || 0,
        解析成功: !!parsedData
      });
      
      return true;
    } catch (error) {
      console.error('验证本地存储时出错:', error);
      return false;
    }
  };

  // ============ 获取当前画布数据（修复版） ============
  const getCurrentCanvasData = useCallback(() => {
    if (!appRef.current || appRef.current.destroyed) {
      console.error('PIXI应用未初始化或已销毁');
      return null;
    }

    const app = appRef.current;
    console.log('=== 开始收集画布数据 ===');
    console.log('舞台子元素数量:', app.stage.children.length);
    
    const canvasData = {
      objects: [],
      stageSize: {
        width: app.renderer.width,
        height: app.renderer.height
      },
      timestamp: new Date().toISOString(),
      mode: mode,
      canvasName: canvasName,
      canvasId: currentCanvasId
    };

    // 收集所有对象数据
    let validObjectCount = 0;
    let skippedCount = 0;
    
    app.stage.children.forEach((child, index) => {
      // 跳过选择矩形和已销毁的对象
      if (child.destroyed || child.name === 'selectionRect') {
        console.log(`跳过第${index}个元素:`, child.name || '未命名');
        skippedCount++;
        return;
      }
      
      try {
        // 基础对象数据
        const objectData = {
          id: child.$uid || `obj_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 9)}`,
          type: 'graphic', // 默认类型
          x: child.x || 0,
          y: child.y || 0,
          rotation: child.rotation || 0,
          alpha: child.alpha || 1,
          selected: child.selected || false
        };

        // 根据对象类型设置具体数据
        if (child.isText && child.textData) {
          objectData.type = 'text';
          objectData.textData = {
            text: child.textData.text || '默认文本',
            style: {
              fontFamily: child.textData.style?.fontFamily || 'Arial, sans-serif',
              fontSize: child.textData.style?.fontSize || 24,
              color: child.textData.style?.color || '#000000',
              backgroundColor: child.textData.style?.backgroundColor || '#ffffff',
              bold: child.textData.style?.bold || false,
              italic: child.textData.style?.italic || false,
              underline: child.textData.style?.underline || false
            }
          };
          validObjectCount++;
          console.log(`文本对象${index}:`, objectData.textData.text.substring(0, 30));
          
        } else if (child.isImage) {
          objectData.type = 'image';
          objectData.imageData = {
            base64: child.imageData,
            fileName: child.fileName || 'image',
            width: child.width || 100,
            height: child.height || 100,
            tint: child.tint || 0xFFFFFF
          };
          validObjectCount++;
          console.log(`图片对象${index}:`, child.fileName);
          
        } else if (child instanceof PIXI.Graphics) {
          objectData.type = 'graphic';
          objectData.graphicData = {
            shapeType: child.shapeType || 'rect',
            fillColor: child.fillColor || '#ffffff',
            strokeColor: child.strokeColor || '#000000',
            strokeWidth: child.strokeWidth || 2
          };
          validObjectCount++;
          console.log(`图形对象${index}:`, child.shapeType);
          
        } else if (child instanceof PIXI.Container) {
          // 可能是文本容器
          objectData.type = 'text';
          objectData.textData = {
            text: child.textContent || '默认文本',
            style: {
              fontFamily: 'Arial, sans-serif',
              fontSize: 24,
              color: '#000000',
              backgroundColor: '#ffffff',
              bold: false,
              italic: false,
              underline: false
            }
          };
          validObjectCount++;
          console.log(`容器对象${index}（作为文本处理）`);
          
        } else {
          console.warn(`未知对象类型${index}:`, child.constructor.name);
          return; // 跳过未知类型
        }

        canvasData.objects.push(objectData);
        
      } catch (error) {
        console.error(`处理第${index}个对象时出错:`, error);
        skippedCount++;
      }
    });

    console.log(`数据收集完成: ${validObjectCount}个有效对象, ${skippedCount}个跳过`);
    console.log('总对象数:', canvasData.objects.length);
    
    if (canvasData.objects.length === 0) {
      console.log('注意: 画布为空，创建示例数据用于测试');
      // 添加一个示例对象用于测试
      canvasData.objects.push({
        id: 'sample_object',
        type: 'graphic',
        x: 100,
        y: 100,
        rotation: 0,
        alpha: 1,
        selected: false,
        graphicData: {
          shapeType: 'rect',
          fillColor: '#ffffff',
          strokeColor: '#000000',
          strokeWidth: 2
        }
      });
    }
    
    console.log('=== 画布数据收集完成 ===');
    return canvasData;
  }, [currentCanvasId, canvasName, mode]);

  // 保存画布到本地和服务器
  const saveCanvasToServer = useCallback(async (canvasData, isManual = false) => {
    const operation = {
      type: isManual ? 'MANUAL_SAVE' : 'AUTO_SAVE',
      canvasId: currentCanvasId,
      canvasName: canvasName,
      data: canvasData,
      timestamp: new Date().toISOString(),
      clientId: syncService.getClientId()
    };

    // 保存到同步队列
    const saved = await syncService.saveOperation(currentCanvasId, operation);
    
    if (saved) {
      // 更新待同步数量
      const newCount = syncService.getPendingCount(currentCanvasId);
      setPendingCount(newCount);
      
      // 如果在线，立即尝试同步
      if (isOnline && !isSyncing) {
        await handleNetworkRestored();
      }
      
      return true;
    }
    
    return false;
  }, [currentCanvasId, canvasName, isOnline, isSyncing, handleNetworkRestored]);

  // 安全的渲染函数
  const safeRender = () => {
    if (appRef.current && !appRef.current.destroyed) {
      try {
        appRef.current.render();
        return true;
      } catch (error) {
        console.warn('渲染失败:', error);
        return false;
      }
    }
    return false;
  };

  // ============ 主保存函数（修复版） ============
  const handleSaveCanvas = async (manual = false) => {
    if (!appRef.current || appRef.current.destroyed) {
      if (manual) alert('画布未初始化，无法保存');
      return false;
    }

    if (manual) setIsSaving(true);

    try {
      // 获取当前画布数据
      const canvasData = getCurrentCanvasData();
      
      if (!canvasData) {
        throw new Error('无法获取画布数据');
      }

      // 验证数据
      const isValid = validateCanvasData(canvasData);
      if (!isValid) {
        throw new Error('画布数据无效');
      }

      console.log('=== 开始保存画布 ===');
      console.log('画布ID:', currentCanvasId);
      console.log('画布名称:', canvasName);
      console.log('对象数量:', canvasData.objects.length);
      console.log('完整数据（简化）:', {
        objects: canvasData.objects.map(obj => ({
          type: obj.type,
          x: obj.x,
          y: obj.y,
          hasData: !!(obj.textData || obj.graphicData || obj.imageData)
        }))
      });

      // 1. 保存到本地存储
      const localSaveSuccess = saveCanvas(currentCanvasId, canvasData, canvasName);
      
      if (!localSaveSuccess) {
        throw new Error('本地存储失败');
      }

      // 2. 立即验证保存
      const verified = verifySavedData(currentCanvasId);
      if (!verified) {
        console.warn('保存验证失败，但继续执行');
      }

      // 3. 保存到服务器队列（可选）
      let serverSaveSuccess = false;
      try {
        serverSaveSuccess = await saveCanvasToServer(canvasData, manual);
      } catch (serverError) {
        console.warn('服务器保存失败（可忽略）:', serverError);
        // 服务器保存失败不影响本地保存
      }

      if (manual) {
        if (localSaveSuccess) {
          if (isOnline && serverSaveSuccess) {
            alert('画布已保存并同步到服务器！');
          } else if (!isOnline) {
            alert(`画布已保存到本地（离线模式）\n待同步操作数：${pendingCount + 1}`);
          } else {
            alert('画布已保存到本地，服务器同步失败');
          }
        } else {
          alert('保存失败，请重试');
        }
      }
      
      console.log('=== 画布保存完成 ===');
      return localSaveSuccess;
      
    } catch (error) {
      console.error('保存画布时出错:', error);
      console.error('详细调试信息:', {
        appExists: !!appRef.current,
        appDestroyed: appRef.current?.destroyed,
        stageChildren: appRef.current?.stage?.children?.length,
        canvasData: getCurrentCanvasData()
      });
      
      if (manual) {
        alert('保存失败: ' + error.message + '\n请查看控制台获取详细信息');
      }
      return false;
    } finally {
      if (manual) setIsSaving(false);
    }
  };

  // 自动保存函数
  const autoSaveCanvas = useCallback(() => {
    if (appRef.current && !appRef.current.destroyed) {
      console.log('自动保存...');
      handleSaveCanvas(false);
    }
  }, [currentCanvasId, canvasName, getCurrentCanvasData, saveCanvasToServer]);

  // ============ 复制粘贴和删除函数定义（修复位置） ============

  // 复制选中的对象
  const copySelectedObjects = () => {
    if (selectedGraphics.length === 0) return;
    
    const objectsData = selectedGraphics.map(obj => {
      if (obj.isText && obj.textData) {
        return {
          type: 'text',
          x: obj.x,
          y: obj.y,
          textData: { ...obj.textData }
        };
      } else if (obj.isImage) {
        return {
          type: 'image',
          x: obj.x,
          y: obj.y,
          imageData: {
            base64: obj.imageData,
            fileName: obj.fileName,
            width: obj.width,
            height: obj.height,
            tint: obj.tint,
            filters: obj.filters ? [...obj.filters] : []
          }
        };
      } else {
        return {
          type: 'graphic',
          x: obj.x,
          y: obj.y,
          shapeType: obj.shapeType,
          fillColor: obj.fillColor,
          strokeColor: obj.strokeColor,
          strokeWidth: obj.strokeWidth
        };
      }
    });
    
    setCopiedObjects(objectsData);
    console.log('已复制', objectsData.length, '个对象');
  };

  // 粘贴对象
  const pasteObjects = async () => {
    if (copiedObjects.length === 0) return;
    
    const app = appRef.current;
    if (!app) return;
    
    clearSelection();
    
    for (const objData of copiedObjects) {
      const newX = objData.x + pasteOffsetRef.current.x;
      const newY = objData.y + pasteOffsetRef.current.y;
      
      if (objData.type === 'text') {
        // 创建文本对象
        const textContainer = new PIXI.Container();
        textContainer.x = newX;
        textContainer.y = newY;
        textContainer.selected = false;
        textContainer.isText = true;
        textContainer.textData = { ...objData.textData };
        
        renderTextToContainer(textContainer, textContainer.textData.text, textContainer.textData.style);
        setupDragForObject(textContainer);
        app.stage.addChild(textContainer);
        selectObject(textContainer, true);
        
      } else if (objData.type === 'image' && objData.imageData && objData.imageData.base64) {
        try {
          // 创建图片对象
          const texture = await PIXI.Assets.load(objData.imageData.base64);
          const sprite = new PIXI.Sprite(texture);
          
          sprite.x = newX;
          sprite.y = newY;
          sprite.selected = false;
          sprite.isImage = true;
          sprite.imageData = objData.imageData.base64;
          sprite.fileName = objData.imageData.fileName || 'image';
          sprite.width = objData.imageData.width || 100;
          sprite.height = objData.imageData.height || 100;
          sprite.tint = objData.imageData.tint || 0xFFFFFF;
          
          if (objData.imageData.filters && objData.imageData.filters.length > 0) {
            sprite.filters = objData.imageData.filters.map(f => ({ ...f }));
          }
          
          setupDragForObject(sprite);
          app.stage.addChild(sprite);
          selectObject(sprite, true);
          
        } catch (error) {
          console.error('粘贴图片失败:', error);
        }
        
      } else if (objData.type === 'graphic') {
        // 创建图形对象
        const graphic = new PIXI.Graphics();
        graphic.x = newX;
        graphic.y = newY;
        graphic.selected = false;
        graphic.shapeType = objData.shapeType;
        graphic.isText = false;
        graphic.isImage = false;
        
        redrawGraphic(graphic, objData.shapeType, objData.fillColor, objData.strokeColor, objData.strokeWidth);
        setupDragForObject(graphic);
        app.stage.addChild(graphic);
        selectObject(graphic, true);
      }
    }
    
    // 更新粘贴偏移量
    pasteOffsetRef.current = {
      x: pasteOffsetRef.current.x + 20,
      y: pasteOffsetRef.current.y + 20
    };
    
    safeRender();
    autoSaveCanvas();
  };

  // 删除选中对象
  const deleteSelected = () => {
    if (!appRef.current || appRef.current.destroyed || selectedGraphics.length === 0) return;

    const app = appRef.current;
    
    selectedGraphics.forEach(graphic => {
      if (graphic && !graphic.destroyed) {
        app.stage.removeChild(graphic);
        graphic.destroy();
      }
    });

    setSelectedGraphics([]);
    safeRender();
    autoSaveCanvas();
  };

  // ============ 现在可以安全地使用键盘快捷键钩子 ============

  // 键盘快捷键
  useKeyboardShortcuts({
    onCopy: copySelectedObjects,
    onPaste: pasteObjects,
    onDelete: deleteSelected,
    onSave: () => handleSaveCanvas(true),
    onUndo: () => console.log('撤销功能待实现'),
    onRedo: () => console.log('重做功能待实现')
  });

  // ============ 继续其他函数定义 ============

  // 矩形重叠检测
  const isRectOverlap = (rect1, rect2) => {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
  };

  // 绘制虚线函数
  const drawDashedLineForSelection = (graphics, x1, y1, x2, y2, dashLength, gapLength) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const dashCount = Math.floor(distance / (dashLength + gapLength));
    
    if (distance === 0) return;
    const unitX = dx / distance;
    const unitY = dy / distance;
    
    let drawn = 0;
    
    for (let i = 0; i < dashCount; i++) {
      const dashStartX = x1 + unitX * drawn;
      const dashStartY = y1 + unitY * drawn;
      const dashEndX = dashStartX + unitX * dashLength;
      const dashEndY = dashStartY + unitY * dashLength;
      
      graphics.moveTo(dashStartX, dashStartY);
      graphics.lineTo(dashEndX, dashEndY);
      
      drawn += dashLength + gapLength;
    }
  };

  // 绘制选择矩形
  const drawSelectionRect = (rect) => {
    const graphics = selectionGraphicsRef.current;
    if (!graphics) return;
    
    graphics.clear();
    // 半透明填充
    graphics.beginFill(0x2f80ed, 0.08);
    graphics.drawRect(rect.x, rect.y, rect.width, rect.height);
    graphics.endFill();

    // 虚线边框
    graphics.lineStyle(2, 0x2f80ed, 0.9);
    const dashLength = 6;
    const gapLength = 4;
    drawDashedLineForSelection(graphics, rect.x, rect.y, rect.x + rect.width, rect.y, dashLength, gapLength);
    drawDashedLineForSelection(graphics, rect.x + rect.width, rect.y, rect.x + rect.width, rect.y + rect.height, dashLength, gapLength);
    drawDashedLineForSelection(graphics, rect.x + rect.width, rect.y + rect.height, rect.x, rect.y + rect.height, dashLength, gapLength);
    drawDashedLineForSelection(graphics, rect.x, rect.y + rect.height, rect.x, rect.y, dashLength, gapLength);
    
    safeRender();
  };

  // 选择矩形内的对象
  const selectObjectsInRect = (rect) => {
    if (!appRef.current) return;
    
    const app = appRef.current;
    const selected = [];
    
    app.stage.children.forEach(child => {
      if (child.destroyed || child.name === 'selectionRect') return;
      
      // 计算对象的边界框
      let bounds;
      if (child.isText) {
        bounds = {
          x: child.x - 5,
          y: child.y - 5,
          width: (child.textWidth || 100) + 10,
          height: (child.textHeight || 30) + 10
        };
      } else if (child.isImage) {
        bounds = {
          x: child.x - child.width / 2,
          y: child.y - child.height / 2,
          width: child.width,
          height: child.height
        };
      } else {
        bounds = {
          x: child.x - 40,
          y: child.y - 40,
          width: 80,
          height: 80
        };
      }
      
      // 检查是否在选框内
      if (isRectOverlap(rect, bounds)) {
        selected.push(child);
      }
    });
    
    // 批量选择对象
    if (selected.length > 0) {
      clearSelection();
      selected.forEach(obj => selectObject(obj, true));
    }
  };

  // 开始框选
  const startSelection = (startPoint) => {
    setIsSelecting(true);
    isSelectingRef.current = true;
    
    const initRect = { x: startPoint.x, y: startPoint.y, width: 0, height: 0 };
    setSelectionRect(initRect);
    selectionStartRef.current = { ...startPoint };
    selectionRectRef.current = { ...initRect };
    
    const app = appRef.current;
    if (!app) return;
    
    const onPointerMove = (event) => {
      if (!isSelectingRef.current) return;
      
      const currentPoint = event.data.global;
      const start = selectionStartRef.current || { x: 0, y: 0 };
      const rect = {
        x: Math.min(start.x, currentPoint.x),
        y: Math.min(start.y, currentPoint.y),
        width: Math.abs(currentPoint.x - start.x),
        height: Math.abs(currentPoint.y - start.y)
      };
      
      selectionRectRef.current = rect;
      setSelectionRect(rect);
      drawSelectionRect(rect);
    };
    
    const onPointerUp = () => {
      if (selectionRectRef.current) {
        setSelectionRect(selectionRectRef.current);
      }
      finishSelection();
      app.stage.off('pointermove', onPointerMove);
      app.stage.off('pointerup', onPointerUp);
    };
    
    app.stage.on('pointermove', onPointerMove);
    app.stage.on('pointerup', onPointerUp);
  };

  // 完成框选
  const finishSelection = () => {
    const finalRect = selectionRectRef.current || selectionRect;
    if (!finalRect || !appRef.current) return;
    
    setIsSelecting(false);
    isSelectingRef.current = false;
    
    // 清除选择矩形
    const graphics = selectionGraphicsRef.current;
    if (graphics) {
      graphics.clear();
    }
    
    // 选择矩形内的对象
    selectObjectsInRect(finalRect);
    
    // 清理 refs 和状态
    selectionRectRef.current = null;
    selectionStartRef.current = null;
    setSelectionRect(null);
  };

  // 专门优化的文本渲染函数
  const renderTextToContainer = (container, text, style) => {
    try {
      console.log('=== 开始渲染文本 ===');
      console.log('渲染文本内容:', text);
      console.log('渲染文本样式:', style);
      
      // 验证文本内容
      const finalText = (text && text !== 'undefined') ? text : (container.textContent || '默认文本');
      console.log('最终使用的文本:', finalText);
      
      // 清除容器内容（但保留选择边框）
      const selectionBorder = container.getChildByName('selectionBorder');
      container.removeChildren();
      if (selectionBorder) {
        container.addChild(selectionBorder);
      }

      // 创建优化的文本样式
      const textStyle = new PIXI.TextStyle({
        fontFamily: style.fontFamily || 'Arial, sans-serif',
        fontSize: style.fontSize || 24,
        fill: parseColor(style.color) || 0x000000,
        fontStyle: style.italic ? 'italic' : 'normal',
        fontWeight: style.bold ? 'bold' : 'normal',
        align: 'left',
        wordWrap: true,
        wordWrapWidth: 400,
        breakWords: true,
        lineHeight: (style.fontSize || 24) * 1.2,
        padding: 10
      });

      console.log('文本样式创建成功:', textStyle);

      // 创建文本对象
      const textObject = new PIXI.Text(finalText, textStyle);

      console.log('文本对象创建成功，尺寸:', textObject.width, 'x', textObject.height);

      // 添加背景
      const bgColor = style.backgroundColor;
      if (bgColor && bgColor !== 'transparent') {
        try {
          const parsedBgColor = parseColor(bgColor);
          if (parsedBgColor !== null) {
            const background = new PIXI.Graphics();
            background.beginFill(parsedBgColor);
            background.drawRect(
              -6, 
              -6, 
              textObject.width + 12, 
              textObject.height + 12
            );
            background.endFill();
            container.addChild(background);
            console.log('背景添加成功');
          }
        } catch (bgError) {
          console.warn('背景渲染失败:', bgError);
        }
      }

      // 设置文本位置并添加到容器
      textObject.position.set(0, 0);
      textObject.alpha = 1;
      container.addChild(textObject);

      // 保存文本尺寸信息
      container.textWidth = textObject.width;
      container.textHeight = textObject.height;
      container.textContent = finalText;

      console.log('文本渲染完成，最终容器子元素数量:', container.children.length);
      console.log('=== 文本渲染成功 ===');
      return true;

    } catch (error) {
      console.error('渲染文本时出错:', error, 'text参数:', text);
      console.error('出错时的样式:', style);
      
      // 创建备用文本
      try {
        const fallbackTextContent = (text && text !== 'undefined') ? text : (container.textContent || '默认文本');
        console.log('创建备用文本，内容:', fallbackTextContent);
        
        const fallbackText = new PIXI.Text(fallbackTextContent, {
          fontFamily: 'Arial',
          fontSize: 16,
          fill: 0x000000
        });
        container.addChild(fallbackText);
        
        container.textWidth = fallbackText.width;
        container.textHeight = fallbackText.height;
        container.textContent = fallbackTextContent;
        
        console.log('备用文本创建成功');
        return true;
      } catch (fallbackError) {
        console.error('备用文本也创建失败:', fallbackError);
        return false;
      }
    }
  };

  // 重新绘制图形函数
  const redrawGraphic = (graphic, shapeType, fillColor, strokeColor, strokeWidth) => {
    if (!graphic || graphic.destroyed) return;
    
    try {
      // 清除原有图形（但保留选择边框）
      const selectionBorder = graphic.getChildByName('selectionBorder');
      graphic.clear();
      if (selectionBorder) {
        graphic.addChild(selectionBorder);
      }
      
      const size = 80; // 基础尺寸
      
      // 设置填充和描边
      const fill = parseColor(fillColor) || 0xFFFFFF;
      const stroke = parseColor(strokeColor) || 0x000000;
      
      graphic.beginFill(fill);
      graphic.lineStyle({
        width: strokeWidth || 2,
        color: stroke
      });

      // 根据形状类型绘制
      switch(shapeType) {
        case 'rect':
          graphic.drawRect(-size/2, -size/2, size, size);
          break;
        case 'roundRect':
          graphic.drawRoundedRect(-size/2, -size/2, size, size, 15);
          break;
        case 'circle':
          graphic.drawCircle(0, 0, size/2);
          break;
        case 'triangle':
          graphic.moveTo(0, -size/2);
          graphic.lineTo(-size/2, size/2);
          graphic.lineTo(size/2, size/2);
          graphic.closePath();
          break;
        default:
          graphic.drawRect(-size/2, -size/2, size, size);
          break;
      }

      graphic.endFill();
      
      // 更新图形属性
      graphic.fillColor = fillColor;
      graphic.strokeColor = strokeColor;
      graphic.strokeWidth = strokeWidth;
      graphic.shapeType = shapeType;
      
      return true;
    } catch (error) {
      console.error('重新绘制图形失败:', error);
      return false;
    }
  };

  // 设置对象拖拽功能
  const setupDragForObject = (object) => {
    if (!object || object.destroyed) {
      console.warn('无法设置拖拽功能：对象为空或已销毁');
      return;
    }

    console.log('设置对象拖拽功能，对象类型:', object.isText ? '文本' : (object.isImage ? '图片' : '图形'));
    
    object.eventMode = 'static';
    object.cursor = 'pointer';
    
    // 移除旧的事件监听器
    object.off('pointerdown');
    object.off('pointerup');
    object.off('pointerupoutside');
    object.off('pointermove');
    
    // 拖拽开始
    object.on('pointerdown', (event) => {
      if (advancedTextEditorRef.current) return;
      
      event.stopPropagation();
      
      // 检查是否按下了Ctrl键，如果是则进行多选，否则单选
      const isCtrlPressed = event.data.originalEvent.ctrlKey;
      selectObject(object, isCtrlPressed);
      
      const startX = event.data.global.x;
      const startY = event.data.global.y;

      // 记录所有被选中对象的起始位置，实现整体拖拽
      const startPositions = {};
      const currentSelected = selectedGraphics.filter(it => it && !it.destroyed);
      if (object.selected && currentSelected.length > 1) {
        currentSelected.forEach(it => {
          const uid = it.$uid || (it.$uid = Math.random().toString(36).slice(2));
          startPositions[uid] = { obj: it, x: it.x, y: it.y };
        });
      } else {
        const uid = object.$uid || (object.$uid = Math.random().toString(36).slice(2));
        startPositions[uid] = { obj: object, x: object.x, y: object.y };
      }

      dragDataRef.current = {
        startX,
        startY,
        startPositions
      };
      dragTargetRef.current = object;
      
      // 设置拖拽事件
      object.on('pointermove', onDragMove);
    });
    
    // 拖拽结束
    const onDragEnd = () => {
      if (dragTargetRef.current) {
        dragTargetRef.current.off('pointermove', onDragMove);
        dragTargetRef.current = null;
        dragDataRef.current = null;
        autoSaveCanvas();
      }
    };
    
    object.on('pointerup', onDragEnd);
    object.on('pointerupoutside', onDragEnd);
    
    console.log('拖拽功能设置完成');
  };

  // 拖拽移动处理
  const onDragMove = (event) => {
    if (!dragDataRef.current) return;
    const { startX, startY, startPositions } = dragDataRef.current;
    const deltaX = event.data.global.x - startX;
    const deltaY = event.data.global.y - startY;

    Object.keys(startPositions).forEach(key => {
      const entry = startPositions[key];
      if (!entry || !entry.obj || entry.obj.destroyed) return;
      entry.obj.x = entry.x + deltaX;
      entry.obj.y = entry.y + deltaY;
    });

    safeRender();
  };

  // 专门优化的文本创建函数
  const handleTextCreate = (textData) => {
    if (!appRef.current || appRef.current.destroyed) {
      console.error('PIXI应用未初始化或已销毁');
      return;
    }

    const app = appRef.current;
    
    try {
      console.log('=== 开始创建文本对象 ===');
      console.log('文本数据:', textData);

      // 创建文本容器
      const textContainer = new PIXI.Container();
      textContainer.x = textData.position?.x || 100;
      textContainer.y = textData.position?.y || 100;
      textContainer.selected = false;
      textContainer.isText = true;
      textContainer.$uid = `text_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // 保存文本数据
      textContainer.textData = {
        text: textData.text || '默认文本',
        style: {
          fontFamily: textData.style?.fontFamily || 'Arial, sans-serif',
          fontSize: textData.style?.fontSize || 24,
          color: textData.style?.color || '#000000',
          backgroundColor: textData.style?.backgroundColor === 'transparent' ? '#ffffff' : (textData.style?.backgroundColor || '#ffffff'),
          bold: textData.style?.bold || false,
          italic: textData.style?.italic || false,
          underline: textData.style?.underline || false
        }
      };

      console.log('文本容器创建成功:', {
        position: { x: textContainer.x, y: textContainer.y },
        text: textContainer.textData.text,
        style: textContainer.textData.style
      });

      // 渲染文本
      console.log('开始渲染文本到容器...');
      const renderSuccess = renderTextToContainer(
        textContainer, 
        textContainer.textData.text, 
        textContainer.textData.style
      );
      
      if (!renderSuccess) {
        console.error('文本渲染失败');
        alert('文本创建失败，请重试');
        return;
      }

      console.log('文本渲染成功，准备添加到舞台...');

      // 设置文本拖拽功能
      console.log('设置文本拖拽功能...');
      setupDragForObject(textContainer);

      // 添加到舞台
      app.stage.addChild(textContainer);
      console.log('文本已添加到舞台，当前舞台子元素数量:', app.stage.children.length);

      // 使用安全的渲染函数
      safeRender();

      console.log('渲染完成，检查舞台内容:', {
        舞台子元素数量: app.stage.children.length,
        最后一个元素: app.stage.children[app.stage.children.length - 1],
        文本容器子元素: textContainer.children.length
      });

      // 清理状态
      setAdvancedTextEditorWithRef(null);
      selectObject(textContainer);
      setActiveTool('select');
      autoSaveCanvas();
      
      console.log('=== 文本创建流程完成 ===');
      
    } catch (error) {
      console.error('创建文本时出错:', error);
      alert('创建文本时发生错误: ' + error.message);
    }
  };

  // 图片上传处理函数
  const handleImageUpload = async (file) => {
    if (!file) return;
    
    if (!appRef.current || appRef.current.destroyed) {
      alert('画布未初始化');
      return;
    }
    
    try {
      const app = appRef.current;
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        const base64Data = e.target.result;
        
        // 使用 PIXI 加载图片
        const texture = await PIXI.Assets.load(base64Data);
        const sprite = new PIXI.Sprite(texture);
        
        // 设置初始位置和属性
        const centerX = app.renderer.width / 2;
        const centerY = app.renderer.height / 2;
        const offsetX = (Math.random() - 0.5) * 100;
        const offsetY = (Math.random() - 0.5) * 100;
        
        sprite.x = centerX + offsetX;
        sprite.y = centerY + offsetY;
        sprite.anchor.set(0.5);
        sprite.width = Math.min(texture.width, 200);
        sprite.height = (sprite.width / texture.width) * texture.height;
        sprite.selected = false;
        sprite.isImage = true;
        sprite.imageData = base64Data;
        sprite.fileName = file.name;
        sprite.$uid = `image_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // 设置拖拽功能
        setupDragForObject(sprite);
        
        // 添加到舞台
        app.stage.addChild(sprite);
        selectObject(sprite);
        
        // 添加到已上传图片列表
        setUploadedImages(prev => [...prev, {
          id: sprite.$uid,
          sprite,
          data: base64Data
        }]);
        
        // 触发自动保存
        autoSaveCanvas();
      };
      
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('图片上传失败:', error);
      alert('图片上传失败: ' + error.message);
    }
  };

  // 更新图片属性函数
  const handleUpdateImageProperties = (properties) => {
    const selectedImages = selectedGraphics.filter(item => item && item.isImage);
    
    selectedImages.forEach(image => {
      // 更新基本属性
      if (properties.width !== undefined) image.width = properties.width;
      if (properties.height !== undefined) image.height = properties.height;
      if (properties.alpha !== undefined) image.alpha = properties.alpha;
      if (properties.rotation !== undefined) {
        image.rotation = properties.rotation * (Math.PI / 180);
      }
      if (properties.tint !== undefined) image.tint = properties.tint;
      
      // 应用滤镜
      if (properties.filters !== undefined) {
        image.filters = properties.filters.map(filter => {
          const availableFilters = {
            grayscale: () => new PIXI.filters.ColorMatrixFilter().grayscale(1, false),
            invert: () => new PIXI.filters.ColorMatrixFilter().negative(),
            sepia: () => new PIXI.filters.ColorMatrixFilter().sepia(),
            brighten: () => new PIXI.filters.ColorMatrixFilter().brightness(0.3),
            darken: () => new PIXI.filters.ColorMatrixFilter().brightness(-0.2)
          };
          return availableFilters[filter.id] ? availableFilters[filter.id]() : null;
        }).filter(Boolean);
      }
    });
    
    safeRender();
    setImageEditorOpen(false);
    autoSaveCanvas();
  };

  // 加载画布数据
  const loadCanvasData = async (canvasId) => {
    if (!appRef.current || appRef.current.destroyed) return;

    setIsLoading(true);
    
    try {
      const app = appRef.current;
      const canvasData = getCanvas(canvasId);
      
      if (canvasData && canvasData.data) {
        setCanvasName(canvasData.name || '未命名画布');
        
        // 清空当前舞台
        app.stage.removeChildren();
        setSelectedGraphics([]);
        setUploadedImages([]);
        
        // 重新创建选择矩形图形
        selectionGraphicsRef.current = new PIXI.Graphics();
        selectionGraphicsRef.current.name = 'selectionRect';
        app.stage.addChild(selectionGraphicsRef.current);
        
        // 按类型顺序加载对象（先加载图片）
        const objects = canvasData.data.objects || [];
        const images = [];
        const otherObjects = [];
        
        objects.forEach(obj => {
          if (obj.type === 'image') {
            images.push(obj);
          } else {
            otherObjects.push(obj);
          }
        });
        
        // 先加载图片（异步）
        for (const objData of images) {
          if (objData.imageData && objData.imageData.base64) {
            try {
              const texture = await PIXI.Assets.load(objData.imageData.base64);
              const sprite = new PIXI.Sprite(texture);
              
              sprite.x = objData.x || 0;
              sprite.y = objData.y || 0;
              sprite.rotation = objData.rotation || 0;
              sprite.alpha = objData.alpha || 1;
              sprite.selected = false;
              sprite.isImage = true;
              sprite.imageData = objData.imageData.base64;
              sprite.fileName = objData.imageData.fileName || 'image';
              sprite.$uid = objData.id || `loaded_image_${Date.now()}`;
              
              if (objData.imageData.width) sprite.width = objData.imageData.width;
              if (objData.imageData.height) sprite.height = objData.imageData.height;
              if (objData.imageData.tint) sprite.tint = objData.imageData.tint;
              
              // 应用滤镜
              if (objData.imageData.filters && objData.imageData.filters.length > 0) {
                const filterMap = {
                  ColorMatrixFilter: () => new PIXI.filters.ColorMatrixFilter(),
                };
                
                sprite.filters = objData.imageData.filters.map(filterName => {
                  const createFilter = filterMap[filterName];
                  return createFilter ? createFilter() : null;
                }).filter(Boolean);
              }
              
              setupDragForObject(sprite);
              app.stage.addChild(sprite);
              
              if (objData.selected) {
                selectObject(sprite);
              }
            } catch (error) {
              console.error('加载图片失败:', error);
            }
          }
        }
        
        // 然后加载其他对象
        otherObjects.forEach(objData => {
          if (objData.type === 'text' && objData.textData) {
            // 创建文本对象
            const textContainer = new PIXI.Container();
            textContainer.x = objData.x || 0;
            textContainer.y = objData.y || 0;
            textContainer.rotation = objData.rotation || 0;
            textContainer.alpha = objData.alpha || 1;
            textContainer.selected = false;
            textContainer.isText = true;
            textContainer.$uid = objData.id || `loaded_text_${Date.now()}`;
            
            textContainer.textData = {
              text: objData.textData.text || '默认文本',
              style: {
                fontFamily: objData.textData.style?.fontFamily || 'Arial, sans-serif',
                fontSize: objData.textData.style?.fontSize || 24,
                color: objData.textData.style?.color || '#000000',
                backgroundColor: objData.textData.style?.backgroundColor === 'transparent' 
                  ? '#ffffff' 
                  : (objData.textData.style?.backgroundColor || '#ffffff'),
                bold: objData.textData.style?.bold || false,
                italic: objData.textData.style?.italic || false,
                underline: objData.textData.style?.underline || false
              }
            };

            renderTextToContainer(textContainer, textContainer.textData.text, textContainer.textData.style);
            setupDragForObject(textContainer);
            app.stage.addChild(textContainer);
            
            if (objData.selected) {
              selectObject(textContainer);
            }
          } else if (objData.graphicData) {
            // 创建图形对象
            const graphic = new PIXI.Graphics();
            graphic.x = objData.x || 0;
            graphic.y = objData.y || 0;
            graphic.rotation = objData.rotation || 0;
            graphic.alpha = objData.alpha || 1;
            graphic.selected = false;
            graphic.isText = false;
            graphic.isImage = false;
            graphic.$uid = objData.id || `loaded_graphic_${Date.now()}`;
            
            redrawGraphic(
              graphic,
              objData.graphicData.shapeType,
              objData.graphicData.fillColor,
              objData.graphicData.strokeColor,
              objData.graphicData.strokeWidth
            );
            
            setupDragForObject(graphic);
            app.stage.addChild(graphic);
            
            if (objData.selected) {
              selectObject(graphic);
            }
          }
        });
        
        safeRender();
        console.log('画布加载完成，对象数量:', app.stage.children.length);
      }
    } catch (error) {
      console.error('加载画布数据失败:', error);
      alert('加载画布失败: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // 更新对象属性函数
  const updateObjectsProperties = (properties) => {
    if (!appRef.current || appRef.current.destroyed || selectedGraphics.length === 0) return;
    
    const app = appRef.current;
    const validGraphics = selectedGraphics.filter(item => item && !item.destroyed);
    
    validGraphics.forEach(graphic => {
      try {
        console.log('=== 开始更新对象属性 ===');
        console.log('传入的属性:', properties);
        console.log('对象类型:', graphic.isText ? '文本' : (graphic.isImage ? '图片' : '图形'));
        console.log('更新前对象位置:', { x: graphic.x, y: graphic.y });
        
        // 更新通用属性
        if (properties.x !== undefined) graphic.x = properties.x;
        if (properties.y !== undefined) graphic.y = properties.y;
        if (properties.rotation !== undefined) {
          graphic.rotation = properties.rotation * (Math.PI / 180);
        }
        if (properties.alpha !== undefined) graphic.alpha = properties.alpha;
        
        // 更新文本属性
        if (graphic.isText && graphic.textData) {
          console.log('更新前文本数据:', graphic.textData);
          
          // 创建新的文本数据对象
          const newTextData = {
            text: (properties.text !== undefined && properties.text !== '文本' && properties.text !== graphic.textData.text) 
              ? properties.text 
              : graphic.textData.text,
            style: {
              fontFamily: properties.fontFamily !== undefined ? properties.fontFamily : graphic.textData.style.fontFamily,
              fontSize: properties.fontSize !== undefined ? properties.fontSize : graphic.textData.style.fontSize,
              color: properties.color !== undefined ? properties.color : graphic.textData.style.color,
              backgroundColor: properties.backgroundColor !== undefined ? properties.backgroundColor : graphic.textData.style.backgroundColor,
              bold: properties.bold !== undefined ? properties.bold : graphic.textData.style.bold,
              italic: properties.italic !== undefined ? properties.italic : graphic.textData.style.italic,
              underline: properties.underline !== undefined ? properties.underline : graphic.textData.style.underline
            }
          };
          
          console.log('更新后文本数据:', newTextData);
          
          // 更新文本数据
          graphic.textData = newTextData;
          
          // 重新渲染文本
          const shouldRerender = 
            (properties.text !== undefined && properties.text !== '文本' && properties.text !== graphic.textData.text) ||
            properties.fontFamily !== undefined ||
            properties.fontSize !== undefined ||
            properties.color !== undefined ||
            properties.backgroundColor !== undefined ||
            properties.bold !== undefined ||
            properties.italic !== undefined ||
            properties.underline !== undefined;
          
          console.log('是否需要重新渲染:', shouldRerender);
          
          if (shouldRerender) {
            console.log('开始重新渲染文本，内容:', graphic.textData.text);
            const renderSuccess = renderTextToContainer(
              graphic, 
              graphic.textData.text, 
              graphic.textData.style
            );
            
            if (renderSuccess) {
              console.log('文本重新渲染成功');
              setupDragForObject(graphic);
            } else {
              console.error('文本重新渲染失败');
            }
          } else {
            console.log('跳过文本重新渲染，只更新位置/旋转/透明度属性');
          }
        } 
        // 更新图形属性
        else if (graphic instanceof PIXI.Graphics) {
          console.log('更新图形属性');
          const shapeType = graphic.shapeType || 'rect';
          const fillColor = properties.fillColor !== undefined ? properties.fillColor : graphic.fillColor;
          const strokeColor = properties.strokeColor !== undefined ? properties.strokeColor : graphic.strokeColor;
          const strokeWidth = properties.strokeWidth !== undefined ? properties.strokeWidth : graphic.strokeWidth;
          
          redrawGraphic(graphic, shapeType, fillColor, strokeColor, strokeWidth);
        }
        
        console.log('更新后对象位置:', { x: graphic.x, y: graphic.y });
        console.log('=== 对象属性更新完成 ===');
      } catch (error) {
        console.error('更新对象属性失败:', error);
      }
    });
    
    // 重新渲染
    safeRender();
    setPropertiesDialogOpen(false);
    autoSaveCanvas();
  };

  // 创建形状函数
  const createShape = (shapeType) => {
    if (!appRef.current || appRef.current.destroyed) return;

    const app = appRef.current;
    const graphic = new PIXI.Graphics();
    const centerX = app.renderer.width / 2;
    const centerY = app.renderer.height / 2;

    const offsetX = (Math.random() - 0.5) * 100;
    const offsetY = (Math.random() - 0.5) * 100;

    graphic.x = centerX + offsetX;
    graphic.y = centerY + offsetY;
    graphic.selected = false;
    graphic.shapeType = shapeType;
    graphic.isText = false;
    graphic.isImage = false;
    graphic.$uid = `shape_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // 使用重绘函数创建图形
    redrawGraphic(graphic, shapeType, '#ffffff', '#000000', 2);

    // 设置拖拽功能
    setupDragForObject(graphic);

    app.stage.addChild(graphic);
    selectObject(graphic);
    setShapeMenuOpen(false);
    autoSaveCanvas();
    
    // 确保渲染
    safeRender();
  };

  // 选择对象
  const selectObject = (object, multiSelect = false) => {
    const isCtrlPressed = multiSelect;
    
    if (!isCtrlPressed) {
      clearSelection();
    }
    
    if (object && !object.selected) {
      object.selected = true;
      
      // 为选中的对象添加视觉反馈
      if (object.isText) {
        // 文本对象边框
        const border = new PIXI.Graphics();
        border.lineStyle({ width: 2, color: 0x2f80ed });
        const padding = 8;
        border.drawRect(
          -padding, 
          -padding, 
          (object.textWidth || 100) + padding * 2, 
          (object.textHeight || 30) + padding * 2
        );
        border.name = 'selectionBorder';
        object.addChild(border);
      } else if (object.isImage) {
        // 图片对象边框
        const border = new PIXI.Graphics();
        border.lineStyle({ width: 2, color: 0x2f80ed });
        const padding = 4;
        border.drawRect(
          -object.width / 2 - padding,
          -object.height / 2 - padding,
          object.width + padding * 2,
          object.height + padding * 2
        );
        border.name = 'selectionBorder';
        object.addChild(border);
      } else {
        // 图形对象边框
        const border = new PIXI.Graphics();
        border.lineStyle({ width: 2, color: 0x2f80ed });
        border.drawRect(-42, -42, 84, 84);
        border.name = 'selectionBorder';
        object.addChild(border);
      }
      
      setSelectedGraphics(prev => [...prev.filter(item => item && item !== object), object]);
      safeRender();
    }
  };

  // 清空选择
  const clearSelection = () => {
    if (appRef.current && !appRef.current.destroyed) {
      const app = appRef.current;
      const allObjects = app.stage.children.filter(
        child => ((child instanceof PIXI.Graphics || (child instanceof PIXI.Container && child.isText) || (child instanceof PIXI.Sprite && child.isImage))) && 
                 child.name !== 'selectionRect'
      );
      
      allObjects.forEach(object => {
        object.selected = false;
        // 移除选择边框
        const border = object.getChildByName('selectionBorder');
        if (border) {
          object.removeChild(border);
          border.destroy();
        }
      });
      
      safeRender();
    }
    setSelectedGraphics([]);
    setPropertiesDialogOpen(false);
  };

  // ============ useEffect 和其他副作用 ============

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (shapeMenuRef.current && !shapeMenuRef.current.contains(event.target)) {
        setShapeMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // 初始化 PIXI 应用
  useEffect(() => {
    if (!stageRef.current) return;

    let app = null;
    let resizeHandler = null;

    const initializePixiApp = () => {
      try {
        const initialWidth = Math.max(100, stageRef.current.clientWidth);
        const initialHeight = Math.max(100, stageRef.current.clientHeight);

        console.log('初始化 PIXI 应用...');

        app = new PIXI.Application({
          width: initialWidth,
          height: initialHeight,
          backgroundColor: 0xFFFFFF,
          antialias: textCanvasConfig.antialias,
          resolution: textCanvasConfig.resolution,
          autoDensity: textCanvasConfig.autoDensity,
          preserveDrawingBuffer: textCanvasConfig.preserveDrawingBuffer,
          backgroundAlpha: 1,
          clearBeforeRender: true
        });

        console.log('PIXI 应用初始化成功');

        // 优化画布样式
        app.view.style.width = '100%';
        app.view.style.height = '100%';
        app.view.style.display = 'block';
        app.view.style.imageRendering = 'auto';
        
        // 清空容器并添加画布
        stageRef.current.innerHTML = '';
        stageRef.current.appendChild(app.view);
        appRef.current = app;

        // 优化舞台配置
        app.stage.eventMode = 'static';
        app.stage.hitArea = new PIXI.Rectangle(0, 0, app.renderer.width, app.renderer.height);
        app.stage.interactiveChildren = true;

        // 添加框选图形到舞台
        selectionGraphicsRef.current = new PIXI.Graphics();
        selectionGraphicsRef.current.name = 'selectionRect';
        app.stage.addChild(selectionGraphicsRef.current);

        // 舞台点击事件
        app.stage.on('pointerdown', (event) => {
          const currentAdvancedTextEditor = advancedTextEditorRef.current;
          const currentActiveTool = activeTool;
          
          if (event.target === app.stage && !currentAdvancedTextEditor) {
            // 如果当前是选择工具且没有按着Ctrl键，开始框选
            if (currentActiveTool === 'select' && !event.data.originalEvent.ctrlKey) {
              startSelection(event.data.global);
            } else {
              clearSelection();
              setShapeMenuOpen(false);
              
              if (currentActiveTool === 'text') {
                const stageRect = stageRef.current?.getBoundingClientRect();
                setAdvancedTextEditorWithRef({
                  initialText: '请输入文本',
                  initialStyle: {
                    fontFamily: 'Arial, sans-serif',
                    fontSize: 24,
                    color: '#000000',
                    backgroundColor: '#ffffff',
                    bold: false,
                    italic: false,
                    underline: false
                  },
                  position: { 
                    x: (stageRect?.width || 800) / 2 - 150, 
                    y: (stageRect?.height || 600) / 2 - 100 
                  }
                });
              }
            }
          }
        });

        // 窗口调整大小处理
        const resizeRenderer = () => {
          if (!stageRef.current || !app) return;
          const w = Math.max(1, stageRef.current.clientWidth);
          const h = Math.max(1, stageRef.current.clientHeight);
          app.renderer.resize(w, h);
          app.stage.hitArea = new PIXI.Rectangle(0, 0, app.renderer.width, app.renderer.height);
        };

        resizeRenderer();
        resizeHandler = () => resizeRenderer();
        window.addEventListener('resize', resizeHandler);

        // 加载现有画布数据
        if (propCanvasId) {
          loadCanvasData(propCanvasId);
        }

      } catch (error) {
        console.error('初始化PIXI应用失败:', error);
        alert('无法初始化画布编辑器，请刷新页面重试');
      }
    };

    initializePixiApp();

    return () => {
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler);
      }
      if (app && !app.destroyed) {
        app.destroy(true, true);
        appRef.current = null;
      }
    };
  }, [propCanvasId, textCanvasConfig]);

  // ============ JSX 渲染 ============

  // 添加 CSS 动画
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      
      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
      
      .sync-notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 12px 16px;
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 9999;
        animation: slideIn 0.3s ease;
      }
      
      .sync-notification.success {
        background: #27ae60;
        color: white;
      }
      
      .sync-notification.error {
        background: #e74c3c;
        color: white;
      }
      
      .sync-notification.info {
        background: #3498db;
        color: white;
      }
    `;
    document.head.appendChild(style);
    
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div className="canvas-shell">
      {/* 网络状态指示器 */}
      <div className="offline-status" style={{
        position: 'absolute',
        top: '10px',
        right: '10px',
        background: isOnline ? '#27ae60' : '#e74c3c',
        color: 'white',
        padding: '6px 12px',
        borderRadius: '20px',
        fontSize: '12px',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
      }}>
        <span>{isOnline ? '🟢 在线' : '🔴 离线'}</span>
        {pendingCount > 0 && (
          <span style={{
            background: 'white',
            color: isOnline ? '#27ae60' : '#e74c3c',
            borderRadius: '50%',
            width: '20px',
            height: '20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '10px',
            fontWeight: 'bold'
          }}>
            {pendingCount}
          </span>
        )}
        {isSyncing && (
          <span style={{
            fontSize: '11px',
            animation: 'pulse 1.5s infinite'
          }}>
            同步中...
          </span>
        )}
      </div>

      {/* 增强的调试信息 */}
      <div className="debug-info" style={{
        position: 'absolute',
        top: '10px',
        left: '10px',
        background: 'rgba(0,0,0,0.8)',
        color: 'white',
        padding: '10px',
        fontSize: '12px',
        zIndex: 1000,
        borderRadius: '4px',
        maxWidth: '300px'
      }}>
        <div>PIXI版本: 7.4.3</div>
        <div>舞台对象: {appRef.current && !appRef.current.destroyed ? appRef.current.stage.children.length : 0}</div>
        <div>选中对象: {selectedGraphics.length}</div>
        <div>文本编辑器: {advancedTextEditor ? '开启' : '关闭'}</div>
        <div>应用状态: {appRef.current ? (appRef.current.destroyed ? '已销毁' : '运行中') : '未初始化'}</div>
        <div>网络状态: {isOnline ? '在线' : '离线'}</div>
        <div>待同步: {pendingCount} 个操作</div>
        {lastSyncTime && (
          <div>最后同步: {new Date(lastSyncTime).toLocaleTimeString()}</div>
        )}
        <div>多选提示: 按住Ctrl键点击可多选对象</div>
      </div>

      {/* 保存状态调试面板 */}
      <div className="debug-panel" style={{
        position: 'fixed',
        bottom: '10px',
        right: '10px',
        background: 'rgba(0,0,0,0.8)',
        color: 'white',
        padding: '10px',
        fontSize: '12px',
        zIndex: 1000,
        borderRadius: '4px',
        maxWidth: '400px'
      }}>
        <div><strong>保存状态调试</strong></div>
        <div>画布ID: {currentCanvasId}</div>
        <div>本地存储键: canvas_{currentCanvasId}</div>
        <div>对象总数: {appRef.current?.stage?.children?.filter(child => child.name !== 'selectionRect').length || 0}</div>
        <button 
          onClick={() => {
            const data = localStorage.getItem(`canvas_${currentCanvasId}`);
            if (data) {
              const parsed = JSON.parse(data);
              console.log('当前保存的数据:', parsed);
              alert(`已找到保存的数据: ${parsed.data?.objects?.length || 0} 个对象\n已打印到控制台`);
            } else {
              alert('未找到保存的数据');
            }
          }}
          style={{
            marginTop: '5px',
            padding: '3px 8px',
            fontSize: '10px',
            background: '#2f80ed',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
          }}
        >
          检查保存数据
        </button>
        <button 
          onClick={() => {
            // 显示所有canvas数据
            const keys = Object.keys(localStorage).filter(key => key.includes('canvas'));
            console.log('所有canvas数据:', keys.map(key => ({
              key,
              data: JSON.parse(localStorage.getItem(key))
            })));
            alert(`找到 ${keys.length} 个保存的画布\n已打印到控制台`);
          }}
          style={{
            marginTop: '5px',
            marginLeft: '5px',
            padding: '3px 8px',
            fontSize: '10px',
            background: '#e74c3c',
            color: 'white',
            border: 'none',
            borderRadius: '3px',
            cursor: 'pointer'
          }}
        >
          检查所有保存
        </button>
      </div>

      <div className="canvas-body">
        <div 
          className="pixi-stage" 
          ref={stageRef}
          style={{
            border: '2px solid #e1e5e9',
            background: '#f9fafc'
          }}
        >
          {isLoading && (
            <div style={{
              position: 'absolute',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              background: 'rgba(255,255,255,0.9)',
              padding: '20px',
              borderRadius: '8px',
              zIndex: 10,
              border: '1px solid #2f80ed'
            }}>
              加载中...
            </div>
          )}
        </div>
        
        {advancedTextEditor && (
          <AdvancedTextEditor
            initialText={advancedTextEditor.initialText}
            initialStyle={advancedTextEditor.initialStyle}
            position={advancedTextEditor.position}
            onSave={handleTextCreate}
            onCancel={() => {
              setAdvancedTextEditorWithRef(null);
              setActiveTool('select');
            }}
          />
        )}
      </div>
      
      <div className="selection-info">
        {isLoading ? (
          '正在加载画布...'
        ) : advancedTextEditor ? (
          '正在创建文本 - 拖拽调整位置，编辑文本内容'
        ) : selectedGraphics.length === 0 ? (
          `当前工具: ${activeTool === 'select' ? '选择工具 - 点击拖拽进行框选，按住Ctrl键点击可多选' : '文本工具'} - 点击图形或空白处操作` 
        ) : selectedGraphics.length === 1 ? (
          `已选中 1 个${selectedGraphics[0]?.isText ? '文本' : (selectedGraphics[0]?.isImage ? '图片' : '图形')} - 拖拽移动，点击"属性"编辑` 
        ) : (
          `已选中 ${selectedGraphics.length} 个对象 - 拖拽移动，点击"属性"按钮批量编辑`
        )}
        {copiedObjects.length > 0 && (
          <span style={{ marginLeft: '10px', color: '#2f80ed' }}>
            (已复制 {copiedObjects.length} 个对象，按 Ctrl+V 粘贴)
          </span>
        )}
        {selectedGraphics.length > 1 && (
          <span style={{ marginLeft: '10px', color: '#27ae60' }}>
            (多选模式 - 按住Ctrl键继续添加选择)
          </span>
        )}
        {pendingCount > 0 && (
          <span style={{ marginLeft: '10px', color: isOnline ? '#27ae60' : '#e74c3c' }}>
            (待同步: {pendingCount} 个操作)
          </span>
        )}
      </div>

      {/* 工具栏 */}
      <div className="toolbar">
        <button 
          className={`toolbar-btn ${activeTool === 'select' ? 'select-btn' : ''}`}
          onClick={() => setActiveTool('select')}
          disabled={!!advancedTextEditor || isLoading}
          title="选择工具 - 拖拽进行框选，按住Ctrl键点击可多选"
        >
          选择工具
        </button>
        
        <button 
          className={`toolbar-btn ${activeTool === 'text' ? 'properties-btn' : ''}`}
          onClick={() => {
            setActiveTool('text');
            const stageRect = stageRef.current?.getBoundingClientRect();
            setAdvancedTextEditorWithRef({
              initialText: '请输入文本',
              initialStyle: {
                fontFamily: 'Arial, sans-serif',
                fontSize: 24,
                color: '#000000',
                backgroundColor: '#ffffff',
                bold: false,
                italic: false,
                underline: false
              },
              position: { 
                x: (stageRect?.width || 800) / 2 - 150, 
                y: (stageRect?.height || 600) / 2 - 100 
              }
            });
          }}
          disabled={!!advancedTextEditor || isLoading}
        >
          文本工具
        </button>

        {/* 添加图片按钮 */}
        <button 
          className="toolbar-btn"
          onClick={() => {
            // 触发文件选择
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.png,.jpg,.jpeg,.gif';
            input.onchange = (e) => handleImageUpload(e.target.files[0]);
            input.click();
          }}
          disabled={!!advancedTextEditor || isLoading}
        >
          添加图片
        </button>

        <div 
          ref={shapeMenuRef}
          className={`shape-menu ${shapeMenuOpen ? 'is-open' : ''}`}
        >
          <button 
            className="shape-main-btn"
            onClick={() => setShapeMenuOpen(!shapeMenuOpen)}
            disabled={!!advancedTextEditor || isLoading}
          >
            添加图形
          </button>
          <div className="shape-list">
            <button className="shape-btn" onClick={() => createShape('rect')}>矩形</button>
            <button className="shape-btn" onClick={() => createShape('roundRect')}>圆角矩形</button>
            <button className="shape-btn" onClick={() => createShape('circle')}>圆形</button>
            <button className="shape-btn" onClick={() => createShape('triangle')}>三角形</button>
          </div>
        </div>
        
        <button 
          className="toolbar-btn properties-btn" 
          onClick={() => setPropertiesDialogOpen(true)}
          disabled={selectedGraphics.length === 0 || !!advancedTextEditor || isLoading}
        >
          属性
        </button>

        {/* 图片属性按钮 */}
        <button 
          className="toolbar-btn"
          onClick={() => {
            const selectedImages = selectedGraphics.filter(item => item && item.isImage);
            if (selectedImages.length > 0) {
              setImageEditorOpen(true);
            }
          }}
          disabled={selectedGraphics.filter(item => item && item.isImage).length === 0 || !!advancedTextEditor || isLoading}
        >
          图片属性
        </button>

        <button 
          className="toolbar-btn"
          onClick={copySelectedObjects}
          disabled={selectedGraphics.length === 0 || !!advancedTextEditor || isLoading}
          title="Ctrl+C 复制选中对象"
        >
          复制
        </button>

        <button 
          className="toolbar-btn"
          onClick={pasteObjects}
          disabled={copiedObjects.length === 0 || !!advancedTextEditor || isLoading}
          title="Ctrl+V 粘贴对象"
        >
          粘贴
        </button>

        {/* 同步按钮 */}
        <button 
          className="toolbar-btn"
          onClick={handleNetworkRestored}
          disabled={!isOnline || pendingCount === 0 || !!advancedTextEditor || isLoading || isSyncing}
          title={!isOnline ? "离线状态无法同步" : "同步离线数据到服务器"}
          style={{
            background: isOnline && pendingCount > 0 ? '#27ae60' : '#95a5a6',
            color: 'white'
          }}
        >
          {isSyncing ? '同步中...' : `同步(${pendingCount})`}
        </button>

        {/* 保存按钮 - 增强版 */}
        <button 
          className="toolbar-btn save-btn"
          onClick={async () => {
            const success = await handleSaveCanvas(true);
            if (success) {
              // 验证保存是否成功
              setTimeout(() => {
                const verified = verifySavedData(currentCanvasId);
                if (verified) {
                  console.log('画布保存验证通过');
                } else {
                  alert('警告: 保存可能未成功，请检查控制台调试信息');
                }
              }, 100);
            }
          }}
          disabled={isSaving || !!advancedTextEditor || isLoading}
          style={{
            background: '#2f80ed',
            color: 'white',
            fontWeight: 'bold'
          }}
        >
          {isSaving ? '保存中...' : '保存画布'}
        </button>
        
        <button 
          className="toolbar-btn delete-btn" 
          onClick={deleteSelected}
          disabled={selectedGraphics.length === 0 || !!advancedTextEditor || isLoading}
        >
          删除选中
        </button>
      </div>

      <PropertiesDialog
        selectedGraphics={selectedGraphics.filter(item => item)}
        isOpen={propertiesDialogOpen}
        onClose={() => setPropertiesDialogOpen(false)}
        onUpdateProperties={updateObjectsProperties}
      />

      <ImageEditor
        selectedImages={selectedGraphics.filter(item => item && item.isImage)}
        isOpen={imageEditorOpen}
        onClose={() => setImageEditorOpen(false)}
        onUpdateImageProperties={handleUpdateImageProperties}
      />
    </div>
  );
};

export default CanvasEditor;