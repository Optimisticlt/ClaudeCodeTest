/**
 * MCP 管理器测试
 */

const MCPManager = require('../src/core/mcp/manager');
const fs = require('fs').promises;
const path = require('path');

// Mock 文件系统
jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn()
  }
}));

// Mock MCP 客户端
jest.mock('../src/core/mcp/clients/filesystem-client', () => ({
  read: jest.fn(),
  write: jest.fn(),
  list: jest.fn()
}), { virtual: true });

jest.mock('../src/core/mcp/clients/database-client', () => ({
  query: jest.fn(),
  insert: jest.fn(),
  update: jest.fn()
}), { virtual: true });

describe('MCPManager', () => {
  let manager;
  let mockConfig;
  let mockMCPConfig;

  beforeEach(() => {
    jest.clearAllMocks();

    mockConfig = {
      projectPath: process.cwd()
    };

    mockMCPConfig = {
      mcpServers: {
        filesystem: {
          command: 'node',
          args: ['filesystem-server.js'],
          description: '文件系统服务器'
        },
        database: {
          command: 'node',
          args: ['database-server.js'],
          description: '数据库服务器'
        }
      }
    };

    // Mock fs.readFile 返回配置
    fs.readFile.mockResolvedValue(JSON.stringify(mockMCPConfig));

    manager = new MCPManager(mockConfig);
  });

  describe('构造函数', () => {
    test('应该正确初始化配置', () => {
      expect(manager.config).toBe(mockConfig);
      expect(manager.servers).toBeInstanceOf(Map);
      expect(manager.servers.size).toBe(0);
      expect(manager.mcpConfig).toBeNull();
    });

    test('应该继承 EventEmitter', () => {
      expect(typeof manager.on).toBe('function');
      expect(typeof manager.emit).toBe('function');
    });
  });

  describe('initialize', () => {
    test('应该成功初始化并加载配置', async () => {
      const consoleLog = jest.spyOn(console, 'log').mockImplementation();

      await manager.initialize();

      expect(fs.readFile).toHaveBeenCalledWith(
        expect.stringContaining('mcp.json'),
        'utf-8'
      );
      expect(manager.mcpConfig).toEqual(mockMCPConfig);
      expect(manager.servers.size).toBe(2);
      expect(consoleLog).toHaveBeenCalledWith('启动 MCP 服务器: filesystem');
      expect(consoleLog).toHaveBeenCalledWith('启动 MCP 服务器: database');

      consoleLog.mockRestore();
    });

    test('应该触发 initialized 事件', async () => {
      const listener = jest.fn();
      manager.on('initialized', listener);

      await manager.initialize();

      expect(listener).toHaveBeenCalled();
    });

    test('应该触发 server-started 事件', async () => {
      const listener = jest.fn();
      manager.on('server-started', listener);

      await manager.initialize();

      expect(listener).toHaveBeenCalledWith('filesystem');
      expect(listener).toHaveBeenCalledWith('database');
    });

    test('应该处理配置文件读取错误', async () => {
      fs.readFile.mockRejectedValue(new Error('文件不存在'));

      await expect(manager.initialize()).rejects.toThrow('文件不存在');
    });

    test('应该处理无效的 JSON 配置', async () => {
      fs.readFile.mockResolvedValue('invalid json{');

      await expect(manager.initialize()).rejects.toThrow();
    });
  });

  describe('startServer', () => {
    test('应该成功启动服务器', async () => {
      const consoleLog = jest.spyOn(console, 'log').mockImplementation();
      const serverConfig = mockMCPConfig.mcpServers.filesystem;

      const server = await manager.startServer('filesystem', serverConfig);

      expect(server.name).toBe('filesystem');
      expect(server.status).toBe('running');
      expect(server.client).toBeDefined();
      expect(consoleLog).toHaveBeenCalledWith('启动 MCP 服务器: filesystem');

      consoleLog.mockRestore();
    });

    test('应该将服务器添加到 Map', async () => {
      const serverConfig = mockMCPConfig.mcpServers.filesystem;

      await manager.startServer('filesystem', serverConfig);

      expect(manager.servers.has('filesystem')).toBe(true);
      expect(manager.servers.get('filesystem').status).toBe('running');
    });

    test('应该处理启动错误', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation();

      // Mock createMockClient 抛出错误
      jest.spyOn(manager, 'createMockClient').mockImplementation(() => {
        throw new Error('启动失败');
      });

      await expect(
        manager.startServer('test', {})
      ).rejects.toThrow('启动失败');

      expect(consoleError).toHaveBeenCalled();
      consoleError.mockRestore();
    });
  });

  describe('createMockClient', () => {
    test('应该为 filesystem 创建客户端', () => {
      const client = manager.createMockClient('filesystem', {});
      expect(client).toBeDefined();
    });

    test('应该为 database 创建客户端', () => {
      const client = manager.createMockClient('database', {});
      expect(client).toBeDefined();
    });

    test('应该为未知类型返回 null', () => {
      const client = manager.createMockClient('unknown', {});
      expect(client).toBeNull();
    });
  });

  describe('getClient', () => {
    beforeEach(async () => {
      await manager.initialize();
    });

    test('应该返回正在运行的客户端', () => {
      const client = manager.getClient('filesystem');
      expect(client).toBeDefined();
    });

    test('应该在服务器不存在时抛出错误', () => {
      expect(() => manager.getClient('nonexistent')).toThrow(
        'MCP 服务器不存在: nonexistent'
      );
    });

    test('应该在服务器未运行时抛出错误', () => {
      // 手动设置服务器状态
      const server = manager.servers.get('filesystem');
      server.status = 'stopped';

      expect(() => manager.getClient('filesystem')).toThrow(
        'MCP 服务器未运行: filesystem'
      );
    });
  });

  describe('文件系统操作', () => {
    let filesystemClient;

    beforeEach(async () => {
      await manager.initialize();
      filesystemClient = require('../src/core/mcp/clients/filesystem-client');
      jest.clearAllMocks();
    });

    test('readFile 应该调用客户端的 read 方法', async () => {
      filesystemClient.read.mockResolvedValue('file content');

      const result = await manager.readFile('test.txt');

      expect(filesystemClient.read).toHaveBeenCalledWith('test.txt');
      expect(result).toBe('file content');
    });

    test('writeFile 应该调用客户端的 write 方法', async () => {
      filesystemClient.write.mockResolvedValue(true);

      const result = await manager.writeFile('test.txt', 'content');

      expect(filesystemClient.write).toHaveBeenCalledWith('test.txt', 'content');
      expect(result).toBe(true);
    });

    test('listFiles 应该调用客户端的 list 方法', async () => {
      const mockFiles = ['file1.txt', 'file2.txt'];
      filesystemClient.list.mockResolvedValue(mockFiles);

      const result = await manager.listFiles('data');

      expect(filesystemClient.list).toHaveBeenCalledWith('data');
      expect(result).toEqual(mockFiles);
    });
  });

  describe('数据库操作', () => {
    let databaseClient;

    beforeEach(async () => {
      await manager.initialize();
      databaseClient = require('../src/core/mcp/clients/database-client');
      jest.clearAllMocks();
    });

    test('queryDatabase 应该调用客户端的 query 方法', async () => {
      const mockResults = [{ id: 1, name: 'test' }];
      databaseClient.query.mockResolvedValue(mockResults);

      const result = await manager.queryDatabase('SELECT * FROM users');

      expect(databaseClient.query).toHaveBeenCalledWith('SELECT * FROM users', []);
      expect(result).toEqual(mockResults);
    });

    test('queryDatabase 应该支持参数化查询', async () => {
      databaseClient.query.mockResolvedValue([]);

      await manager.queryDatabase('SELECT * FROM users WHERE id = ?', [1]);

      expect(databaseClient.query).toHaveBeenCalledWith(
        'SELECT * FROM users WHERE id = ?',
        [1]
      );
    });

    test('insertData 应该调用客户端的 insert 方法', async () => {
      databaseClient.insert.mockResolvedValue({ id: 1 });

      const data = { name: 'test', value: 123 };
      const result = await manager.insertData('test_table', data);

      expect(databaseClient.insert).toHaveBeenCalledWith('test_table', data);
      expect(result).toEqual({ id: 1 });
    });

    test('updateData 应该调用客户端的 update 方法', async () => {
      databaseClient.update.mockResolvedValue({ affected: 1 });

      const data = { value: 456 };
      const condition = { id: 1 };
      const result = await manager.updateData('test_table', data, condition);

      expect(databaseClient.update).toHaveBeenCalledWith(
        'test_table',
        data,
        condition
      );
      expect(result).toEqual({ affected: 1 });
    });
  });

  describe('shutdown', () => {
    beforeEach(async () => {
      await manager.initialize();
    });

    test('应该关闭所有服务器', async () => {
      const consoleLog = jest.spyOn(console, 'log').mockImplementation();

      await manager.shutdown();

      expect(manager.servers.size).toBe(0);
      expect(consoleLog).toHaveBeenCalledWith('关闭所有 MCP 服务器...');

      consoleLog.mockRestore();
    });

    test('应该设置服务器状态为 stopped', async () => {
      const listener = jest.fn();
      manager.on('server-stopped', listener);

      await manager.shutdown();

      expect(listener).toHaveBeenCalledWith('filesystem');
      expect(listener).toHaveBeenCalledWith('database');
    });

    test('应该触发 server-stopped 事件', async () => {
      const listener = jest.fn();
      manager.on('server-stopped', listener);

      await manager.shutdown();

      expect(listener).toHaveBeenCalledTimes(2);
    });

    test('应该处理有进程的服务器', async () => {
      const mockProcess = { kill: jest.fn() };
      const server = manager.servers.get('filesystem');
      server.process = mockProcess;

      await manager.shutdown();

      expect(mockProcess.kill).toHaveBeenCalled();
    });
  });

  describe('getStatus', () => {
    test('应该返回空状态当没有服务器时', () => {
      const status = manager.getStatus();
      expect(status).toEqual({});
    });

    test('应该返回所有服务器的状态', async () => {
      await manager.initialize();

      const status = manager.getStatus();

      expect(status.filesystem).toBeDefined();
      expect(status.filesystem.status).toBe('running');
      expect(status.filesystem.config).toBe('文件系统服务器');

      expect(status.database).toBeDefined();
      expect(status.database.status).toBe('running');
      expect(status.database.config).toBe('数据库服务器');
    });

    test('应该反映服务器状态变化', async () => {
      await manager.initialize();

      // 修改状态
      manager.servers.get('filesystem').status = 'stopped';

      const status = manager.getStatus();
      expect(status.filesystem.status).toBe('stopped');
    });
  });

  describe('事件系统', () => {
    test('应该支持事件监听', () => {
      const listener = jest.fn();
      manager.on('test-event', listener);
      manager.emit('test-event', 'data');

      expect(listener).toHaveBeenCalledWith('data');
    });

    test('应该支持多个监听器', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      manager.on('test-event', listener1);
      manager.on('test-event', listener2);
      manager.emit('test-event', 'data');

      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });
  });

  describe('完整工作流程', () => {
    test('应该完成初始化、操作和关闭的完整流程', async () => {
      const filesystemClient = require('../src/core/mcp/clients/filesystem-client');
      const databaseClient = require('../src/core/mcp/clients/database-client');

      // 设置 mock 返回值
      filesystemClient.read.mockResolvedValue('content');
      filesystemClient.write.mockResolvedValue(true);
      databaseClient.query.mockResolvedValue([{ id: 1 }]);

      // 初始化
      await manager.initialize();
      expect(manager.servers.size).toBe(2);

      // 执行文件操作
      const content = await manager.readFile('test.txt');
      expect(content).toBe('content');

      await manager.writeFile('output.txt', 'data');
      expect(filesystemClient.write).toHaveBeenCalled();

      // 执行数据库操作
      const results = await manager.queryDatabase('SELECT 1');
      expect(results).toEqual([{ id: 1 }]);

      // 获取状态
      const status = manager.getStatus();
      expect(Object.keys(status).length).toBe(2);

      // 关闭
      await manager.shutdown();
      expect(manager.servers.size).toBe(0);
    });
  });

  describe('错误处理', () => {
    test('应该在初始化前调用 getClient 时抛出错误', () => {
      expect(() => manager.getClient('filesystem')).toThrow();
    });

    test('应该在初始化前调用文件操作时抛出错误', async () => {
      await expect(manager.readFile('test.txt')).rejects.toThrow();
    });

    test('应该在初始化前调用数据库操作时抛出错误', async () => {
      await expect(manager.queryDatabase('SELECT 1')).rejects.toThrow();
    });

    test('应该处理客户端方法抛出的错误', async () => {
      await manager.initialize();
      const filesystemClient = require('../src/core/mcp/clients/filesystem-client');

      filesystemClient.read.mockRejectedValue(new Error('读取失败'));

      await expect(manager.readFile('test.txt')).rejects.toThrow('读取失败');
    });
  });
});
