/**
 * MCP 管理器
 * 负责管理和协调所有 MCP 服务器
 */

const { spawn } = require('child_process');
const EventEmitter = require('events');
const fs = require('fs').promises;
const path = require('path');

class MCPManager extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.servers = new Map();
    this.mcpConfig = null;
  }

  /**
   * 初始化 MCP 管理器
   */
  async initialize() {
    // 加载 MCP 配置
    const configPath = path.join(process.cwd(), 'config', 'mcp.json');
    const configData = await fs.readFile(configPath, 'utf-8');
    this.mcpConfig = JSON.parse(configData);

    // 启动所有 MCP 服务器
    for (const [name, config] of Object.entries(
      this.mcpConfig.mcpServers
    )) {
      await this.startServer(name, config);
    }

    this.emit('initialized');
  }

  /**
   * 启动 MCP 服务器
   */
  async startServer(name, config) {
    try {
      console.log(`启动 MCP 服务器: ${name}`);

      const server = {
        name,
        config,
        process: null,
        status: 'starting',
        client: null,
      };

      // 这里实际上会启动 MCP 服务器进程
      // 简化示例中使用模拟客户端
      server.client = this.createMockClient(name, config);
      server.status = 'running';

      this.servers.set(name, server);
      this.emit('server-started', name);

      return server;
    } catch (error) {
      console.error(`启动 MCP 服务器失败 ${name}:`, error);
      throw error;
    }
  }

  /**
   * 创建模拟客户端（实际应用中会使用真实的 MCP SDK）
   */
  createMockClient(name, config) {
    if (name === 'filesystem') {
      return require('./clients/filesystem-client');
    } else if (name === 'database') {
      return require('./clients/database-client');
    }
    return null;
  }

  /**
   * 获取 MCP 服务器客户端
   */
  getClient(serverName) {
    const server = this.servers.get(serverName);
    if (!server) {
      throw new Error(`MCP 服务器不存在: ${serverName}`);
    }
    if (server.status !== 'running') {
      throw new Error(`MCP 服务器未运行: ${serverName}`);
    }
    return server.client;
  }

  /**
   * 文件系统操作
   */
  async readFile(filePath) {
    const client = this.getClient('filesystem');
    return await client.read(filePath);
  }

  async writeFile(filePath, content) {
    const client = this.getClient('filesystem');
    return await client.write(filePath, content);
  }

  async listFiles(dirPath) {
    const client = this.getClient('filesystem');
    return await client.list(dirPath);
  }

  /**
   * 数据库操作
   */
  async queryDatabase(query, params = []) {
    const client = this.getClient('database');
    return await client.query(query, params);
  }

  async insertData(table, data) {
    const client = this.getClient('database');
    return await client.insert(table, data);
  }

  async updateData(table, data, condition) {
    const client = this.getClient('database');
    return await client.update(table, data, condition);
  }

  /**
   * 关闭所有 MCP 服务器
   */
  async shutdown() {
    console.log('关闭所有 MCP 服务器...');
    for (const [name, server] of this.servers) {
      if (server.process) {
        server.process.kill();
      }
      server.status = 'stopped';
      this.emit('server-stopped', name);
    }
    this.servers.clear();
  }

  /**
   * 获取所有服务器状态
   */
  getStatus() {
    const status = {};
    for (const [name, server] of this.servers) {
      status[name] = {
        status: server.status,
        config: server.config.description,
      };
    }
    return status;
  }
}

module.exports = MCPManager;
