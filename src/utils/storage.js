// 本地存储工具函数

const STORAGE_KEYS = {
  CANVAS_DATA: 'canvas_editor_data',
  RECENT_CANVASES: 'canvas_editor_recent_canvases'
};

// 在 storage.js 中添加节流函数
let saveTimeout = null;

// storage.js - 修复保存函数
export const saveCanvas = (canvasId, canvasData, canvasName) => {
  try {
    // 1. 准备要保存的数据
    const saveData = {
      id: canvasId,
      name: canvasName,
      data: canvasData,
      timestamp: new Date().toISOString(),
      version: '1.0'
    };

    console.log('准备保存的画布数据:', saveData);
    console.log('画布ID:', canvasId);

    // 2. 保存到本地存储
    localStorage.setItem(`canvas_${canvasId}`, JSON.stringify(saveData));
    
    // 3. 更新最近使用的画布列表
    const recentCanvases = getRecentCanvases();
    
    // 移除已存在的相同ID的画布
    const filteredCanvases = recentCanvases.filter(canvas => canvas.id !== canvasId);
    
    // 添加新的记录到开头
    const updatedRecent = [
      {
        id: canvasId,
        name: canvasName,
        timestamp: new Date().toISOString()
      },
      ...filteredCanvases
    ].slice(0, 20); // 最多保存20个

    localStorage.setItem('recentCanvases', JSON.stringify(updatedRecent));

    console.log('保存成功! 保存到键名:', `canvas_${canvasId}`);
    console.log('最近画布列表更新:', updatedRecent.length, '个画布');
    
    return true;
  } catch (error) {
    console.error('保存画布失败:', error);
    return false;
  }
};

// 获取所有画布数据
export const getAllCanvases = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.CANVAS_DATA);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('获取画布数据失败:', error);
    return {};
  }
};

// 获取画布数据
export const getCanvas = (canvasId) => {
  const allCanvases = getAllCanvases();
  return allCanvases[canvasId] || null;
};

// 删除画布
export const deleteCanvas = (canvasId) => {
  try {
    const allCanvases = getAllCanvases();
    delete allCanvases[canvasId];
    localStorage.setItem(STORAGE_KEYS.CANVAS_DATA, JSON.stringify(allCanvases));

    // 从最近使用列表中移除
    removeFromRecentCanvases(canvasId);

    return true;
  } catch (error) {
    console.error('删除画布失败:', error);
    return false;
  }
};

// 重命名画布
export const renameCanvas = (canvasId, newName) => {
  try {
    const allCanvases = getAllCanvases();
    if (allCanvases[canvasId]) {
      allCanvases[canvasId].name = newName;
      allCanvases[canvasId].lastModified = new Date().toISOString();
      localStorage.setItem(STORAGE_KEYS.CANVAS_DATA, JSON.stringify(allCanvases));

      // 更新最近使用列表中的名称
      updateRecentCanvasName(canvasId, newName);

      return true;
    }
    return false;
  } catch (error) {
    console.error('重命名画布失败:', error);
    return false;
  }
};

// 更新最近使用列表
const updateRecentCanvases = (canvasId, canvasName, timestamp) => {
  try {
    const recent = getRecentCanvases();
    
    // 移除已存在的记录
    const filteredRecent = recent.filter(item => item.id !== canvasId);
    
    // 添加新的记录到开头
    filteredRecent.unshift({
      id: canvasId,
      name: canvasName,
      timestamp: timestamp
    });
    
    // 只保留最近10个
    const limitedRecent = filteredRecent.slice(0, 10);
    
    localStorage.setItem(STORAGE_KEYS.RECENT_CANVASES, JSON.stringify(limitedRecent));
  } catch (error) {
    console.error('更新最近使用列表失败:', error);
  }
};

// 获取最近使用的画布
export const getRecentCanvases = () => {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.RECENT_CANVASES);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('获取最近使用列表失败:', error);
    return [];
  }
};

// 从最近使用列表中移除
const removeFromRecentCanvases = (canvasId) => {
  try {
    const recent = getRecentCanvases();
    const filteredRecent = recent.filter(item => item.id !== canvasId);
    localStorage.setItem(STORAGE_KEYS.RECENT_CANVASES, JSON.stringify(filteredRecent));
  } catch (error) {
    console.error('从最近使用列表移除失败:', error);
  }
};

// 更新最近使用列表中的名称
const updateRecentCanvasName = (canvasId, newName) => {
  try {
    const recent = getRecentCanvases();
    const updatedRecent = recent.map(item => 
      item.id === canvasId ? { ...item, name: newName } : item
    );
    localStorage.setItem(STORAGE_KEYS.RECENT_CANVASES, JSON.stringify(updatedRecent));
  } catch (error) {
    console.error('更新最近使用列表名称失败:', error);
  }
};

// 生成唯一ID
export const generateId = () => {
  return 'canvas_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

// 格式化日期
export const formatDate = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  // 如果是今天
  if (diff < 24 * 60 * 60 * 1000) {
    if (diff < 60 * 60 * 1000) {
      const minutes = Math.floor(diff / (60 * 1000));
      return `${minutes}分钟前`;
    }
    const hours = Math.floor(diff / (60 * 60 * 1000));
    return `${hours}小时前`;
  }
  
  // 如果是今年
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('zh-CN', { 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
  
  // 其他情况
  return date.toLocaleDateString('zh-CN', { 
    year: 'numeric',
    month: 'short', 
    day: 'numeric'
  });
};

