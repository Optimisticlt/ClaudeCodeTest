/**
 * TypeScript 测试执行器
 * 支持 Jest, Mocha (with ts-node)
 */

const BaseExecutor = require('./base-executor');

class TypeScriptExecutor extends BaseExecutor {
  constructor(config) {
    super(config);
    this.framework = config.framework || 'jest';
  }

  /**
   * 运行 TypeScript 测试
   */
  async runTests(testPath) {
    const { command, args } = this.generateCommand({ testPath });

    const result = await this.execute(command, args);

    return {
      ...result,
      parsed: this.parseResults(result.stdout),
    };
  }

  /**
   * 生成测试命令
   */
  generateCommand(options) {
    const { testPath = 'tests/', verbose = true } = options;

    if (this.framework === 'jest') {
      return {
        command: 'npx',
        args: [
          'jest',
          testPath,
          '--preset=ts-jest',
          ...(verbose ? ['--verbose'] : []),
          ...(options.coverage ? ['--coverage'] : []),
          ...(options.watch ? ['--watch'] : []),
          '--testEnvironment=node',
        ],
      };
    }

    if (this.framework === 'mocha') {
      return {
        command: 'npx',
        args: [
          'mocha',
          '--require', 'ts-node/register',
          '--extensions', 'ts',
          testPath,
          ...(verbose ? ['--reporter', 'spec'] : []),
          ...(options.watch ? ['--watch'] : []),
        ],
      };
    }

    // 默认使用 Jest
    return {
      command: 'npx',
      args: ['jest', testPath, '--preset=ts-jest'],
    };
  }

  /**
   * 解析测试结果
   */
  parseResults(output) {
    const results = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      errors: 0,
      duration: 0,
      tests: [],
    };

    if (this.framework === 'jest') {
      // 解析 Jest 输出
      const lines = output.split('\n');

      for (const line of lines) {
        // 匹配测试结果: ✓ should do something (5 ms)
        const passMatch = line.match(/✓\s+(.+?)\s+\((\d+)\s*ms\)/);
        if (passMatch) {
          const [, name, duration] = passMatch;
          results.tests.push({
            name: name.trim(),
            status: 'passed',
            duration: parseInt(duration),
          });
          results.passed++;
        }

        // 匹配失败: ✕ should fail (10 ms)
        const failMatch = line.match(/✕\s+(.+?)\s+\((\d+)\s*ms\)/);
        if (failMatch) {
          const [, name, duration] = failMatch;
          results.tests.push({
            name: name.trim(),
            status: 'failed',
            duration: parseInt(duration),
          });
          results.failed++;
        }

        // 匹配跳过: ○ skipped test
        const skipMatch = line.match(/○\s+(.+)/);
        if (skipMatch) {
          results.tests.push({
            name: skipMatch[1].trim(),
            status: 'skipped',
          });
          results.skipped++;
        }
      }

      // 解析总结: Tests: 5 passed, 5 total
      const summaryMatch = output.match(/Tests:\s+(?:(\d+) failed,\s*)?(?:(\d+) passed,\s*)?(?:(\d+) skipped,\s*)?(\d+) total/);
      if (summaryMatch) {
        const [, failed, passed, skipped, total] = summaryMatch;
        results.failed = failed ? parseInt(failed) : 0;
        results.passed = passed ? parseInt(passed) : 0;
        results.skipped = skipped ? parseInt(skipped) : 0;
        results.total = parseInt(total);
      }

      // 解析执行时间: Time: 2.345 s
      const timeMatch = output.match(/Time:\s+([\\d.]+)\s*s/);
      if (timeMatch) {
        results.duration = parseFloat(timeMatch[1]) * 1000;
      }
    } else if (this.framework === 'mocha') {
      // 解析 Mocha 输出
      const lines = output.split('\n');

      for (const line of lines) {
        // 匹配通过: ✓ should do something (5ms)
        const passMatch = line.match(/✓\s+(.+?)\s+\((\d+)ms\)/);
        if (passMatch) {
          const [, name, duration] = passMatch;
          results.tests.push({
            name: name.trim(),
            status: 'passed',
            duration: parseInt(duration),
          });
          results.passed++;
        }

        // 匹配失败: 1) should fail
        const failMatch = line.match(/\d+\)\s+(.+)/);
        if (failMatch && !line.includes('passing')) {
          results.tests.push({
            name: failMatch[1].trim(),
            status: 'failed',
          });
          results.failed++;
        }

        // 匹配跳过: - should skip
        const skipMatch = line.match(/-\s+(.+)/);
        if (skipMatch) {
          results.tests.push({
            name: skipMatch[1].trim(),
            status: 'skipped',
          });
          results.skipped++;
        }
      }

      // 解析总结: 5 passing (123ms)
      const passingSummary = output.match(/(\d+) passing \((\d+)ms\)/);
      if (passingSummary) {
        results.passed = parseInt(passingSummary[1]);
        results.duration = parseInt(passingSummary[2]);
      }

      const failingSummary = output.match(/(\d+) failing/);
      if (failingSummary) {
        results.failed = parseInt(failingSummary[1]);
      }

      results.total = results.passed + results.failed + results.skipped;
    }

    results.passRate = results.total > 0
      ? ((results.passed / results.total) * 100).toFixed(2) + '%'
      : '0%';

    return results;
  }

  /**
   * 生成测试用例
   */
  async generateTestCase(code, options = {}) {
    const { testType = 'unit', functionName, modulePath = './module' } = options;

    if (this.framework === 'jest') {
      const template = `import { ${functionName} } from '${modulePath}';

describe('${functionName}', () => {
  beforeEach(() => {
    // 初始化测试环境
  });

  afterEach(() => {
    // 清理资源
  });

  it('should handle normal case', () => {
    // Arrange - 准备测试数据
    const input = 'test';

    // Act - 执行测试
    const result = ${functionName}(input);

    // Assert - 验证结果
    expect(result).toBeDefined();
    expect(result).not.toBeNull();
  });

  it('should handle edge case', () => {
    // TODO: 实现边界测试
    expect(true).toBe(true);
  });

  it('should handle error case', () => {
    // TODO: 实现异常测试
    expect(() => {
      ${functionName}(null);
    }).toThrow();
  });

  it('should handle async operations', async () => {
    // 异步测试示例
    const result = await Promise.resolve('test');
    expect(result).toBe('test');
  });
});
`;

      return {
        code: template,
        framework: 'jest',
        language: 'typescript',
      };
    }

    if (this.framework === 'mocha') {
      const template = `import { expect } from 'chai';
import { ${functionName} } from '${modulePath}';

describe('${functionName}', () => {
  before(() => {
    // 全局初始化
  });

  after(() => {
    // 全局清理
  });

  beforeEach(() => {
    // 每个测试前初始化
  });

  afterEach(() => {
    // 每个测试后清理
  });

  it('should handle normal case', () => {
    // Arrange
    const input = 'test';

    // Act
    const result = ${functionName}(input);

    // Assert
    expect(result).to.exist;
    expect(result).to.not.be.null;
  });

  it('should handle edge case', () => {
    // TODO: 实现边界测试
    expect(true).to.be.true;
  });

  it('should handle error case', () => {
    // TODO: 实现异常测试
    expect(() => {
      ${functionName}(null);
    }).to.throw();
  });

  it('should handle async operations', async () => {
    const result = await Promise.resolve('test');
    expect(result).to.equal('test');
  });
});
`;

      return {
        code: template,
        framework: 'mocha',
        language: 'typescript',
      };
    }

    // 默认返回 Jest 模板（避免无限递归，直接设置 framework）
    const jestOptions = { ...options, framework: 'jest' };
    // 强制使用 jest，不再递归
    if (this.framework !== 'jest') {
      this.framework = 'jest';
      return this.generateTestCase(code, jestOptions);
    }

    // 如果已经是 jest，返回基本模板
    return {
      code: `// 测试模板\nimport { expect } from '@jest/globals';\n\ntest('example', () => {\n  expect(true).toBe(true);\n});`,
      framework: 'jest',
      language: 'typescript',
    };
  }
}

module.exports = TypeScriptExecutor;
