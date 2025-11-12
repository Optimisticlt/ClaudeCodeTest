/**
 * 基础执行器测试
 */

const BaseExecutor = require('../src/core/language/executors/base-executor');

describe('BaseExecutor', () => {
  let executor;

  beforeEach(() => {
    executor = new BaseExecutor({
      timeout: 5000,
      retries: 2
    });
  });

  describe('构造函数', () => {
    test('应该正确初始化配置', () => {
      expect(executor.config.timeout).toBe(5000);
      expect(executor.config.retries).toBe(2);
      expect(executor.status).toBe('idle');
    });

    test('应该使用默认配置', () => {
      const defaultExecutor = new BaseExecutor({});
      expect(defaultExecutor.config.timeout).toBe(300000);
      expect(defaultExecutor.config.retries).toBe(0);
    });
  });

  describe('execute', () => {
    test('应该成功执行简单命令', async () => {
      const result = await executor.execute('node', ['-v']);

      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('v');
      expect(executor.status).toBe('completed');
    });

    test('应该捕获命令输出', async () => {
      const result = await executor.execute('node', ['-e', 'console.log(123)']);

      expect(result.stdout).toContain('123');
      expect(result.exitCode).toBe(0);
    });

    test('应该处理命令错误', async () => {
      const result = await executor.execute('node', ['-e', 'process.exit(1)']);

      expect(result.exitCode).not.toBe(0);
      expect(executor.status).toBe('failed');
    });

    test('应该处理不存在的命令', async () => {
      const result = await executor.execute('nonexistent-command-xyz');

      // Windows 返回 1，其他系统可能返回 -1 或其他非 0 值
      expect(result.exitCode).not.toBe(0);
      expect(result.success).toBe(false);
      expect(executor.status).toBe('failed');
    });

    test('应该触发 start 事件', (done) => {
      executor.once('start', ({ command, args }) => {
        expect(command).toBe('node');
        expect(args).toEqual(['-v']);
        done();
      });

      executor.execute('node', ['-v']);
    });

    test('应该触发 output 事件', (done) => {
      executor.once('output', (output) => {
        expect(output).toBeDefined();
        done();
      });

      executor.execute('node', ['-e', 'console.log(123)']);
    });

    test('应该触发 complete 事件', (done) => {
      executor.once('complete', (result) => {
        expect(result.exitCode).toBeDefined();
        done();
      });

      executor.execute('node', ['-v']);
    });
  });

  describe('getStatus', () => {
    test('应该返回初始状态', () => {
      expect(executor.getStatus()).toBe('idle');
    });

    test('应该在执行后返回正确状态', async () => {
      await executor.execute('node', ['-v']);
      expect(executor.getStatus()).toBe('completed');
    });
  });

  describe('抽象方法', () => {
    test('runTests 应该抛出未实现错误', async () => {
      await expect(executor.runTests()).rejects.toThrow('必须由子类实现');
    });

    test('generateCommand 应该抛出未实现错误', () => {
      expect(() => executor.generateCommand()).toThrow('必须由子类实现');
    });

    test('parseResults 应该抛出未实现错误', () => {
      expect(() => executor.parseResults()).toThrow('必须由子类实现');
    });

    test('generateTestCase 应该抛出未实现错误', async () => {
      await expect(executor.generateTestCase()).rejects.toThrow('必须由子类实现');
    });
  });

  describe('超时处理', () => {
    test('应该处理超时情况', async () => {
      const shortTimeoutExecutor = new BaseExecutor({ timeout: 100 });

      // 创建一个会超时的命令 - 使用 while 循环而不是 setTimeout
      const result = await shortTimeoutExecutor.execute(
        'node',
        ['-e', 'while(true){}']
      );

      // 超时应该导致进程被终止
      expect(result.exitCode).toBe(-1);
      expect(result.error).toBe('Timeout');
    }, 10000);
  });

  describe('事件处理', () => {
    test('应该支持多个监听器', async () => {
      let outputCount = 0;

      executor.on('output', () => outputCount++);
      executor.on('output', () => outputCount++);

      await executor.execute('node', ['-e', 'console.log(123)']);

      expect(outputCount).toBeGreaterThan(0);
    });

    test('应该能移除事件监听器', () => {
      const listener = jest.fn();

      executor.on('output', listener);
      executor.removeListener('output', listener);

      executor.emit('output', 'test');

      expect(listener).not.toHaveBeenCalled();
    });
  });
});
