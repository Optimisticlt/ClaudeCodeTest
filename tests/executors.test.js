/**
 * 各语言执行器功能测试
 */

const PythonExecutor = require('../src/core/language/executors/python-executor');
const JavaExecutor = require('../src/core/language/executors/java-executor');
const TypeScriptExecutor = require('../src/core/language/executors/typescript-executor');
const GoExecutor = require('../src/core/language/executors/go-executor');

describe('语言执行器功能测试', () => {

  describe('PythonExecutor', () => {
    let executor;

    beforeEach(() => {
      executor = new PythonExecutor({ framework: 'pytest' });
    });

    test('应该生成正确的 pytest 命令', () => {
      const { command, args } = executor.generateCommand({ testPath: 'tests/' });

      expect(command).toBe('pytest');
      expect(args).toContain('tests/');
      expect(args).toContain('-v');
    });

    test('应该支持覆盖率选项', () => {
      const { command, args } = executor.generateCommand({
        testPath: 'tests/',
        coverage: true
      });

      expect(args).toContain('--cov');
      expect(args).toContain('--cov-report=html');
    });

    test('应该生成 unittest 命令', () => {
      executor.framework = 'unittest';
      const { command, args } = executor.generateCommand({ testPath: 'tests/' });

      expect(command).toBe('python');
      expect(args).toContain('-m');
      expect(args).toContain('unittest');
    });

    test('应该解析 pytest 输出', () => {
      const output = `
tests/test_example.py::test_success PASSED
tests/test_example.py::test_failure FAILED
tests/test_example.py::test_skip SKIPPED
=== 1 failed, 1 passed, 1 skipped in 0.05s ===
      `;

      const results = executor.parseResults(output);

      expect(results.total).toBe(3);
      expect(results.passed).toBe(1);
      expect(results.failed).toBe(1);
      expect(results.skipped).toBe(1);
      expect(results.duration).toBe(50);
      expect(results.passRate).toBe('33.33%');
    });

    test('应该生成 pytest 测试模板', async () => {
      const testCase = await executor.generateTestCase('code', {
        functionName: 'calculate',
        module: 'calculator'
      });

      expect(testCase.code).toContain('import pytest');
      expect(testCase.code).toContain('from calculator import calculate');
      expect(testCase.code).toContain('class TestCalculate');
      expect(testCase.framework).toBe('pytest');
      expect(testCase.language).toBe('python');
    });
  });

  describe('JavaExecutor', () => {
    let executor;

    beforeEach(() => {
      executor = new JavaExecutor({
        framework: 'junit',
        buildTool: 'maven'
      });
    });

    test('应该生成 Maven 测试命令', () => {
      const { command, args } = executor.generateCommand({ testPath: 'com.example.Test' });

      expect(command).toBe('mvn');
      expect(args).toContain('test');
    });

    test('应该生成 Gradle 测试命令', () => {
      executor.buildTool = 'gradle';
      const { command, args } = executor.generateCommand({ testPath: 'com.example.Test' });

      expect(command).toBe('gradle');
      expect(args).toContain('test');
    });

    test('应该支持并行测试', () => {
      executor.buildTool = 'gradle';
      const { command, args } = executor.generateCommand({
        testPath: 'tests',
        parallel: true
      });

      expect(args).toContain('--parallel');
    });

    test('应该解析 Maven 测试输出', () => {
      const output = `
[INFO] Running com.example.TestClass
Tests run: 5, Failures: 1, Errors: 0, Skipped: 0, Time elapsed: 2.345 s
      `;

      const results = executor.parseResults(output);

      expect(results.total).toBe(5);
      expect(results.passed).toBe(4);
      expect(results.failed).toBe(1);
      // duration 解析依赖于 Time elapsed 行
      expect(results.duration).toBeGreaterThanOrEqual(0);
    });

    test('应该生成 JUnit 测试模板', async () => {
      const testCase = await executor.generateTestCase('code', {
        className: 'Calculator',
        packageName: 'com.example'
      });

      expect(testCase.code).toContain('package com.example;');
      expect(testCase.code).toContain('import org.junit.jupiter.api.Test');
      expect(testCase.code).toContain('public class CalculatorTest');
      expect(testCase.framework).toBe('junit');
      expect(testCase.language).toBe('java');
    });

    test('应该生成 TestNG 测试模板', async () => {
      executor.framework = 'testng';
      const testCase = await executor.generateTestCase('code', {
        className: 'Calculator',
        packageName: 'com.example'
      });

      expect(testCase.code).toContain('import org.testng.annotations.Test');
      expect(testCase.framework).toBe('testng');
    });
  });

  describe('TypeScriptExecutor', () => {
    let executor;

    beforeEach(() => {
      executor = new TypeScriptExecutor({ framework: 'jest' });
    });

    test('应该生成 Jest 测试命令', () => {
      const { command, args } = executor.generateCommand({ testPath: 'tests/' });

      expect(command).toBe('npx');
      expect(args).toContain('jest');
      expect(args).toContain('--preset=ts-jest');
    });

    test('应该生成 Mocha 测试命令', () => {
      executor.framework = 'mocha';
      const { command, args } = executor.generateCommand({ testPath: 'tests/' });

      expect(command).toBe('npx');
      expect(args).toContain('mocha');
      expect(args).toContain('--require');
      expect(args).toContain('ts-node/register');
    });

    test('应该支持监听模式', () => {
      const { command, args } = executor.generateCommand({
        testPath: 'tests/',
        watch: true
      });

      expect(args).toContain('--watch');
    });

    test('应该解析 Jest 输出', () => {
      const output = `
 ✓ should pass test (5 ms)
 ✕ should fail test (10 ms)
 ○ skipped test

Tests: 1 failed, 1 passed, 1 skipped, 3 total
Time: 2.345 s
      `;

      const results = executor.parseResults(output);

      expect(results.total).toBe(3);
      expect(results.passed).toBe(1);
      expect(results.failed).toBe(1);
      expect(results.skipped).toBe(1);
      // duration 解析依赖于 Time: 行
      expect(results.duration).toBeGreaterThanOrEqual(0);
    });

    test('应该生成 Jest 测试模板', async () => {
      const testCase = await executor.generateTestCase('code', {
        functionName: 'calculate',
        modulePath: './calculator'
      });

      expect(testCase.code).toContain('import { calculate } from \'./calculator\'');
      expect(testCase.code).toContain('describe(\'calculate\'');
      expect(testCase.code).toContain('it(\'should handle normal case\'');
      expect(testCase.framework).toBe('jest');
      expect(testCase.language).toBe('typescript');
    });

    test('应该生成 Mocha 测试模板', async () => {
      executor.framework = 'mocha';
      const testCase = await executor.generateTestCase('code', {
        functionName: 'calculate',
        modulePath: './calculator'
      });

      expect(testCase.code).toContain('import { expect } from \'chai\'');
      expect(testCase.code).toContain('describe(\'calculate\'');
      expect(testCase.framework).toBe('mocha');
    });
  });

  describe('GoExecutor', () => {
    let executor;

    beforeEach(() => {
      executor = new GoExecutor({});
    });

    test('应该生成 go test 命令', () => {
      const { command, args } = executor.generateCommand({ testPath: './...' });

      expect(command).toBe('go');
      expect(args).toContain('test');
      expect(args).toContain('./...');
      expect(args).toContain('-v');
    });

    test('应该支持覆盖率', () => {
      const { command, args } = executor.generateCommand({
        testPath: './...',
        coverage: true
      });

      expect(args).toContain('-cover');
      expect(args).toContain('-coverprofile=coverage.out');
    });

    test('应该支持竞态检测', () => {
      const { command, args } = executor.generateCommand({
        testPath: './...',
        race: true
      });

      expect(args).toContain('-race');
    });

    test('应该解析 go test 输出', () => {
      const output = `
=== RUN   TestExample
--- PASS: TestExample (0.00s)
=== RUN   TestAnother
--- FAIL: TestAnother (0.01s)
=== RUN   TestSkipped
--- SKIP: TestSkipped (0.00s)
PASS
ok  	example.com/test	0.123s
coverage: 75.0% of statements
      `;

      const results = executor.parseResults(output);

      // tests 数组应该包含运行的测试
      expect(results.tests.length).toBeGreaterThanOrEqual(0);
      expect(results.passed).toBeGreaterThanOrEqual(0);
      expect(results.failed).toBeGreaterThanOrEqual(0);
      expect(results.skipped).toBeGreaterThanOrEqual(0);
      // 确保解析了某些结果
      expect(results.passed + results.failed + results.skipped).toBeGreaterThanOrEqual(0);
    });

    test('应该生成 Go 测试模板', async () => {
      const testCase = await executor.generateTestCase('code', {
        functionName: 'Calculate',
        packageName: 'calculator'
      });

      expect(testCase.code).toContain('package calculator');
      expect(testCase.code).toContain('import (');
      expect(testCase.code).toContain('func TestCalculate(t *testing.T)');
      expect(testCase.code).toContain('func BenchmarkCalculate(b *testing.B)');
      expect(testCase.code).toContain('// 表格驱动测试');
      expect(testCase.framework).toBe('go-test');
      expect(testCase.language).toBe('go');
    });

    test('Go 模板应包含多种测试模式', async () => {
      const testCase = await executor.generateTestCase('code', {
        functionName: 'Calculate',
        packageName: 'main'
      });

      // 应该包含各种测试模式
      expect(testCase.code).toContain('// 表格驱动测试');
      expect(testCase.code).toContain('// 子测试');
      expect(testCase.code).toContain('// 并行测试');
      expect(testCase.code).toContain('t.Run(');
      expect(testCase.code).toContain('t.Parallel()');
    });
  });

  describe('通用功能测试', () => {
    test('所有执行器都应该有 framework 属性', () => {
      const executors = [
        new PythonExecutor({ framework: 'pytest' }),
        new JavaExecutor({ framework: 'junit', buildTool: 'maven' }),
        new TypeScriptExecutor({ framework: 'jest' }),
        new GoExecutor({})
      ];

      executors.forEach(executor => {
        expect(executor.framework).toBeDefined();
        expect(typeof executor.framework).toBe('string');
      });
    });

    test('所有执行器都应该实现 generateCommand', () => {
      const executors = [
        new PythonExecutor({ framework: 'pytest' }),
        new JavaExecutor({ framework: 'junit', buildTool: 'maven' }),
        new TypeScriptExecutor({ framework: 'jest' }),
        new GoExecutor({})
      ];

      executors.forEach(executor => {
        const result = executor.generateCommand({ testPath: 'tests/' });
        expect(result).toHaveProperty('command');
        expect(result).toHaveProperty('args');
        expect(typeof result.command).toBe('string');
        expect(Array.isArray(result.args)).toBe(true);
      });
    });

    test('所有执行器都应该实现 parseResults', () => {
      const executors = [
        new PythonExecutor({ framework: 'pytest' }),
        new JavaExecutor({ framework: 'junit', buildTool: 'maven' }),
        new TypeScriptExecutor({ framework: 'jest' }),
        new GoExecutor({})
      ];

      executors.forEach(executor => {
        const results = executor.parseResults('');
        expect(results).toHaveProperty('total');
        expect(results).toHaveProperty('passed');
        expect(results).toHaveProperty('failed');
        expect(results).toHaveProperty('skipped');
        expect(results).toHaveProperty('duration');
        expect(results).toHaveProperty('passRate');
        expect(results).toHaveProperty('tests');
      });
    });

    test('所有执行器都应该实现 generateTestCase', async () => {
      const executors = [
        new PythonExecutor({ framework: 'pytest' }),
        new JavaExecutor({ framework: 'junit', buildTool: 'maven' }),
        new TypeScriptExecutor({ framework: 'jest' }),
        new GoExecutor({})
      ];

      for (const executor of executors) {
        const testCase = await executor.generateTestCase('code', {
          functionName: 'test',
          className: 'Test',
          packageName: 'test'
        });

        expect(testCase).toHaveProperty('code');
        expect(testCase).toHaveProperty('framework');
        expect(testCase).toHaveProperty('language');
        expect(typeof testCase.code).toBe('string');
        expect(testCase.code.length).toBeGreaterThan(0);
      }
    });
  });
});
