/**
 * 文件系统 MCP 客户端
 */

const fs = require('fs').promises;
const path = require('path');

class FilesystemClient {
  constructor() {
    this.basePath = process.cwd();
    this.allowedPaths = [
      path.join(this.basePath, 'data'),
      path.join(this.basePath, 'tests'),
      path.join(this.basePath, 'src'),
    ];
  }

  /**
   * 验证路径安全性
   * @param {string} filePath - 要验证的路径
   * @throws {Error} 路径不安全时抛出错误
   */
  validatePath(filePath) {
    const fullPath = path.resolve(path.join(this.basePath, filePath));

    // 防止目录遍历攻击
    if (!fullPath.startsWith(this.basePath)) {
      throw new Error('路径访问被拒绝: 试图访问基础路径之外的文件');
    }

    // 检查是否在允许的路径中
    const isAllowed = this.allowedPaths.some((allowedPath) =>
      fullPath.startsWith(allowedPath)
    );

    if (!isAllowed) {
      throw new Error(`路径访问被拒绝: ${filePath} 不在允许的目录中`);
    }

    return fullPath;
  }

  /**
   * 读取文件
   * @param {string} filePath - 文件路径
   * @returns {Promise<Object>} 读取结果
   */
  async read(filePath) {
    try {
      const fullPath = this.validatePath(filePath);
      const content = await fs.readFile(fullPath, 'utf-8');
      return {
        success: true,
        path: filePath,
        content,
        size: Buffer.byteLength(content),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * 写入文件
   * @param {string} filePath - 文件路径
   * @param {string} content - 文件内容
   * @returns {Promise<Object>} 写入结果
   */
  async write(filePath, content) {
    try {
      const fullPath = this.validatePath(filePath);
      await fs.mkdir(path.dirname(fullPath), { recursive: true });
      await fs.writeFile(fullPath, content, 'utf-8');
      return {
        success: true,
        path: filePath,
        size: Buffer.byteLength(content),
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * 列出目录内容
   * @param {string} dirPath - 目录路径
   * @returns {Promise<Object>} 目录内容
   */
  async list(dirPath) {
    try {
      const fullPath = this.validatePath(dirPath);
      const entries = await fs.readdir(fullPath, { withFileTypes: true });
      const files = entries.map((entry) => ({
        name: entry.name,
        type: entry.isDirectory() ? 'directory' : 'file',
        path: path.join(dirPath, entry.name),
      }));
      return {
        success: true,
        path: dirPath,
        files,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * 删除文件
   * @param {string} filePath - 文件路径
   * @returns {Promise<Object>} 删除结果
   */
  async delete(filePath) {
    try {
      const fullPath = this.validatePath(filePath);
      await fs.unlink(fullPath);
      return {
        success: true,
        path: filePath,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}

module.exports = new FilesystemClient();
