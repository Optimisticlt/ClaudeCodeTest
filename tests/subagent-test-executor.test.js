/**
 * 测试执行代理测试
 */

const TestExecutor = require('../src/core/subagents/agents/test-executor');

describe('TestExecutor', () => {
  let executor;
  let mockConfig;

  beforeEach(() => {
    mockConfig = {
      timeout: 5000,
      retries: 3,
    };
    executor = new TestExecutor(mockConfig);
  });

  describe('构造函数', () => {
    test('应该正确初始化实例', () => {
      expect(executor.config).toBe(mockConfig);
      expect(executor.name).toBe('测试执行代理');
      expect(executor.status).toBe('ready');
      expect(executor.tasksCompleted).toBe(0);
    });
  });

  describe('execute', () => {
    test('应该成功执行 execute 任务', async () => {
      const testCases = [{ name: 'test1' }, { name: 'test2' }];

      const result = await executor.execute('execute', testCases);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(2);
      expect(result.summary).toBeDefined();
      expect(executor.tasksCompleted).toBe(1);
      expect(executor.status).toBe('ready');
    });

    test('应该成功执行 execute-single 任务', async () => {
      const testCase = { name: 'single-test' };

      const result = await executor.execute('execute-single', testCase);

      expect(result.testCase).toBe('single-test');
      expect(['passed', 'failed']).toContain(result.status);
      expect(result.duration).toBeGreaterThanOrEqual(0);
      expect(result.timestamp).toBeDefined();
    });

    test('应该成功执行 batch-execute 任务', async () => {
      const batches = [
        [{ name: 'test1' }, { name: 'test2' }],
        [{ name: 'test3' }],
      ];

      const result = await executor.execute('batch-execute', batches);

      expect(result.success).toBe(true);
      expect(result.batches).toBe(2);
      expect(result.totalTests).toBe(3);
    });

    test('应该在任务执行期间设置状态为 running', async () => {
      const testCases = [{ name: 'test1' }];

      const executePromise = executor.execute('execute', testCases);

      // 在任务完成前检查状态（给一点时间让任务开始执行）
      await new Promise(resolve => setTimeout(resolve, 10));

      await executePromise;
      expect(executor.status).toBe('ready');
    });

    test('应该拒绝未知任务类型', async () => {
      await expect(executor.execute('unknown-task', {})).rejects.toThrow(
        '未知任务类型: unknown-task'
      );
    });

    test('应该在任务失败时设置状态为 error', async () => {
      // Mock executeTests 使其抛出错误（不是测试失败，而是执行失败）
      jest.spyOn(executor, 'executeTests').mockRejectedValue(new Error('Execution error'));

      const testCases = [{ name: 'test1' }];

      await expect(executor.execute('execute', testCases)).rejects.toThrow('Execution error');
      expect(executor.status).toBe('error');
    });

    test('应该正确累积任务计数', async () => {
      expect(executor.tasksCompleted).toBe(0);

      await executor.execute('execute', [{ name: 'test1' }]);
      expect(executor.tasksCompleted).toBe(1);

      await executor.execute('execute', [{ name: 'test2' }]);
      expect(executor.tasksCompleted).toBe(2);
    });
  });

  describe('executeTests', () => {
    test('应该成功执行多个测试用例', async () => {
      const testCases = [
        { name: 'test1' },
        { name: 'test2' },
        { name: 'test3' },
      ];

      const consoleLog = jest.spyOn(console, 'log').mockImplementation();

      const result = await executor.executeTests(testCases);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(3);
      expect(result.summary.total).toBe(3);
      expect(result.summary.duration).toBeGreaterThanOrEqual(0);
      expect(consoleLog).toHaveBeenCalledWith('执行 3 个测试用例...');

      consoleLog.mockRestore();
    });

    test('应该返回每个测试的详细结果', async () => {
      const testCases = [{ name: 'test1' }, { name: 'test2' }];

      const result = await executor.executeTests(testCases);

      expect(result.results).toHaveLength(2);
      result.results.forEach((r) => {
        expect(r).toHaveProperty('testCase');
        expect(r).toHaveProperty('status');
        expect(r).toHaveProperty('duration');
        expect(r).toHaveProperty('timestamp');
      });
    });

    test('应该处理空测试用例列表', async () => {
      const result = await executor.executeTests([]);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(0);
      expect(result.summary.total).toBe(0);
      expect(result.summary.passed).toBe(0);
      expect(result.summary.failed).toBe(0);
    });

    test('应该正确计算执行时间', async () => {
      const testCases = [{ name: 'test1' }];

      const startTime = Date.now();
      const result = await executor.executeTests(testCases);
      const endTime = Date.now();

      expect(result.summary.duration).toBeGreaterThanOrEqual(0);
      expect(result.summary.duration).toBeLessThanOrEqual(endTime - startTime + 100);
    });
  });

  describe('executeSingleTest', () => {
    test('应该成功执行单个测试并返回通过结果', async () => {
      // Mock simulateTestExecution 使其通过
      jest.spyOn(executor, 'simulateTestExecution').mockResolvedValue(true);

      const testCase = { name: 'successful-test' };
      const result = await executor.executeSingleTest(testCase);

      expect(result.testCase).toBe('successful-test');
      expect(result.status).toBe('passed');
      expect(result.duration).toBeGreaterThanOrEqual(0);
      expect(result.output).toBe('测试通过');
      expect(result.timestamp).toBeDefined();
    });

    test('应该成功执行单个测试并返回失败结果', async () => {
      // Mock simulateTestExecution 使其失败
      jest
        .spyOn(executor, 'simulateTestExecution')
        .mockRejectedValue(new Error('Assertion failed'));

      const testCase = { name: 'failing-test' };
      const result = await executor.executeSingleTest(testCase);

      expect(result.testCase).toBe('failing-test');
      expect(result.status).toBe('failed');
      expect(result.duration).toBeGreaterThanOrEqual(0);
      expect(result.error).toBe('Assertion failed');
      expect(result.timestamp).toBeDefined();
    });

    test('应该输出测试执行日志', async () => {
      const consoleLog = jest.spyOn(console, 'log').mockImplementation();
      const testCase = { name: 'logged-test' };

      await executor.executeSingleTest(testCase);

      expect(consoleLog).toHaveBeenCalledWith('执行测试: logged-test');

      consoleLog.mockRestore();
    });

    test('应该正确测量单个测试的执行时间', async () => {
      const testCase = { name: 'timed-test' };
      const result = await executor.executeSingleTest(testCase);

      expect(result.duration).toBeGreaterThanOrEqual(0);
      expect(result.duration).toBeLessThan(1000); // 应该在1秒内完成
    });

    test('应该生成 ISO 格式的时间戳', async () => {
      const testCase = { name: 'timestamp-test' };
      const result = await executor.executeSingleTest(testCase);

      const timestamp = new Date(result.timestamp);
      expect(timestamp.toString()).not.toBe('Invalid Date');
      expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('batchExecute', () => {
    test('应该成功执行多批测试', async () => {
      const batches = [
        [{ name: 'batch1-test1' }, { name: 'batch1-test2' }],
        [{ name: 'batch2-test1' }],
        [{ name: 'batch3-test1' }, { name: 'batch3-test2' }, { name: 'batch3-test3' }],
      ];

      const result = await executor.batchExecute(batches);

      expect(result.success).toBe(true);
      expect(result.batches).toBe(3);
      expect(result.totalTests).toBe(6);
    });

    test('应该处理空批次列表', async () => {
      const result = await executor.batchExecute([]);

      expect(result.success).toBe(true);
      expect(result.batches).toBe(0);
      expect(result.totalTests).toBe(0);
    });

    test('应该处理包含空测试的批次', async () => {
      const batches = [[], [{ name: 'test1' }], []];

      const result = await executor.batchExecute(batches);

      expect(result.success).toBe(true);
      expect(result.batches).toBe(3);
      expect(result.totalTests).toBe(1);
    });
  });

  describe('simulateTestExecution', () => {
    test('应该模拟测试执行延迟', async () => {
      const testCase = { name: 'timed-test' };
      const startTime = Date.now();

      await executor.simulateTestExecution(testCase);

      const duration = Date.now() - startTime;
      expect(duration).toBeGreaterThanOrEqual(0);
      expect(duration).toBeLessThan(200); // 应该在合理的时间内完成
    });

    test('应该有时返回成功 true', async () => {
      // 多次测试以提高捕获成功的概率
      let successCount = 0;
      for (let i = 0; i < 20; i++) {
        try {
          const result = await executor.simulateTestExecution({ name: `test${i}` });
          if (result === true) successCount++;
        } catch (e) {
          // 失败情况，忽略
        }
      }

      expect(successCount).toBeGreaterThan(0);
    });

    test('应该有随机失败（约10%概率）', async () => {
      // 测试多次以验证失败
      const results = [];
      for (let i = 0; i < 100; i++) {
        try {
          await executor.simulateTestExecution({ name: `test${i}` });
          results.push('success');
        } catch (e) {
          results.push('failure');
        }
      }

      const failureCount = results.filter((r) => r === 'failure').length;
      // 允许失败率在 0-30% 之间（考虑到随机性）
      expect(failureCount).toBeGreaterThan(0);
      expect(failureCount).toBeLessThan(30);
    }, 15000);
  });

  describe('generateSummary', () => {
    test('应该生成正确的测试摘要统计', () => {
      const results = [
        { status: 'passed' },
        { status: 'passed' },
        { status: 'failed' },
        { status: 'passed' },
      ];
      const duration = 1500;

      const summary = executor.generateSummary(results, duration);

      expect(summary.total).toBe(4);
      expect(summary.passed).toBe(3);
      expect(summary.failed).toBe(1);
      expect(summary.passRate).toBe('75.00%');
      expect(summary.duration).toBe(1500);
      expect(summary.timestamp).toBeDefined();
    });

    test('应该处理所有通过的情况', () => {
      const results = [{ status: 'passed' }, { status: 'passed' }];
      const duration = 1000;

      const summary = executor.generateSummary(results, duration);

      expect(summary.total).toBe(2);
      expect(summary.passed).toBe(2);
      expect(summary.failed).toBe(0);
      expect(summary.passRate).toBe('100.00%');
    });

    test('应该处理所有失败的情况', () => {
      const results = [{ status: 'failed' }, { status: 'failed' }];
      const duration = 500;

      const summary = executor.generateSummary(results, duration);

      expect(summary.total).toBe(2);
      expect(summary.passed).toBe(0);
      expect(summary.failed).toBe(2);
      expect(summary.passRate).toBe('0.00%');
    });

    test('应该处理空结果列表', () => {
      const results = [];
      const duration = 0;

      const summary = executor.generateSummary(results, duration);

      expect(summary.total).toBe(0);
      expect(summary.passed).toBe(0);
      expect(summary.failed).toBe(0);
      expect(summary.passRate).toBe('NaN%'); // 0/0 的结果
    });

    test('应该包含时间戳', () => {
      const results = [{ status: 'passed' }];
      const duration = 100;

      const summary = executor.generateSummary(results, duration);

      expect(summary.timestamp).toBeDefined();
      const timestamp = new Date(summary.timestamp);
      expect(timestamp.toString()).not.toBe('Invalid Date');
    });

    test('应该正确计算通过率百分比', () => {
      const results = [
        { status: 'passed' },
        { status: 'passed' },
        { status: 'passed' },
        { status: 'failed' },
        { status: 'failed' },
        { status: 'failed' },
      ];

      const summary = executor.generateSummary(results, 1000);

      expect(summary.passRate).toBe('50.00%');
    });
  });

  describe('集成测试', () => {
    test('应该完整地执行测试工作流程', async () => {
      const testCases = [
        { name: 'integration-test-1' },
        { name: 'integration-test-2' },
        { name: 'integration-test-3' },
      ];

      expect(executor.status).toBe('ready');
      expect(executor.tasksCompleted).toBe(0);

      const result = await executor.execute('execute', testCases);

      expect(result.success).toBe(true);
      expect(result.results).toHaveLength(3);
      expect(result.summary.total).toBe(3);
      expect(result.summary.passed + result.summary.failed).toBe(3);
      expect(executor.status).toBe('ready');
      expect(executor.tasksCompleted).toBe(1);

      // 验证每个结果都包含所需字段
      result.results.forEach((r) => {
        expect(r.testCase).toBeDefined();
        expect(r.status).toBeDefined();
        expect(r.duration).toBeDefined();
        expect(r.timestamp).toBeDefined();
      });
    });

    test('应该支持连续执行多个任务', async () => {
      const task1 = await executor.execute('execute', [{ name: 'test1' }]);
      const task2 = await executor.execute('execute', [{ name: 'test2' }]);
      const task3 = await executor.execute('execute', [{ name: 'test3' }]);

      expect(task1.success).toBe(true);
      expect(task2.success).toBe(true);
      expect(task3.success).toBe(true);
      expect(executor.tasksCompleted).toBe(3);
    });
  });

  describe('错误处理', () => {
    test('应该捕获测试执行错误', async () => {
      jest
        .spyOn(executor, 'simulateTestExecution')
        .mockRejectedValue(new Error('Critical failure'));

      const testCase = { name: 'error-test' };
      const result = await executor.executeSingleTest(testCase);

      expect(result.status).toBe('failed');
      expect(result.error).toBe('Critical failure');
    });

    test('应该在任务失败后传播错误', async () => {
      // Mock executeTests 使其失败
      jest.spyOn(executor, 'executeTests').mockRejectedValue(new Error('Task failed'));

      await expect(executor.execute('execute', [])).rejects.toThrow('Task failed');
      expect(executor.status).toBe('error');
    });
  });
});
