/**
 * Memory 存储系统
 * 负责存储和检索测试上下文、历史结果等数据
 */

const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');

class MemoryStore {
  constructor(config) {
    this.config = config;
    this.memoryPath = path.join(process.cwd(), 'data', 'memory');
    this.cache = new Map();
    this.indexes = new Map();
  }

  /**
   * 初始化存储系统
   */
  async initialize() {
    console.log('初始化 Memory 系统...');

    // 确保存储目录存在
    await fs.mkdir(this.memoryPath, { recursive: true });

    // 加载索引
    await this.loadIndexes();

    console.log('Memory 系统初始化完成');
  }

  /**
   * 存储数据
   */
  async store(key, data, metadata = {}) {
    try {
      const id = this.generateId(key);
      const record = {
        id,
        key,
        data,
        metadata: {
          ...metadata,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };

      // 存储到文件
      const filePath = path.join(this.memoryPath, `${id}.json`);
      await fs.writeFile(filePath, JSON.stringify(record, null, 2));

      // 更新缓存
      this.cache.set(key, record);

      // 更新索引
      await this.updateIndex(key, record);

      return {
        success: true,
        id,
        path: filePath,
      };
    } catch (error) {
      console.error('存储数据失败:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * 检索数据
   */
  async retrieve(key) {
    try {
      // 先检查缓存
      if (this.cache.has(key)) {
        return {
          success: true,
          data: this.cache.get(key),
          source: 'cache',
        };
      }

      // 从文件加载
      const id = this.generateId(key);
      const filePath = path.join(this.memoryPath, `${id}.json`);

      const content = await fs.readFile(filePath, 'utf-8');
      const record = JSON.parse(content);

      // 更新缓存
      this.cache.set(key, record);

      return {
        success: true,
        data: record,
        source: 'disk',
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * 查询数据
   */
  async query(filter) {
    try {
      const results = [];
      const files = await fs.readdir(this.memoryPath);

      for (const file of files) {
        if (!file.endsWith('.json')) continue;

        const filePath = path.join(this.memoryPath, file);
        const content = await fs.readFile(filePath, 'utf-8');
        const record = JSON.parse(content);

        if (this.matchesFilter(record, filter)) {
          results.push(record);
        }
      }

      return {
        success: true,
        results,
        count: results.length,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * 删除数据
   */
  async delete(key) {
    try {
      const id = this.generateId(key);
      const filePath = path.join(this.memoryPath, `${id}.json`);

      await fs.unlink(filePath);

      // 清除缓存
      this.cache.delete(key);

      // 更新索引
      this.indexes.delete(key);

      return {
        success: true,
        deleted: key,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * 存储测试上下文
   */
  async storeTestContext(testId, context) {
    return await this.store(`test:context:${testId}`, context, {
      type: 'test-context',
      testId,
    });
  }

  /**
   * 检索测试上下文
   */
  async retrieveTestContext(testId) {
    return await this.retrieve(`test:context:${testId}`);
  }

  /**
   * 存储测试历史
   */
  async storeTestHistory(sessionId, results) {
    return await this.store(`test:history:${sessionId}`, results, {
      type: 'test-history',
      sessionId,
    });
  }

  /**
   * 查询测试历史
   */
  async queryTestHistory(filter = {}) {
    return await this.query({
      'metadata.type': 'test-history',
      ...filter,
    });
  }

  /**
   * 生成唯一 ID
   */
  generateId(key) {
    return crypto.createHash('md5').update(key).digest('hex');
  }

  /**
   * 更新索引
   */
  async updateIndex(key, record) {
    this.indexes.set(key, {
      id: record.id,
      metadata: record.metadata,
      timestamp: record.metadata.createdAt,
    });

    // 保存索引到文件
    const indexPath = path.join(this.memoryPath, '_index.json');
    await fs.writeFile(
      indexPath,
      JSON.stringify(Array.from(this.indexes.entries()), null, 2)
    );
  }

  /**
   * 加载索引
   */
  async loadIndexes() {
    try {
      const indexPath = path.join(this.memoryPath, '_index.json');
      const content = await fs.readFile(indexPath, 'utf-8');
      const entries = JSON.parse(content);

      this.indexes = new Map(entries);
      console.log(`已加载 ${this.indexes.size} 个索引`);
    } catch (error) {
      console.log('未找到索引文件，将创建新索引');
    }
  }

  /**
   * 匹配过滤条件
   */
  matchesFilter(record, filter) {
    for (const [key, value] of Object.entries(filter)) {
      const recordValue = this.getNestedValue(record, key);
      if (recordValue !== value) {
        return false;
      }
    }
    return true;
  }

  /**
   * 获取嵌套值
   */
  getNestedValue(obj, path) {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * 清理过期数据
   */
  async cleanup() {
    console.log('清理过期数据...');
    // 实现数据清理逻辑
  }

  /**
   * 获取统计信息
   */
  async getStats() {
    const files = await fs.readdir(this.memoryPath);
    const jsonFiles = files.filter((f) => f.endsWith('.json') && f !== '_index.json');

    return {
      totalRecords: jsonFiles.length,
      cacheSize: this.cache.size,
      indexSize: this.indexes.size,
    };
  }
}

module.exports = MemoryStore;
