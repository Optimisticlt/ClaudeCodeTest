/**
 * Java 测试执行器
 * 支持 JUnit, TestNG, Maven, Gradle
 */

const BaseExecutor = require('./base-executor');

class JavaExecutor extends BaseExecutor {
  constructor(config) {
    super(config);
    this.framework = config.framework || 'junit';
    this.buildTool = config.buildTool || 'maven';
  }

  /**
   * 运行 Java 测试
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
    const { testPath = 'src/test/java', verbose = true } = options;

    if (this.buildTool === 'maven') {
      return {
        command: 'mvn',
        args: [
          'test',
          ...(testPath ? [`-Dtest=${testPath}`] : []),
          ...(verbose ? ['-X'] : []),
          ...(options.skipCompile ? ['-DskipTests=false'] : []),
        ],
      };
    }

    if (this.buildTool === 'gradle') {
      return {
        command: 'gradle',
        args: [
          'test',
          ...(testPath ? [`--tests`, testPath] : []),
          ...(verbose ? ['--info'] : []),
          ...(options.parallel ? ['--parallel'] : []),
        ],
      };
    }

    // 默认使用 Maven
    return {
      command: 'mvn',
      args: ['test'],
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

    if (this.buildTool === 'maven') {
      // 解析 Maven Surefire 输出
      const lines = output.split('\n');

      for (const line of lines) {
        // 匹配测试结果: [INFO] Running com.example.TestClass
        if (line.includes('Running ')) {
          const match = line.match(/Running (.+)/);
          if (match) {
            results.tests.push({
              name: match[1],
              status: 'running',
            });
          }
        }

        // 匹配失败: [ERROR] testMethod(com.example.TestClass)
        if (line.includes('[ERROR]') && line.includes('(')) {
          const match = line.match(/\[ERROR\]\s+(\w+)\(([^)]+)\)/);
          if (match) {
            const [, method, className] = match;
            const testIndex = results.tests.findIndex(t => t.name === className);
            if (testIndex !== -1) {
              results.tests[testIndex].status = 'failed';
              results.tests[testIndex].method = method;
            }
          }
        }
      }

      // 解析总结: Tests run: 5, Failures: 1, Errors: 0, Skipped: 0
      const summaryMatch = output.match(
        /Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+)/
      );
      if (summaryMatch) {
        const [, total, failures, errors, skipped] = summaryMatch;
        results.total = parseInt(total);
        results.failed = parseInt(failures);
        results.errors = parseInt(errors);
        results.skipped = parseInt(skipped);
        results.passed = results.total - results.failed - results.errors - results.skipped;
      }

      // 解析执行时间: Time elapsed: 2.345 s
      const timeMatch = output.match(/Time elapsed: ([\\d.]+) s/);
      if (timeMatch) {
        results.duration = parseFloat(timeMatch[1]) * 1000; // 转换为毫秒
      }
    } else if (this.buildTool === 'gradle') {
      // 解析 Gradle 输出
      const lines = output.split('\n');

      for (const line of lines) {
        // 匹配测试结果
        const testMatch = line.match(/(.+?) > (.+?) (PASSED|FAILED|SKIPPED)/);
        if (testMatch) {
          const [, className, method, status] = testMatch;
          results.tests.push({
            name: className,
            method,
            status: status.toLowerCase(),
          });

          if (status === 'PASSED') results.passed++;
          else if (status === 'FAILED') results.failed++;
          else if (status === 'SKIPPED') results.skipped++;
        }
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
    const { testType = 'unit', className, packageName = 'com.example.test' } = options;

    if (this.framework === 'junit') {
      const template = `package ${packageName};

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.AfterEach;
import static org.junit.jupiter.api.Assertions.*;

/**
 * ${className} 测试类
 */
public class ${className}Test {

    private ${className} instance;

    @BeforeEach
    void setUp() {
        // 初始化测试数据
        instance = new ${className}();
    }

    @Test
    void test${className}_NormalCase() {
        // Arrange - 准备测试数据
        // TODO: 设置测试数据

        // Act - 执行测试
        // TODO: 调用被测方法

        // Assert - 验证结果
        assertNotNull(instance);
    }

    @Test
    void test${className}_EdgeCase() {
        // TODO: 实现边界测试
    }

    @Test
    void test${className}_ExceptionCase() {
        // TODO: 实现异常测试
        assertThrows(Exception.class, () -> {
            // 触发异常的代码
        });
    }

    @AfterEach
    void tearDown() {
        // 清理资源
        instance = null;
    }
}
`;

      return {
        code: template,
        framework: 'junit',
        language: 'java',
      };
    }

    if (this.framework === 'testng') {
      const template = `package ${packageName};

import org.testng.annotations.Test;
import org.testng.annotations.BeforeMethod;
import org.testng.annotations.AfterMethod;
import static org.testng.Assert.*;

/**
 * ${className} 测试类
 */
public class ${className}Test {

    private ${className} instance;

    @BeforeMethod
    public void setUp() {
        instance = new ${className}();
    }

    @Test
    public void test${className}_NormalCase() {
        // Arrange
        // TODO: 设置测试数据

        // Act
        // TODO: 调用被测方法

        // Assert
        assertNotNull(instance);
    }

    @Test
    public void test${className}_EdgeCase() {
        // TODO: 实现边界测试
    }

    @Test(expectedExceptions = Exception.class)
    public void test${className}_ExceptionCase() {
        // TODO: 触发异常的代码
    }

    @AfterMethod
    public void tearDown() {
        instance = null;
    }
}
`;

      return {
        code: template,
        framework: 'testng',
        language: 'java',
      };
    }

    // 默认返回 JUnit 模板
    return this.generateTestCase(code, { ...options, framework: 'junit' });
  }
}

module.exports = JavaExecutor;
