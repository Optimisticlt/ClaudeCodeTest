/**
 * 执行器管理器测试
 */

const ExecutorManager = require('../src/core/language/executor-manager');
const fs = require('fs').promises;
const path = require('path');

describe('ExecutorManager', () => {
  let manager;
  let tempDir;

  beforeEach(async () => {
    tempDir = path.join(__dirname, 'temp-executor-test');
    await fs.mkdir(tempDir, { recursive: true });
    manager = new ExecutorManager({ projectPath: tempDir });
  });

  afterEach(async () => {
    try {
      manager.cleanup();
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (error) {
      // 忽略清理错误
    }
  });

  describe('initialize', () => {
    test('应该成功初始化 JavaScript 项目', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ devDependencies: { jest: '^29.0.0' } })
      );
      await fs.writeFile(path.join(tempDir, 'index.js'), 'console.log("test")');

      const detection = await manager.initialize();

      expect(detection.primary).toBe('javascript');
      expect(manager.currentExecutor).toBeDefined();
      expect(manager.currentExecutor).not.toBeNull();
    });

    test('应该成功初始化 Python 项目', async () => {
      await fs.writeFile(
        path.join(tempDir, 'requirements.txt'),
        'pytest==7.0.0'
      );
      await fs.writeFile(path.join(tempDir, 'main.py'), 'print("test")');

      const detection = await manager.initialize();

      expect(detection.primary).toBe('python');
      expect(manager.currentExecutor).toBeDefined();
    });

    test('应该成功初始化 TypeScript 项目', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ devDependencies: { '@types/jest': '^29.0.0' } })
      );
      await fs.writeFile(path.join(tempDir, 'tsconfig.json'), '{}');
      await fs.writeFile(path.join(tempDir, 'index.ts'), 'console.log("test")');

      const detection = await manager.initialize();

      expect(detection.primary).toBe('typescript');
      expect(manager.currentExecutor).toBeDefined();
    });

    test('应该成功初始化 Java 项目', async () => {
      await fs.writeFile(
        path.join(tempDir, 'pom.xml'),
        '<project><dependencies><dependency><artifactId>junit</artifactId></dependency></dependencies></project>'
      );
      await fs.writeFile(path.join(tempDir, 'Main.java'), 'public class Main {}');

      const detection = await manager.initialize();

      expect(detection.primary).toBe('java');
      expect(manager.currentExecutor).toBeDefined();
    });

    test('应该成功初始化 Go 项目', async () => {
      await fs.writeFile(
        path.join(tempDir, 'go.mod'),
        'module example.com/test\n\ngo 1.20'
      );
      await fs.writeFile(path.join(tempDir, 'main.go'), 'package main');

      const detection = await manager.initialize();

      expect(detection.primary).toBe('go');
      expect(manager.currentExecutor).toBeDefined();
    });

    test('应该处理未知项目类型', async () => {
      // 空项目
      await expect(manager.initialize()).rejects.toThrow();
    });
  });

  describe('createExecutor', () => {
    test('应该为 JavaScript 创建正确的执行器', () => {
      const detection = {
        primary: 'javascript',
        testFramework: 'jest',
        buildTool: 'npm'
      };

      const executor = manager.createExecutor(detection);

      expect(executor).toBeDefined();
      expect(executor.framework).toBe('jest');
    });

    test('应该为 Python 创建正确的执行器', () => {
      const detection = {
        primary: 'python',
        testFramework: 'pytest',
        buildTool: 'pip'
      };

      const executor = manager.createExecutor(detection);

      expect(executor).toBeDefined();
      expect(executor.framework).toBe('pytest');
    });

    test('应该为未知语言返回 null', () => {
      const detection = {
        primary: 'unknown',
        testFramework: null,
        buildTool: null
      };

      const executor = manager.createExecutor(detection);

      expect(executor).toBeNull();
    });
  });

  describe('getExecutor', () => {
    test('应该返回当前执行器', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ devDependencies: { jest: '^29.0.0' } })
      );
      await fs.writeFile(path.join(tempDir, 'index.js'), 'test');

      await manager.initialize();

      const executor = manager.getExecutor();
      expect(executor).toBe(manager.currentExecutor);
    });

    test('应该根据语言返回特定执行器', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ devDependencies: { jest: '^29.0.0' } })
      );
      await fs.writeFile(path.join(tempDir, 'index.js'), 'test');

      await manager.initialize();

      const executor = manager.getExecutor('javascript');
      expect(executor).toBeDefined();
    });
  });

  describe('getSupportedLanguages', () => {
    test('应该返回所有支持的语言', () => {
      const languages = manager.getSupportedLanguages();

      expect(languages).toBeInstanceOf(Array);
      expect(languages.length).toBeGreaterThan(0);

      const jsLang = languages.find(l => l.language === 'javascript');
      expect(jsLang).toBeDefined();
      expect(jsLang.frameworks).toContain('jest');
    });

    test('应该包含所有主要语言', () => {
      const languages = manager.getSupportedLanguages();
      const languageNames = languages.map(l => l.language);

      expect(languageNames).toContain('javascript');
      expect(languageNames).toContain('typescript');
      expect(languageNames).toContain('python');
      expect(languageNames).toContain('java');
      expect(languageNames).toContain('go');
    });
  });

  describe('isLanguageSupported', () => {
    test('应该识别支持的语言', () => {
      expect(manager.isLanguageSupported('javascript')).toBe(true);
      expect(manager.isLanguageSupported('python')).toBe(true);
      expect(manager.isLanguageSupported('java')).toBe(true);
      expect(manager.isLanguageSupported('go')).toBe(true);
      expect(manager.isLanguageSupported('typescript')).toBe(true);
    });

    test('应该识别不支持的语言', () => {
      expect(manager.isLanguageSupported('ruby')).toBe(false);
      expect(manager.isLanguageSupported('php')).toBe(false);
      expect(manager.isLanguageSupported('unknown')).toBe(false);
    });

    test('应该不区分大小写', () => {
      expect(manager.isLanguageSupported('JavaScript')).toBe(true);
      expect(manager.isLanguageSupported('PYTHON')).toBe(true);
    });
  });

  describe('getProjectInfo', () => {
    test('应该返回完整的项目信息', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ devDependencies: { jest: '^29.0.0' } })
      );
      await fs.writeFile(path.join(tempDir, 'index.js'), 'test');

      const info = await manager.getProjectInfo();

      expect(info.language).toBe('javascript');
      expect(info.supported).toBe(true);
      expect(info.languages).toBeDefined();
      // testFramework 和 buildTool 可能因检测逻辑而异
      expect(info.testFramework).toBeDefined();
      expect(info.buildTool).toBeDefined();
    });
  });

  describe('addExecutor 和 removeExecutor', () => {
    test('应该能添加自定义执行器', () => {
      const customExecutor = {
        framework: 'custom',
        language: 'custom'
      };

      manager.addExecutor('custom', customExecutor);

      const retrieved = manager.getExecutor('custom');
      expect(retrieved).toBe(customExecutor);
    });

    test('应该能移除执行器', () => {
      const customExecutor = {
        framework: 'custom',
        language: 'custom'
      };

      manager.addExecutor('custom', customExecutor);
      expect(manager.getExecutor('custom')).toBe(customExecutor);

      manager.removeExecutor('custom');
      expect(manager.getExecutor('custom')).toBeUndefined();
    });
  });

  describe('cleanup', () => {
    test('应该清理所有执行器', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ devDependencies: { jest: '^29.0.0' } })
      );
      await fs.writeFile(path.join(tempDir, 'index.js'), 'test');

      await manager.initialize();
      expect(manager.currentExecutor).not.toBeNull();

      manager.cleanup();

      expect(manager.currentExecutor).toBeNull();
      expect(manager.executors.size).toBe(0);
    });
  });

  describe('错误处理', () => {
    test('未初始化时调用 runTests 应该抛出错误', async () => {
      await expect(
        manager.runTests('tests/')
      ).rejects.toThrow('执行器未初始化');
    });

    test('未初始化时调用 generateTestCase 应该抛出错误', async () => {
      await expect(
        manager.generateTestCase('code')
      ).rejects.toThrow('执行器未初始化');
    });
  });
});
