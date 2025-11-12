/**
 * AI 测试平台核心类测试
 */

const AITestPlatform = require('../src/core/platform');
const path = require('path');

// Mock 各个组件
jest.mock('../src/core/mcp/manager');
jest.mock('../src/core/skills/registry');
jest.mock('../src/core/subagents/manager');
jest.mock('../src/core/memory/store');
jest.mock('../src/core/workspace/context');
jest.mock('../src/core/runtime/scheduler');
jest.mock('../src/core/language/executor-manager');

describe('AITestPlatform', () => {
  let platform;
  let mockConfig;

  beforeEach(() => {
    // 清除所有 mock
    jest.clearAllMocks();

    mockConfig = {
      platform: {
        name: 'test-platform',
        version: '1.0.0'
      },
      mcp: {
        enabled: true
      },
      projectPath: process.cwd()
    };

    platform = new AITestPlatform(mockConfig);
  });

  describe('构造函数', () => {
    test('应该正确初始化配置', () => {
      expect(platform.config).toBe(mockConfig);
      expect(platform.status).toBe('initialized');
    });

    test('应该初始化所有组件为 null', () => {
      expect(platform.components.mcp).toBeNull();
      expect(platform.components.skills).toBeNull();
      expect(platform.components.subagents).toBeNull();
      expect(platform.components.memory).toBeNull();
      expect(platform.components.workspace).toBeNull();
      expect(platform.components.runtime).toBeNull();
      expect(platform.components.executor).toBeNull();
    });

    test('应该继承 EventEmitter', () => {
      expect(typeof platform.on).toBe('function');
      expect(typeof platform.emit).toBe('function');
    });
  });

  describe('loadComponents', () => {
    test('应该加载所有组件', async () => {
      await platform.loadComponents();

      expect(platform.components.mcp).toBeDefined();
      expect(platform.components.skills).toBeDefined();
      expect(platform.components.subagents).toBeDefined();
      expect(platform.components.memory).toBeDefined();
      expect(platform.components.workspace).toBeDefined();
      expect(platform.components.runtime).toBeDefined();
      expect(platform.components.executor).toBeDefined();
    });

    test('应该将配置传递给所有组件', async () => {
      const MCPManager = require('../src/core/mcp/manager');
      const SkillRegistry = require('../src/core/skills/registry');

      await platform.loadComponents();

      expect(MCPManager).toHaveBeenCalledWith(mockConfig);
      expect(SkillRegistry).toHaveBeenCalledWith(mockConfig);
    });
  });

  describe('initialize', () => {
    test('应该成功初始化平台', async () => {
      // Mock loadComponents 方法以避免实际加载
      jest.spyOn(platform, 'loadComponents').mockResolvedValue();

      // Mock 所有组件的初始化方法
      const mockMCP = {
        initialize: jest.fn().mockResolvedValue(true)
      };
      const mockSkills = {
        loadAll: jest.fn().mockResolvedValue(true)
      };
      const mockSubagents = {
        initialize: jest.fn().mockResolvedValue(true)
      };
      const mockMemory = {
        initialize: jest.fn().mockResolvedValue(true)
      };
      const mockWorkspace = {
        load: jest.fn().mockResolvedValue(true)
      };
      const mockRuntime = {
        start: jest.fn().mockResolvedValue(true)
      };
      const mockExecutor = {
        initialize: jest.fn().mockResolvedValue({ primary: 'javascript' })
      };

      platform.components.mcp = mockMCP;
      platform.components.skills = mockSkills;
      platform.components.subagents = mockSubagents;
      platform.components.memory = mockMemory;
      platform.components.workspace = mockWorkspace;
      platform.components.runtime = mockRuntime;
      platform.components.executor = mockExecutor;

      const result = await platform.initialize();

      expect(result).toBe(true);
      expect(platform.status).toBe('ready');
      expect(mockMCP.initialize).toHaveBeenCalled();
      expect(mockSkills.loadAll).toHaveBeenCalled();
      expect(mockSubagents.initialize).toHaveBeenCalled();
      expect(mockMemory.initialize).toHaveBeenCalled();
      expect(mockWorkspace.load).toHaveBeenCalled();
      expect(mockRuntime.start).toHaveBeenCalled();
      expect(mockExecutor.initialize).toHaveBeenCalled();
    });

    test('应该触发 status 事件', async () => {
      jest.spyOn(platform, 'loadComponents').mockResolvedValue();

      const statusListener = jest.fn();
      platform.on('status', statusListener);

      platform.components.mcp = { initialize: jest.fn() };
      platform.components.skills = { loadAll: jest.fn() };
      platform.components.subagents = { initialize: jest.fn() };
      platform.components.memory = { initialize: jest.fn() };
      platform.components.workspace = { load: jest.fn() };
      platform.components.runtime = { start: jest.fn() };
      platform.components.executor = {
        initialize: jest.fn().mockResolvedValue({ primary: 'javascript' })
      };

      await platform.initialize();

      expect(statusListener).toHaveBeenCalled();
      expect(statusListener).toHaveBeenCalledWith('正在初始化 AI 测试平台...');
      expect(statusListener).toHaveBeenCalledWith('平台初始化完成');
    });

    test('应该处理初始化错误', async () => {
      jest.spyOn(platform, 'loadComponents').mockResolvedValue();

      const errorListener = jest.fn();
      platform.on('error', errorListener);

      platform.components.mcp = {
        initialize: jest.fn().mockRejectedValue(new Error('MCP 初始化失败'))
      };

      await expect(platform.initialize()).rejects.toThrow('MCP 初始化失败');
      expect(platform.status).toBe('error');
      expect(errorListener).toHaveBeenCalled();
    });

    test('应该容忍执行器初始化失败', async () => {
      jest.spyOn(platform, 'loadComponents').mockResolvedValue();

      platform.components.mcp = { initialize: jest.fn() };
      platform.components.skills = { loadAll: jest.fn() };
      platform.components.subagents = { initialize: jest.fn() };
      platform.components.memory = { initialize: jest.fn() };
      platform.components.workspace = { load: jest.fn() };
      platform.components.runtime = { start: jest.fn() };
      platform.components.executor = {
        initialize: jest.fn().mockRejectedValue(new Error('执行器错误'))
      };

      const consoleWarn = jest.spyOn(console, 'warn').mockImplementation();

      const result = await platform.initialize();

      expect(result).toBe(true);
      expect(platform.status).toBe('ready');
      expect(consoleWarn).toHaveBeenCalledWith('执行器初始化警告:', '执行器错误');

      consoleWarn.mockRestore();
    });
  });

  describe('generateTestCases', () => {
    test('应该调用 skills 组件生成测试用例', async () => {
      const mockSkill = {
        execute: jest.fn().mockResolvedValue({
          testCases: [{ name: 'test1' }]
        })
      };
      platform.components.skills = {
        get: jest.fn().mockReturnValue(mockSkill)
      };

      const options = { sourceCode: 'function test() {}' };
      const result = await platform.generateTestCases(options);

      expect(platform.components.skills.get).toHaveBeenCalledWith('test-case-generator');
      expect(mockSkill.execute).toHaveBeenCalledWith(options);
      expect(result.testCases).toHaveLength(1);
    });
  });

  describe('executeTests', () => {
    test('应该调用 subagents 组件执行测试', async () => {
      const mockAgent = {
        execute: jest.fn().mockResolvedValue({
          summary: { total: 1, passed: 1 }
        })
      };
      platform.components.subagents = {
        get: jest.fn().mockReturnValue(mockAgent)
      };

      const testCases = [{ name: 'test1' }];
      const result = await platform.executeTests(testCases);

      expect(platform.components.subagents.get).toHaveBeenCalledWith('test-executor');
      expect(mockAgent.execute).toHaveBeenCalledWith('execute', testCases);
      expect(result.summary.passed).toBe(1);
    });
  });

  describe('generateReport', () => {
    test('应该调用 subagents 组件生成报告', async () => {
      const mockAgent = {
        generate: jest.fn().mockResolvedValue({
          reports: { html: { path: '/report.html' } }
        })
      };
      platform.components.subagents = {
        get: jest.fn().mockReturnValue(mockAgent)
      };

      const results = { summary: { total: 1 } };
      const report = await platform.generateReport(results);

      expect(platform.components.subagents.get).toHaveBeenCalledWith('report-generator');
      expect(mockAgent.generate).toHaveBeenCalledWith(results);
      expect(report.reports.html).toBeDefined();
    });
  });

  describe('analyzeResults', () => {
    test('应该调用 subagents 组件分析结果', async () => {
      const mockAgent = {
        analyze: jest.fn().mockResolvedValue({
          analysis: { health: 'good' }
        })
      };
      platform.components.subagents = {
        get: jest.fn().mockReturnValue(mockAgent)
      };

      const results = { summary: { passed: 10, failed: 0 } };
      const analysis = await platform.analyzeResults(results);

      expect(platform.components.subagents.get).toHaveBeenCalledWith('result-analyzer');
      expect(mockAgent.analyze).toHaveBeenCalledWith(results);
      expect(analysis.analysis.health).toBe('good');
    });
  });

  describe('getStatus', () => {
    test('应该返回平台状态', () => {
      platform.status = 'ready';
      platform.components.mcp = { initialized: true };
      platform.components.skills = { initialized: true };

      const status = platform.getStatus();

      expect(status.status).toBe('ready');
      expect(status.components).toBeDefined();
      expect(status.components.mcp).toBe('loaded');
      expect(status.components.skills).toBe('loaded');
      expect(status.components.subagents).toBe('not-loaded');
    });

    test('应该正确报告未加载的组件', () => {
      const status = platform.getStatus();

      Object.values(status.components).forEach(state => {
        expect(state).toBe('not-loaded');
      });
    });
  });

  describe('shutdown', () => {
    test('应该关闭所有组件', async () => {
      const mockRuntime = {
        stop: jest.fn().mockResolvedValue(true)
      };
      const mockMCP = {
        shutdown: jest.fn().mockResolvedValue(true)
      };

      platform.components.runtime = mockRuntime;
      platform.components.mcp = mockMCP;
      platform.status = 'ready';

      await platform.shutdown();

      expect(mockRuntime.stop).toHaveBeenCalled();
      expect(mockMCP.shutdown).toHaveBeenCalled();
      expect(platform.status).toBe('stopped');
    });

    test('应该触发 status 事件', async () => {
      const statusListener = jest.fn();
      platform.on('status', statusListener);

      platform.components.runtime = { stop: jest.fn() };
      platform.components.mcp = { shutdown: jest.fn() };

      await platform.shutdown();

      expect(statusListener).toHaveBeenCalledWith('正在关闭平台...');
      expect(statusListener).toHaveBeenCalledWith('平台已关闭');
    });

    test('应该处理组件不存在的情况', async () => {
      // 组件都是 null
      await expect(platform.shutdown()).resolves.not.toThrow();
      expect(platform.status).toBe('stopped');
    });
  });

  describe('事件系统', () => {
    test('应该支持事件监听', () => {
      const listener = jest.fn();
      platform.on('test-event', listener);
      platform.emit('test-event', 'test-data');

      expect(listener).toHaveBeenCalledWith('test-data');
    });

    test('应该支持多个监听器', () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      platform.on('test-event', listener1);
      platform.on('test-event', listener2);
      platform.emit('test-event', 'data');

      expect(listener1).toHaveBeenCalledWith('data');
      expect(listener2).toHaveBeenCalledWith('data');
    });

    test('应该支持移除监听器', () => {
      const listener = jest.fn();
      platform.on('test-event', listener);
      platform.removeListener('test-event', listener);
      platform.emit('test-event', 'data');

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('完整工作流程', () => {
    test('应该完成从初始化到关闭的完整流程', async () => {
      jest.spyOn(platform, 'loadComponents').mockResolvedValue();

      // 创建 mock 对象
      const mockSkill = { execute: jest.fn().mockResolvedValue({ testCases: [{ name: 'test1' }] }) };
      const mockTestExecutor = { execute: jest.fn().mockResolvedValue({ summary: { total: 1, passed: 1 } }) };
      const mockReportGenerator = { generate: jest.fn().mockResolvedValue({ reports: {} }) };
      const mockResultAnalyzer = { analyze: jest.fn().mockResolvedValue({ analysis: {} }) };

      // Mock 所有组件
      platform.components.mcp = {
        initialize: jest.fn(),
        shutdown: jest.fn()
      };
      platform.components.skills = {
        loadAll: jest.fn(),
        get: jest.fn((name) => {
          if (name === 'test-case-generator') return mockSkill;
          return null;
        })
      };
      platform.components.subagents = {
        initialize: jest.fn(),
        get: jest.fn((name) => {
          if (name === 'test-executor') return mockTestExecutor;
          if (name === 'report-generator') return mockReportGenerator;
          if (name === 'result-analyzer') return mockResultAnalyzer;
          return null;
        })
      };
      platform.components.memory = { initialize: jest.fn() };
      platform.components.workspace = { load: jest.fn() };
      platform.components.runtime = {
        start: jest.fn(),
        stop: jest.fn()
      };
      platform.components.executor = {
        initialize: jest.fn().mockResolvedValue({ primary: 'javascript' })
      };

      // 初始化
      await platform.initialize();
      expect(platform.status).toBe('ready');

      // 生成测试用例
      const testCases = await platform.generateTestCases({ sourceCode: 'test' });
      expect(testCases.testCases).toHaveLength(1);

      // 执行测试
      const results = await platform.executeTests(testCases.testCases);
      expect(results.summary.passed).toBe(1);

      // 生成报告
      const report = await platform.generateReport(results);
      expect(report).toBeDefined();

      // 分析结果
      const analysis = await platform.analyzeResults(results);
      expect(analysis).toBeDefined();

      // 关闭
      await platform.shutdown();
      expect(platform.status).toBe('stopped');
    });
  });
});
