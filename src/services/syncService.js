// src/services/syncService.js

/**
 * 离线同步服务
 * 负责处理画布数据的离线保存和网络恢复后的自动同步
 */
class SyncService {
  constructor() {
    this.baseUrl = 'http://localhost:3000/api'; // 替换为你的服务器地址
    this.isOnline = navigator.onLine;
    this.queue = this.loadQueue();
    this.syncInterval = null;
    
    // 监听网络状态
    window.addEventListener('online', () => this.onNetworkRestored());
    window.addEventListener('offline', () => {
      this.isOnline = false;
      console.log('网络断开，进入离线模式');
    });
    
    // 启动定期同步检查
    this.startSyncCheck();
  }
  
  /**
   * 从 localStorage 加载离线队列
   */
  loadQueue() {
    const queues = {};
    
    try {
      // 遍历所有 localStorage 键
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        
        if (key.startsWith('offlineQueue_')) {
          const canvasId = key.replace('offlineQueue_', '');
          
          try {
            const queueData = localStorage.getItem(key);
            if (queueData) {
              queues[canvasId] = JSON.parse(queueData) || [];
              console.log(`加载画布 ${canvasId} 的离线队列: ${queues[canvasId].length} 个操作`);
            }
          } catch (parseError) {
            console.error(`解析画布 ${canvasId} 的离线队列失败:`, parseError);
            queues[canvasId] = [];
          }
        }
      }
    } catch (error) {
      console.error('加载离线队列失败:', error);
    }
    
    return queues;
  }
  
  /**
   * 保存操作到离线队列
   * @param {string} canvasId - 画布ID
   * @param {object} operation - 操作数据
   * @returns {Promise<boolean>} 保存是否成功
   */
  async saveOperation(canvasId, operation) {
    if (!canvasId || !operation) {
      console.error('保存操作失败: 参数缺失');
      return false;
    }
    
    try {
      // 初始化队列
      if (!this.queue[canvasId]) {
        this.queue[canvasId] = [];
      }
      
      // 添加操作到队列
      const operationWithMetadata = {
        ...operation,
        localId: Date.now() + '_' + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        clientId: this.getClientId(),
        version: '1.0'
      };
      
      this.queue[canvasId].push(operationWithMetadata);
      
      // 限制队列大小（保留最近100个操作）
      if (this.queue[canvasId].length > 100) {
        this.queue[canvasId] = this.queue[canvasId].slice(-100);
      }
      
      // 保存到 localStorage
      this.saveQueueToStorage(canvasId);
      
      console.log(`操作已保存到离线队列 (画布: ${canvasId}, 队列长度: ${this.queue[canvasId].length})`);
      
      // 如果在线，尝试立即同步
      if (this.isOnline) {
        setTimeout(() => {
          this.syncCanvas(canvasId).catch(error => {
            console.warn(`自动同步失败 (画布: ${canvasId}):`, error);
          });
        }, 1000);
      }
      
      return true;
      
    } catch (error) {
      console.error('保存操作到离线队列失败:', error);
      return false;
    }
  }
  
  /**
   * 同步指定画布的离线数据
   * @param {string} canvasId - 画布ID
   * @returns {Promise<boolean>} 同步是否成功
   */
  async syncCanvas(canvasId) {
    // 检查网络状态
    if (!this.isOnline) {
      console.log(`同步失败: 当前处于离线状态 (画布: ${canvasId})`);
      return false;
    }
    
    // 检查是否有待同步的操作
    if (!this.queue[canvasId] || this.queue[canvasId].length === 0) {
      console.log(`没有待同步的操作 (画布: ${canvasId})`);
      return true;
    }
    
    const operations = [...this.queue[canvasId]];
    const batchId = Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    
    console.log(`开始同步画布 ${canvasId}，操作数: ${operations.length}`);
    
    try {
      // 构建同步请求
      const syncRequest = {
        canvasId,
        operations,
        batchId,
        clientId: this.getClientId(),
        timestamp: new Date().toISOString(),
        totalOperations: operations.length
      };
      
      // 发送到服务器
      const response = await fetch(`${this.baseUrl}/canvases/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(syncRequest),
        timeout: 30000 // 30秒超时
      });
      
      if (!response.ok) {
        throw new Error(`服务器响应错误: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (result.success) {
        // 同步成功，从队列中移除已同步的操作
        const syncedIds = result.syncedIds || [];
        
        if (syncedIds.length > 0) {
          // 移除已同步的操作
          this.queue[canvasId] = this.queue[canvasId].filter(op => 
            !syncedIds.includes(op.localId)
          );
          
          // 保存更新后的队列
          this.saveQueueToStorage(canvasId);
          
          console.log(`同步成功，已移除 ${syncedIds.length} 个操作 (画布: ${canvasId})`);
        } else {
          console.log(`同步成功，但没有移除任何操作 (画布: ${canvasId})`);
        }
        
        return true;
        
      } else {
        // 服务器返回失败
        console.error(`服务器同步失败 (画布: ${canvasId}):`, result.error);
        
        // 根据错误类型处理
        if (result.retryable !== false) {
          // 可重试的错误，保留在队列中
          console.log('操作保留在队列中，等待下次重试');
        } else {
          // 不可重试的错误，移除操作
          console.log('操作不可重试，从队列中移除');
          this.queue[canvasId] = [];
          this.saveQueueToStorage(canvasId);
        }
        
        return false;
      }
      
    } catch (error) {
      console.error(`同步画布 ${canvasId} 时出错:`, error);
      
      // 网络错误，保留操作等待下次重试
      return false;
    }
  }
  
  /**
   * 同步所有画布的离线数据
   */
  async syncAllCanvases() {
    if (!this.isOnline) {
      console.log('同步失败: 当前处于离线状态');
      return { success: false, synced: 0, total: 0 };
    }
    
    const canvasIds = Object.keys(this.queue);
    let totalSynced = 0;
    
    console.log(`开始同步所有画布，共 ${canvasIds.length} 个画布需要同步`);
    
    for (const canvasId of canvasIds) {
      if (this.queue[canvasId] && this.queue[canvasId].length > 0) {
        try {
          const success = await this.syncCanvas(canvasId);
          if (success) {
            totalSynced++;
          }
        } catch (error) {
          console.error(`同步画布 ${canvasId} 失败:`, error);
        }
      }
    }
    
    console.log(`同步完成，成功同步 ${totalSynced}/${canvasIds.length} 个画布`);
    
    return {
      success: totalSynced > 0,
      synced: totalSynced,
      total: canvasIds.length
    };
  }
  
  /**
   * 网络恢复时的处理
   */
  async onNetworkRestored() {
    console.log('网络已恢复，开始同步离线数据...');
    this.isOnline = true;
    
    // 等待一段时间确保网络稳定
    setTimeout(async () => {
      try {
        const result = await this.syncAllCanvases();
        
        if (result.success) {
          console.log(`离线数据同步成功，同步了 ${result.synced} 个画布`);
          
          // 发送同步完成事件
          this.dispatchSyncEvent('syncComplete', result);
          
        } else {
          console.log('没有需要同步的离线数据或同步失败');
        }
      } catch (error) {
        console.error('同步过程中出错:', error);
      }
    }, 2000); // 等待2秒确保网络稳定
  }
  
  /**
   * 保存队列到 localStorage
   * @param {string} canvasId - 画布ID
   */
  saveQueueToStorage(canvasId) {
    try {
      if (this.queue[canvasId]) {
        localStorage.setItem(`offlineQueue_${canvasId}`, JSON.stringify(this.queue[canvasId]));
      }
    } catch (error) {
      console.error(`保存队列到存储失败 (画布: ${canvasId}):`, error);
      
      // 如果存储空间不足，尝试清理旧数据
      if (error.name === 'QuotaExceededError') {
        this.cleanupOldData();
      }
    }
  }
  
  /**
   * 清理旧的离线数据
   */
  cleanupOldData() {
    console.log('存储空间不足，开始清理旧数据...');
    
    const allQueues = [];
    
    // 收集所有队列信息
    for (const canvasId in this.queue) {
      if (this.queue[canvasId] && this.queue[canvasId].length > 0) {
        allQueues.push({
          canvasId,
          size: this.queue[canvasId].length,
          oldest: this.queue[canvasId][0]?.createdAt
        });
      }
    }
    
    // 按创建时间排序，移除最旧的数据
    allQueues.sort((a, b) => new Date(a.oldest) - new Date(b.oldest));
    
    // 保留最近5个画布的队列
    const queuesToKeep = allQueues.slice(-5);
    const queuesToRemove = allQueues.slice(0, Math.max(0, allQueues.length - 5));
    
    // 移除旧的队列
    queuesToRemove.forEach(queue => {
      localStorage.removeItem(`offlineQueue_${queue.canvasId}`);
      delete this.queue[queue.canvasId];
      console.log(`已清理画布 ${queue.canvasId} 的离线队列`);
    });
    
    // 对保留的队列，限制每个队列的大小
    queuesToKeep.forEach(queue => {
      if (this.queue[queue.canvasId] && this.queue[queue.canvasId].length > 50) {
        this.queue[queue.canvasId] = this.queue[queue.canvasId].slice(-50);
        this.saveQueueToStorage(queue.canvasId);
        console.log(`已限制画布 ${queue.canvasId} 的队列大小为50个操作`);
      }
    });
  }
  
  /**
   * 获取指定画布的待同步操作数量
   * @param {string} canvasId - 画布ID
   * @returns {number} 待同步操作数量
   */
  getPendingCount(canvasId) {
    return this.queue[canvasId] ? this.queue[canvasId].length : 0;
  }
  
  /**
   * 获取所有画布的总待同步操作数量
   * @returns {number} 总待同步操作数量
   */
  getTotalPendingCount() {
    let total = 0;
    for (const canvasId in this.queue) {
      total += this.queue[canvasId] ? this.queue[canvasId].length : 0;
    }
    return total;
  }
  
  /**
   * 获取客户端唯一ID
   * @returns {string} 客户端ID
   */
  getClientId() {
    let clientId = localStorage.getItem('canvas_client_id');
    
    if (!clientId) {
      clientId = 'client_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('canvas_client_id', clientId);
      console.log('生成新的客户端ID:', clientId);
    }
    
    return clientId;
  }
  
  /**
   * 启动定期同步检查
   */
  startSyncCheck() {
    // 每5分钟检查一次是否需要同步
    this.syncInterval = setInterval(() => {
      if (this.isOnline && this.getTotalPendingCount() > 0) {
        console.log('定期同步检查: 发现待同步操作，开始同步...');
        this.syncAllCanvases().catch(error => {
          console.error('定期同步失败:', error);
        });
      }
    }, 5 * 60 * 1000); // 5分钟
  }
  
  /**
   * 停止同步检查
   */
  stopSyncCheck() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }
  
  /**
   * 派发同步事件
   * @param {string} eventType - 事件类型
   * @param {object} data - 事件数据
   */
  dispatchSyncEvent(eventType, data) {
    const event = new CustomEvent(`canvasSync:${eventType}`, {
      detail: data
    });
    window.dispatchEvent(event);
  }
  
  /**
   * 清除指定画布的离线队列
   * @param {string} canvasId - 画布ID
   */
  clearQueue(canvasId) {
    if (this.queue[canvasId]) {
      this.queue[canvasId] = [];
      localStorage.removeItem(`offlineQueue_${canvasId}`);
      console.log(`已清除画布 ${canvasId} 的离线队列`);
    }
  }
  
  /**
   * 获取队列状态
   * @returns {object} 队列状态
   */
  getQueueStatus() {
    const status = {
      isOnline: this.isOnline,
      totalCanvases: Object.keys(this.queue).length,
      totalOperations: this.getTotalPendingCount(),
      canvases: {}
    };
    
    for (const canvasId in this.queue) {
      status.canvases[canvasId] = {
        operations: this.queue[canvasId].length,
        oldest: this.queue[canvasId][0]?.createdAt,
        newest: this.queue[canvasId][this.queue[canvasId].length - 1]?.createdAt
      };
    }
    
    return status;
  }
}

// 创建单例实例
export const syncService = new SyncService();

// 导出工具函数
export const syncUtils = {
  /**
   * 检查浏览器是否支持所需特性
   */
  checkBrowserSupport() {
    const supports = {
      localStorage: typeof localStorage !== 'undefined',
      serviceWorker: 'serviceWorker' in navigator,
      fetch: typeof fetch !== 'undefined',
      online: 'onLine' in navigator
    };
    
    return {
      supports,
      isFullySupported: Object.values(supports).every(v => v === true),
      missingFeatures: Object.keys(supports).filter(key => !supports[key])
    };
  },
  
  /**
   * 估算离线队列的存储大小
   * @param {object} queue - 队列数据
   * @returns {number} 估算的字节数
   */
  estimateQueueSize(queue) {
    try {
      const jsonString = JSON.stringify(queue);
      return new Blob([jsonString]).size;
    } catch (error) {
      return 0;
    }
  },
  
  /**
   * 格式化存储大小
   * @param {number} bytes - 字节数
   * @returns {string} 格式化的大小
   */
  formatStorageSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
};

// 默认导出
export default SyncService;