/**
 * Subagents 管理器测试
 */

const SubagentManager = require('../src/core/subagents/manager');
const path = require('path');
const fs = require('fs').promises;

describe('SubagentManager', () => {
  let manager;
  let mockConfig;
  const TEST_REPORTS_DIR = path.join(process.cwd(), 'data', 'reports');

  beforeEach(async () => {
    mockConfig = {
      agents: {
        'test-executor': {
          enabled: true,
          timeout: 30000,
        },
        'report-generator': {
          enabled: true,
          outputDir: 'data/reports',
        },
        'result-analyzer': {
          enabled: true,
        },
      },
    };
    manager = new SubagentManager(mockConfig);
    await manager.initialize();
  });

  afterEach(async () => {
    // 清理测试生成的报告文件
    try {
      const files = await fs.readdir(TEST_REPORTS_DIR);
      for (const file of files) {
        if (file.startsWith('test-report-')) {
          await fs.unlink(path.join(TEST_REPORTS_DIR, file));
        }
      }
    } catch (err) {
      // 忽略目录不存在的错误
    }
  });

  describe('构造函数', () => {
    test('应该正确初始化实例', () => {
      expect(manager.config).toBe(mockConfig);
      expect(manager.agents).toBeInstanceOf(Map);
    });

    test('应该是 EventEmitter 的实例', () => {
      expect(manager.on).toBeDefined();
      expect(manager.emit).toBeDefined();
      expect(manager.removeListener).toBeDefined();
    });
  });

  describe('initialize', () => {
    test('应该加载所有启用的代理', async () => {
      const newManager = new SubagentManager(mockConfig);
      await newManager.initialize();

      expect(newManager.agents.size).toBe(3);
      expect(newManager.agents.has('test-executor')).toBe(true);
      expect(newManager.agents.has('report-generator')).toBe(true);
      expect(newManager.agents.has('result-analyzer')).toBe(true);
    });

    test('应该正确加载 test-executor 代理', async () => {
      const executor = manager.agents.get('test-executor');

      expect(executor).toBeDefined();
      expect(executor.name).toBe('测试执行代理');
      expect(executor.status).toBe('ready');
    });

    test('应该正确加载 report-generator 代理', async () => {
      const generator = manager.agents.get('report-generator');

      expect(generator).toBeDefined();
      expect(generator.name).toBe('报告生成代理');
      expect(generator.status).toBe('ready');
    });

    test('应该正确加载 result-analyzer 代理', async () => {
      const analyzer = manager.agents.get('result-analyzer');

      expect(analyzer).toBeDefined();
      expect(analyzer.name).toBe('结果分析代理');
      expect(analyzer.status).toBe('ready');
    });

    test('应该传递配置给各个代理', async () => {
      const executor = manager.agents.get('test-executor');

      expect(executor.config).toBeDefined();
      // 配置是整个 mockConfig，不是单个 agent 的配置
      expect(executor.config).toEqual(mockConfig);
    });
  });

  describe('get', () => {
    test('应该返回已注册的代理', () => {
      const executor = manager.get('test-executor');

      expect(executor).toBeDefined();
      expect(executor.name).toBe('测试执行代理');
    });

    test('应该在代理不存在时抛出错误', () => {
      expect(() => {
        manager.get('non-existent-agent');
      }).toThrow('Subagent 不存在: non-existent-agent');
    });

    test('应该返回不同代理的不同实例', () => {
      const executor = manager.get('test-executor');
      const generator = manager.get('report-generator');

      expect(executor).not.toBe(generator);
      expect(executor.name).not.toBe(generator.name);
    });
  });

  describe('execute', () => {
    test('应该成功执行 test-executor 代理任务', async () => {
      const testCases = [
        { name: 'test1' },
        { name: 'test2' },
      ];

      const result = await manager.execute('test-executor', 'execute', testCases);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(2);
      expect(result.summary).toBeDefined();
    });

    test('应该发出任务开始事件', async () => {
      const startListener = jest.fn();
      manager.on('task-start', startListener);

      const testCases = [{ name: 'test1' }];
      await manager.execute('test-executor', 'execute', testCases);

      expect(startListener).toHaveBeenCalledWith({
        agent: 'test-executor',
        task: 'execute',
      });
    });

    test('应该发出任务完成事件', async () => {
      const completeListener = jest.fn();
      manager.on('task-complete', completeListener);

      const testCases = [{ name: 'test1' }];
      const result = await manager.execute('test-executor', 'execute', testCases);

      expect(completeListener).toHaveBeenCalledWith({
        agent: 'test-executor',
        task: 'execute',
        result,
      });
    });

    test('应该在任务失败时发出错误事件', async () => {
      const errorListener = jest.fn();
      manager.on('task-error', errorListener);

      // 使用无效的任务类型触发错误
      await expect(
        manager.execute('test-executor', 'invalid-task', {})
      ).rejects.toThrow();

      expect(errorListener).toHaveBeenCalled();
      expect(errorListener.mock.calls[0][0].agent).toBe('test-executor');
      expect(errorListener.mock.calls[0][0].task).toBe('invalid-task');
      expect(errorListener.mock.calls[0][0].error).toBeDefined();
    });

    test('应该在代理不存在时抛出错误', async () => {
      await expect(
        manager.execute('non-existent-agent', 'task', {})
      ).rejects.toThrow('Subagent 不存在: non-existent-agent');
    });
  });

  describe('集成测试 - 完整工作流', () => {
    test('应该完成测试执行、报告生成和结果分析的完整流程', async () => {
      // 1. 执行测试
      const testCases = [
        { name: 'integration-test-1' },
        { name: 'integration-test-2' },
        { name: 'integration-test-3' },
      ];

      const testResults = await manager.execute('test-executor', 'execute', testCases);
      expect(testResults.success).toBe(true);
      expect(testResults.results).toHaveLength(3);

      // 2. 直接调用报告生成器
      const generator = manager.get('report-generator');
      const reportResult = await generator.generate(testResults);
      expect(reportResult.success).toBe(true);
      expect(reportResult.reports.html).toBeDefined();
      expect(reportResult.reports.json).toBeDefined();
      expect(reportResult.reports.markdown).toBeDefined();

      // 3. 直接调用结果分析器
      const analyzer = manager.get('result-analyzer');
      const analysisResult = await analyzer.analyze(testResults);
      expect(analysisResult.success).toBe(true);
      expect(analysisResult.analysis.summary).toBeDefined();
      expect(analysisResult.analysis.recommendations).toBeDefined();
    });

    test('应该为每个阶段发出相应事件', async () => {
      const events = [];

      manager.on('task-start', (data) => events.push({ type: 'start', ...data }));
      manager.on('task-complete', (data) => events.push({ type: 'complete', ...data }));

      const testCases = [{ name: 'test1' }];
      await manager.execute('test-executor', 'execute', testCases);

      // 应该有 2 个事件: 1个start + 1个complete
      expect(events.length).toBe(2);
      expect(events.filter(e => e.type === 'start')).toHaveLength(1);
      expect(events.filter(e => e.type === 'complete')).toHaveLength(1);
    });
  });

  describe('并发执行', () => {
    test('应该支持并发执行多个任务', async () => {
      const testCases1 = [{ name: 'concurrent-test-1' }];
      const testCases2 = [{ name: 'concurrent-test-2' }];

      const [result1, result2] = await Promise.all([
        manager.execute('test-executor', 'execute', testCases1),
        manager.execute('test-executor', 'execute', testCases2),
      ]);

      expect(result1.success).toBe(true);
      expect(result2.success).toBe(true);
    });

    test('应该支持不同代理的并发直接调用', async () => {
      const testCases = [{ name: 'test1' }];
      const testResults = await manager.execute('test-executor', 'execute', testCases);

      const generator = manager.get('report-generator');
      const analyzer = manager.get('result-analyzer');

      const [reportResult, analysisResult] = await Promise.all([
        generator.generate(testResults),
        analyzer.analyze(testResults),
      ]);

      expect(reportResult.success).toBe(true);
      expect(analysisResult.success).toBe(true);
    });
  });

  describe('代理状态管理', () => {
    test('执行前代理状态应该是 ready', async () => {
      const executor = manager.get('test-executor');
      expect(executor.status).toBe('ready');
    });

    test('执行后代理状态应该恢复为 ready', async () => {
      const testCases = [{ name: 'test1' }];
      await manager.execute('test-executor', 'execute', testCases);

      const executor = manager.get('test-executor');
      expect(executor.status).toBe('ready');
    });

    test('应该正确累积代理的任务完成数', async () => {
      const executor = manager.get('test-executor');
      const initialCount = executor.tasksCompleted;

      const testCases = [{ name: 'test1' }];
      await manager.execute('test-executor', 'execute', testCases);
      await manager.execute('test-executor', 'execute', testCases);

      expect(executor.tasksCompleted).toBe(initialCount + 2);
    });
  });

  describe('错误处理', () => {
    test('应该捕获并传播执行错误', async () => {
      await expect(
        manager.execute('test-executor', 'unknown-task', {})
      ).rejects.toThrow('未知任务类型: unknown-task');
    });

    test('应该在一个任务失败时不影响其他任务', async () => {
      // 首先尝试执行一个会失败的任务
      await expect(
        manager.execute('test-executor', 'unknown-task', {})
      ).rejects.toThrow();

      // 然后执行一个正常的任务，应该成功
      const testCases = [{ name: 'test1' }];
      const result = await manager.execute('test-executor', 'execute', testCases);

      expect(result.success).toBe(true);
    });
  });

  describe('事件系统', () => {
    test('应该支持移除事件监听器', async () => {
      const listener = jest.fn();
      manager.on('task-start', listener);
      manager.removeListener('task-start', listener);

      const testCases = [{ name: 'test1' }];
      await manager.execute('test-executor', 'execute', testCases);

      expect(listener).not.toHaveBeenCalled();
    });

    test('应该支持一次性事件监听器', async () => {
      const listener = jest.fn();
      manager.once('task-start', listener);

      const testCases = [{ name: 'test1' }];
      await manager.execute('test-executor', 'execute', testCases);
      await manager.execute('test-executor', 'execute', testCases);

      expect(listener).toHaveBeenCalledTimes(1);
    });

    test('应该支持多个监听器订阅同一事件', async () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();
      manager.on('task-start', listener1);
      manager.on('task-start', listener2);

      const testCases = [{ name: 'test1' }];
      await manager.execute('test-executor', 'execute', testCases);

      expect(listener1).toHaveBeenCalled();
      expect(listener2).toHaveBeenCalled();
    });
  });

  describe('边界情况', () => {
    test('应该处理空测试用例', async () => {
      const result = await manager.execute('test-executor', 'execute', []);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(0);
    });

    test('应该处理空测试结果的报告生成', async () => {
      const emptyResults = {
        success: true,
        results: [],
        summary: {
          total: 0,
          passed: 0,
          failed: 0,
          passRate: 'NaN%',
          duration: 0,
        },
      };

      const generator = manager.get('report-generator');
      const result = await generator.generate(emptyResults);

      expect(result.success).toBe(true);
      expect(result.reports).toBeDefined();
    });

    test('应该处理空测试结果的分析', async () => {
      const emptyResults = {
        results: [],
        summary: { total: 0, passed: 0, failed: 0 },
      };

      const analyzer = manager.get('result-analyzer');
      const result = await analyzer.analyze(emptyResults);

      expect(result.success).toBe(true);
      expect(result.analysis).toBeDefined();
    });
  });

  describe('性能测试', () => {
    test('应该能够处理大量测试用例', async () => {
      const largeTestCases = Array(100)
        .fill(null)
        .map((_, i) => ({ name: `test-${i}` }));

      const result = await manager.execute('test-executor', 'execute', largeTestCases);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(100);
    }, 30000); // 增加超时时间

    test('应该能够处理多次连续执行', async () => {
      const testCases = [{ name: 'test1' }];

      for (let i = 0; i < 10; i++) {
        const result = await manager.execute('test-executor', 'execute', testCases);
        expect(result.success).toBe(true);
      }

      const executor = manager.get('test-executor');
      expect(executor.tasksCompleted).toBeGreaterThanOrEqual(10);
    }, 30000); // 增加超时时间
  });
});
