/**
 * Python 测试执行器
 * 支持 pytest, unittest
 */

const BaseExecutor = require('./base-executor');

class PythonExecutor extends BaseExecutor {
  constructor(config) {
    super(config);
    this.framework = config.framework || 'pytest';
  }

  /**
   * 运行 Python 测试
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

    if (this.framework === 'pytest') {
      return {
        command: 'pytest',
        args: [
          testPath,
          '-v',  // verbose
          '--tb=short',  // short traceback
          '--color=yes',  // colored output
          ...(options.coverage ? ['--cov', '--cov-report=html'] : []),
        ],
      };
    }

    if (this.framework === 'unittest') {
      return {
        command: 'python',
        args: ['-m', 'unittest', 'discover', '-s', testPath, '-v'],
      };
    }

    // 默认使用 pytest
    return {
      command: 'pytest',
      args: [testPath, '-v'],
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

    if (this.framework === 'pytest') {
      // 解析 pytest 输出
      const lines = output.split('\n');

      for (const line of lines) {
        // 匹配测试结果行: test_name.py::test_function PASSED
        const testMatch = line.match(/(.+?)::([\w_]+)\s+(PASSED|FAILED|SKIPPED|ERROR)/);

        if (testMatch) {
          const [, file, name, status] = testMatch;
          results.tests.push({
            file,
            name,
            status: status.toLowerCase(),
            fullName: `${file}::${name}`,
          });

          if (status === 'PASSED') results.passed++;
          else if (status === 'FAILED') results.failed++;
          else if (status === 'SKIPPED') results.skipped++;
          else if (status === 'ERROR') results.errors++;
        }
      }

      // 解析总结行: === 3 passed in 0.05s ===
      const summaryMatch = output.match(/=== (.+?) in ([\d.]+)s ===/);
      if (summaryMatch) {
        const [, summary, duration] = summaryMatch;
        results.duration = parseFloat(duration) * 1000; // 转换为毫秒

        const passedMatch = summary.match(/(\d+) passed/);
        const failedMatch = summary.match(/(\d+) failed/);
        const skippedMatch = summary.match(/(\d+) skipped/);

        if (passedMatch) results.passed = parseInt(passedMatch[1]);
        if (failedMatch) results.failed = parseInt(failedMatch[1]);
        if (skippedMatch) results.skipped = parseInt(skippedMatch[1]);
      }
    }

    results.total = results.passed + results.failed + results.skipped + results.errors;
    results.passRate = results.total > 0
      ? ((results.passed / results.total) * 100).toFixed(2) + '%'
      : '0%';

    return results;
  }

  /**
   * 生成测试用例
   */
  async generateTestCase(code, options = {}) {
    const { testType = 'unit', functionName } = options;

    // AI 生成的 pytest 测试模板
    const template = `
import pytest
from ${options.module || 'module'} import ${functionName}

class Test${functionName.charAt(0).toUpperCase() + functionName.slice(1)}:
    """${functionName} 函数的测试类"""

    def test_${functionName}_normal_case(self):
        """测试正常情况"""
        # Arrange
        # TODO: 设置测试数据

        # Act
        result = ${functionName}()

        # Assert
        assert result is not None

    def test_${functionName}_edge_case(self):
        """测试边界情况"""
        # TODO: 实现边界测试
        pass

    def test_${functionName}_error_case(self):
        """测试异常情况"""
        # TODO: 实现异常测试
        with pytest.raises(Exception):
            ${functionName}(invalid_input)
`;

    return {
      code: template,
      framework: 'pytest',
      language: 'python',
    };
  }
}

module.exports = PythonExecutor;
