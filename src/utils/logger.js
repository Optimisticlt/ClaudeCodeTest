/**
 * 简单的日志系统
 */

const fs = require('fs').promises;
const path = require('path');

class Logger {
  constructor(options = {}) {
    this.level = options.level || 'info';
    this.logDir = options.logDir || path.join(process.cwd(), 'logs');
    this.levels = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3,
    };
  }

  /**
   * 确保日志目录存在
   */
  async ensureLogDir() {
    try {
      await fs.mkdir(this.logDir, { recursive: true });
    } catch (error) {
      console.error('创建日志目录失败:', error.message);
    }
  }

  /**
   * 格式化日志消息
   */
  formatMessage(level, message, meta = {}) {
    const timestamp = new Date().toISOString();
    const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${metaStr}`;
  }

  /**
   * 写入日志文件
   */
  async writeToFile(level, message, meta) {
    await this.ensureLogDir();

    const filename = `${level}-${new Date().toISOString().split('T')[0]}.log`;
    const filepath = path.join(this.logDir, filename);
    const formattedMessage = this.formatMessage(level, message, meta);

    try {
      await fs.appendFile(filepath, formattedMessage + '\n');
    } catch (error) {
      console.error('写入日志文件失败:', error.message);
    }
  }

  /**
   * 记录日志
   */
  async log(level, message, meta = {}) {
    if (this.levels[level] > this.levels[this.level]) {
      return;
    }

    const formattedMessage = this.formatMessage(level, message, meta);

    // 输出到控制台
    const colors = {
      error: '\x1b[31m',
      warn: '\x1b[33m',
      info: '\x1b[36m',
      debug: '\x1b[90m',
    };
    const reset = '\x1b[0m';

    console.log(`${colors[level]}${formattedMessage}${reset}`);

    // 写入文件
    await this.writeToFile(level, message, meta);
  }

  /**
   * 错误日志
   */
  async error(message, meta) {
    await this.log('error', message, meta);
  }

  /**
   * 警告日志
   */
  async warn(message, meta) {
    await this.log('warn', message, meta);
  }

  /**
   * 信息日志
   */
  async info(message, meta) {
    await this.log('info', message, meta);
  }

  /**
   * 调试日志
   */
  async debug(message, meta) {
    await this.log('debug', message, meta);
  }
}

// 创建全局日志实例
const logger = new Logger({
  level: process.env.LOG_LEVEL || 'info',
});

module.exports = logger;
