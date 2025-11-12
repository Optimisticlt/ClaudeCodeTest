/**
 * 环境变量管理工具
 */

require('dotenv').config();

class Environment {
  /**
   * 获取环境变量，支持默认值
   * @param {string} key - 环境变量名
   * @param {any} defaultValue - 默认值
   * @returns {string} 环境变量值
   */
  static get(key, defaultValue = '') {
    return process.env[key] || defaultValue;
  }

  /**
   * 获取布尔型环境变量
   * @param {string} key - 环境变量名
   * @param {boolean} defaultValue - 默认值
   * @returns {boolean} 布尔值
   */
  static getBoolean(key, defaultValue = false) {
    const value = process.env[key];
    if (value === undefined) return defaultValue;
    return value === 'true' || value === '1' || value === 'yes';
  }

  /**
   * 获取数字型环境变量
   * @param {string} key - 环境变量名
   * @param {number} defaultValue - 默认值
   * @returns {number} 数字值
   */
  static getNumber(key, defaultValue = 0) {
    const value = process.env[key];
    if (value === undefined) return defaultValue;
    const num = parseInt(value, 10);
    return isNaN(num) ? defaultValue : num;
  }

  /**
   * 获取数组型环境变量（逗号分隔）
   * @param {string} key - 环境变量名
   * @param {string[]} defaultValue - 默认值
   * @returns {string[]} 数组值
   */
  static getArray(key, defaultValue = []) {
    const value = process.env[key];
    if (!value) return defaultValue;
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }

  /**
   * 检查必需的环境变量
   * @param {string[]} keys - 必需的环境变量名列表
   * @throws {Error} 缺少必需的环境变量时抛出错误
   */
  static require(keys) {
    const missing = keys.filter((key) => !process.env[key]);
    if (missing.length > 0) {
      throw new Error(`缺少必需的环境变量: ${missing.join(', ')}`);
    }
  }

  /**
   * 获取当前环境
   * @returns {string} 环境名称
   */
  static getEnvironment() {
    return this.get('NODE_ENV', 'development');
  }

  /**
   * 判断是否为生产环境
   * @returns {boolean}
   */
  static isProduction() {
    return this.getEnvironment() === 'production';
  }

  /**
   * 判断是否为开发环境
   * @returns {boolean}
   */
  static isDevelopment() {
    return this.getEnvironment() === 'development';
  }

  /**
   * 判断是否为测试环境
   * @returns {boolean}
   */
  static isTest() {
    return this.getEnvironment() === 'test';
  }

  /**
   * 获取所有配置
   * @returns {Object} 配置对象
   */
  static getConfig() {
    return {
      env: this.getEnvironment(),
      port: this.getNumber('PORT', 3000),
      logLevel: this.get('LOG_LEVEL', 'info'),
      logDir: this.get('LOG_DIR', 'logs'),
      dbPath: this.get('DB_PATH', 'data/platform.db'),
      maxConcurrent: this.getNumber('MAX_CONCURRENT', 5),
      timeout: this.getNumber('TIMEOUT', 300000),
      retryAttempts: this.getNumber('RETRY_ATTEMPTS', 3),
      allowedPaths: this.getArray('ALLOWED_PATHS', ['data', 'tests', 'src']),
      enableMCP: this.getBoolean('ENABLE_MCP', true),
      enableUI: this.getBoolean('ENABLE_UI', true),
      uiPort: this.getNumber('UI_PORT', 3000),
    };
  }
}

module.exports = Environment;
