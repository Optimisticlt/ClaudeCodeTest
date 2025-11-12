/**
 * 语言检测器测试
 */

const LanguageDetector = require('../src/core/language/detector');
const fs = require('fs').promises;
const path = require('path');

describe('LanguageDetector', () => {
  let detector;
  let tempDir;

  beforeEach(async () => {
    // 创建临时测试目录
    tempDir = path.join(__dirname, 'temp-test-project');
    await fs.mkdir(tempDir, { recursive: true });
    detector = new LanguageDetector(tempDir);
  });

  afterEach(async () => {
    // 清理临时目录
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch (error) {
      // 忽略清理错误
    }
  });

  describe('detectLanguages', () => {
    test('应该检测到 JavaScript 项目', async () => {
      // 创建 package.json
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({
          name: 'test-project',
          dependencies: { jest: '^29.0.0' }
        })
      );

      // 创建 .js 文件
      await fs.writeFile(path.join(tempDir, 'index.js'), 'console.log("test");');

      const languages = await detector.detectLanguages();
      expect(Array.isArray(languages)).toBe(true);
      const jsLang = languages.find(l => l.language === 'javascript');
      expect(jsLang).toBeDefined();
      expect(jsLang.confidence).toBeGreaterThan(0);
    });

    test('应该检测到 Python 项目', async () => {
      // 创建 requirements.txt
      await fs.writeFile(
        path.join(tempDir, 'requirements.txt'),
        'pytest==7.0.0\nrequests==2.28.0'
      );

      // 创建 .py 文件
      await fs.writeFile(path.join(tempDir, 'main.py'), 'print("test")');

      const languages = await detector.detectLanguages();
      expect(Array.isArray(languages)).toBe(true);
      const pyLang = languages.find(l => l.language === 'python');
      expect(pyLang).toBeDefined();
      expect(pyLang.confidence).toBeGreaterThan(0);
    });

    test('应该检测到 Go 项目', async () => {
      // 创建 go.mod
      await fs.writeFile(
        path.join(tempDir, 'go.mod'),
        'module example.com/test\n\ngo 1.20'
      );

      // 创建 .go 文件
      await fs.writeFile(path.join(tempDir, 'main.go'), 'package main\n\nfunc main() {}');

      const languages = await detector.detectLanguages();
      expect(Array.isArray(languages)).toBe(true);
      const goLang = languages.find(l => l.language === 'go');
      expect(goLang).toBeDefined();
      expect(goLang.confidence).toBeGreaterThan(0);
    });

    test('应该检测多语言项目', async () => {
      // 创建多种语言的文件
      await fs.writeFile(path.join(tempDir, 'index.js'), 'console.log("js");');
      await fs.writeFile(path.join(tempDir, 'main.py'), 'print("python")');
      await fs.writeFile(path.join(tempDir, 'Main.java'), 'public class Main {}');

      const languages = await detector.detectLanguages();
      expect(Array.isArray(languages)).toBe(true);
      expect(languages.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('detectTestFramework', () => {
    test('应该检测到 Jest 框架', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({
          devDependencies: { jest: '^29.0.0' }
        })
      );

      const languages = [{ language: 'javascript', confidence: 10 }];
      const framework = await detector.detectTestFramework(languages);
      expect(framework).toContain('jest');
    });

    test('应该检测到 pytest 框架', async () => {
      await fs.writeFile(
        path.join(tempDir, 'requirements.txt'),
        'pytest==7.0.0'
      );
      await fs.writeFile(
        path.join(tempDir, 'pytest.ini'),
        '[pytest]\ntestpaths = tests'
      );

      const languages = [{ language: 'python', confidence: 10 }];
      const framework = await detector.detectTestFramework(languages);
      expect(framework).toContain('pytest');
    });

    test('应该检测到 JUnit 框架', async () => {
      await fs.writeFile(
        path.join(tempDir, 'pom.xml'),
        '<project><dependencies><dependency><groupId>org.junit</groupId><artifactId>junit</artifactId></dependency></dependencies></project>'
      );

      const languages = [{ language: 'java', confidence: 10 }];
      const framework = await detector.detectTestFramework(languages);
      expect(framework).toContain('junit');
    });
  });

  describe('detectBuildTool', () => {
    test('应该检测到 npm', async () => {
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({ name: 'test' })
      );
      await fs.writeFile(
        path.join(tempDir, 'package-lock.json'),
        JSON.stringify({ lockfileVersion: 2 })
      );

      const languages = [{ language: 'javascript', confidence: 10 }];
      const buildTool = await detector.detectBuildTool(languages);
      expect(buildTool).toBe('npm');
    });

    test('应该检测到 Maven', async () => {
      await fs.writeFile(
        path.join(tempDir, 'pom.xml'),
        '<project></project>'
      );

      const languages = [{ language: 'java', confidence: 10 }];
      const buildTool = await detector.detectBuildTool(languages);
      expect(buildTool).toBe('maven');
    });

    test('应该检测到 Go modules', async () => {
      await fs.writeFile(
        path.join(tempDir, 'go.mod'),
        'module test'
      );

      const languages = [{ language: 'go', confidence: 10 }];
      const buildTool = await detector.detectBuildTool(languages);
      expect(buildTool).toBe('go modules');
    });
  });

  describe('determinePrimaryLanguage', () => {
    test('应该选择文件数最多的语言', () => {
      const languages = [
        { language: 'javascript', confidence: 50 },
        { language: 'python', confidence: 10 },
        { language: 'java', confidence: 5 }
      ];

      const primary = detector.determinePrimaryLanguage(languages);
      expect(primary).toBe('javascript');
    });

    test('应该处理单一语言', () => {
      const languages = [{ language: 'python', confidence: 20 }];
      const primary = detector.determinePrimaryLanguage(languages);
      expect(primary).toBe('python');
    });

    test('应该在没有语言时返回 unknown', () => {
      const languages = [];
      const primary = detector.determinePrimaryLanguage(languages);
      expect(primary).toBe('unknown');
    });
  });

  describe('detect - 完整检测', () => {
    test('应该完整检测 JavaScript 项目', async () => {
      // 创建完整的 JavaScript 项目结构
      await fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({
          name: 'test-project',
          scripts: { test: 'jest' },
          devDependencies: { jest: '^29.0.0' }
        })
      );
      await fs.writeFile(
        path.join(tempDir, 'package-lock.json'),
        JSON.stringify({ lockfileVersion: 2 })
      );

      await fs.writeFile(path.join(tempDir, 'index.js'), 'module.exports = {}');
      await fs.mkdir(path.join(tempDir, 'src'), { recursive: true });
      await fs.writeFile(path.join(tempDir, 'src/app.js'), 'console.log("app")');

      const result = await detector.detect();

      expect(result).toMatchObject({
        primary: 'javascript',
        buildTool: 'npm'
      });
      expect(result.testFramework).toContain('jest');
      expect(Array.isArray(result.languages)).toBe(true);
      expect(result.languages.find(l => l.language === 'javascript')).toBeDefined();
    });

    test('应该完整检测 Python 项目', async () => {
      await fs.writeFile(
        path.join(tempDir, 'requirements.txt'),
        'pytest==7.0.0\nflask==2.0.0'
      );
      await fs.writeFile(
        path.join(tempDir, 'pytest.ini'),
        '[pytest]\ntestpaths = tests'
      );

      await fs.writeFile(path.join(tempDir, 'main.py'), 'def main(): pass');
      await fs.mkdir(path.join(tempDir, 'tests'), { recursive: true });
      await fs.writeFile(path.join(tempDir, 'tests/test_main.py'), 'def test_main(): pass');

      const result = await detector.detect();

      expect(result).toMatchObject({
        primary: 'python',
        buildTool: 'pip'
      });
      expect(result.testFramework).toContain('pytest');
      expect(Array.isArray(result.languages)).toBe(true);
    });

    test('应该处理空项目', async () => {
      const result = await detector.detect();

      expect(result).toMatchObject({
        primary: 'unknown',
        buildTool: 'unknown'
      });
      expect(result.testFramework).toContain('generic');
    });
  });

  describe('边界情况', () => {
    test('应该处理不存在的目录', async () => {
      const nonExistentDetector = new LanguageDetector('/nonexistent/path');
      const result = await nonExistentDetector.detect();

      expect(result.primary).toBe('unknown');
    });

    test('应该处理空配置文件', async () => {
      await fs.writeFile(path.join(tempDir, 'package.json'), '{}');

      const languages = await detector.detectLanguages();
      // 应该只基于文件扩展名
      expect(languages).toBeDefined();
    });

    test('应该处理损坏的 JSON 文件', async () => {
      await fs.writeFile(path.join(tempDir, 'package.json'), 'invalid json{');

      const languages = await detector.detectLanguages();
      // 应该继续执行，不抛出错误
      expect(languages).toBeDefined();
    });
  });
});
