/**
 * Go 测试执行器
 * 支持 go test
 */

const BaseExecutor = require('./base-executor');

class GoExecutor extends BaseExecutor {
  constructor(config) {
    super(config);
    this.framework = 'go-test'; // Go 使用内置的 testing 包
  }

  /**
   * 运行 Go 测试
   */
  async runTests(testPath) {
    const { command, args } = this.generateCommand({ testPath });

    const result = await this.execute(command, args);

    return {
      ...result,
      parsed: this.parseResults(result.stdout + result.stderr),
    };
  }

  /**
   * 生成测试命令
   */
  generateCommand(options) {
    const { testPath = './...', verbose = true } = options;

    return {
      command: 'go',
      args: [
        'test',
        testPath,
        ...(verbose ? ['-v'] : []),
        ...(options.coverage ? ['-cover', '-coverprofile=coverage.out'] : []),
        ...(options.race ? ['-race'] : []),
        ...(options.short ? ['-short'] : []),
        ...(options.run ? [`-run=${options.run}`] : []),
        ...(options.timeout ? [`-timeout=${options.timeout}`] : []),
      ],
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
      packages: [],
    };

    const lines = output.split('\n');
    let currentPackage = null;

    for (const line of lines) {
      // 匹配包测试开始: === RUN   TestExample
      const runMatch = line.match(/=== RUN\s+(\w+)/);
      if (runMatch) {
        results.tests.push({
          name: runMatch[1],
          status: 'running',
        });
      }

      // 匹配测试通过: --- PASS: TestExample (0.00s)
      const passMatch = line.match(/--- PASS:\s+(\w+)\s+\(([\\d.]+)s\)/);
      if (passMatch) {
        const [, name, duration] = passMatch;
        const testIndex = results.tests.findIndex(t => t.name === name);
        if (testIndex !== -1) {
          results.tests[testIndex].status = 'passed';
          results.tests[testIndex].duration = parseFloat(duration) * 1000;
        }
        results.passed++;
      }

      // 匹配测试失败: --- FAIL: TestExample (0.00s)
      const failMatch = line.match(/--- FAIL:\s+(\w+)\s+\(([\\d.]+)s\)/);
      if (failMatch) {
        const [, name, duration] = failMatch;
        const testIndex = results.tests.findIndex(t => t.name === name);
        if (testIndex !== -1) {
          results.tests[testIndex].status = 'failed';
          results.tests[testIndex].duration = parseFloat(duration) * 1000;
        }
        results.failed++;
      }

      // 匹配测试跳过: --- SKIP: TestExample (0.00s)
      const skipMatch = line.match(/--- SKIP:\s+(\w+)\s+\(([\\d.]+)s\)/);
      if (skipMatch) {
        const [, name, duration] = skipMatch;
        const testIndex = results.tests.findIndex(t => t.name === name);
        if (testIndex !== -1) {
          results.tests[testIndex].status = 'skipped';
          results.tests[testIndex].duration = parseFloat(duration) * 1000;
        }
        results.skipped++;
      }

      // 匹配包结果: PASS  或  FAIL
      const pkgPassMatch = line.match(/^(PASS|FAIL)\s+(.+?)\s+([\\d.]+)s/);
      if (pkgPassMatch) {
        const [, status, pkgName, duration] = pkgPassMatch;
        results.packages.push({
          name: pkgName,
          status: status.toLowerCase(),
          duration: parseFloat(duration) * 1000,
        });
      }

      // 匹配覆盖率: coverage: 75.0% of statements
      const coverageMatch = line.match(/coverage:\s+([\\d.]+)%/);
      if (coverageMatch) {
        results.coverage = parseFloat(coverageMatch[1]);
      }

      // 匹配总结: ok  	package	0.123s
      const okMatch = line.match(/^ok\s+(.+?)\s+([\\d.]+)s/);
      if (okMatch) {
        const [, pkgName, duration] = okMatch;
        currentPackage = pkgName;
        results.duration = Math.max(results.duration, parseFloat(duration) * 1000);
      }
    }

    results.total = results.passed + results.failed + results.skipped;
    results.passRate = results.total > 0
      ? ((results.passed / results.total) * 100).toFixed(2) + '%'
      : '0%';

    return results;
  }

  /**
   * 生成测试用例
   */
  async generateTestCase(code, options = {}) {
    const { testType = 'unit', functionName, packageName = 'main' } = options;

    const template = `package ${packageName}

import (
	"testing"
)

// Test${functionName} 测试 ${functionName} 函数
func Test${functionName}(t *testing.T) {
	// Arrange - 准备测试数据
	// TODO: 设置测试输入

	// Act - 执行测试
	// result := ${functionName}()

	// Assert - 验证结果
	// if result == nil {
	// 	t.Error("Expected non-nil result")
	// }
}

// Test${functionName}_EdgeCase 测试边界情况
func Test${functionName}_EdgeCase(t *testing.T) {
	// TODO: 实现边界测试
	t.Skip("待实现")
}

// Test${functionName}_ErrorCase 测试异常情况
func Test${functionName}_ErrorCase(t *testing.T) {
	// TODO: 实现异常测试
	t.Skip("待实现")
}

// Benchmark${functionName} 性能测试
func Benchmark${functionName}(b *testing.B) {
	for i := 0; i < b.N; i++ {
		// TODO: 执行被测函数
		// ${functionName}()
	}
}

// Example${functionName} 示例测试
func Example${functionName}() {
	// TODO: 添加示例代码
	// result := ${functionName}()
	// fmt.Println(result)
	// Output: expected output
}

// 表格驱动测试
func Test${functionName}_TableDriven(t *testing.T) {
	tests := []struct {
		name     string
		input    interface{}
		expected interface{}
		wantErr  bool
	}{
		{
			name:     "normal case",
			input:    nil,
			expected: nil,
			wantErr:  false,
		},
		{
			name:     "edge case",
			input:    nil,
			expected: nil,
			wantErr:  false,
		},
		{
			name:     "error case",
			input:    nil,
			expected: nil,
			wantErr:  true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			// TODO: 执行测试
			// result, err := ${functionName}(tt.input)

			// if (err != nil) != tt.wantErr {
			// 	t.Errorf("${functionName}() error = %v, wantErr %v", err, tt.wantErr)
			// 	return
			// }

			// if !reflect.DeepEqual(result, tt.expected) {
			// 	t.Errorf("${functionName}() = %v, want %v", result, tt.expected)
			// }
		})
	}
}

// 子测试
func Test${functionName}_Subtests(t *testing.T) {
	t.Run("subtest 1", func(t *testing.T) {
		// TODO: 子测试 1
	})

	t.Run("subtest 2", func(t *testing.T) {
		// TODO: 子测试 2
	})
}

// 并行测试
func Test${functionName}_Parallel(t *testing.T) {
	t.Parallel()

	t.Run("parallel test 1", func(t *testing.T) {
		t.Parallel()
		// TODO: 并行测试 1
	})

	t.Run("parallel test 2", func(t *testing.T) {
		t.Parallel()
		// TODO: 并行测试 2
	})
}
`;

    return {
      code: template,
      framework: 'go-test',
      language: 'go',
    };
  }
}

module.exports = GoExecutor;
