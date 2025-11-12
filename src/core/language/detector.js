/**
 * 语言检测器
 * 自动检测项目使用的编程语言和测试框架
 */

const fs = require('fs').promises;
const path = require('path');

class LanguageDetector {
  constructor(projectPath) {
    this.projectPath = projectPath || process.cwd();
  }

  /**
   * 检测项目语言和配置
   */
  async detect() {
    const languages = await this.detectLanguages();
    const testFramework = await this.detectTestFramework(languages);
    const buildTool = await this.detectBuildTool(languages);

    return {
      languages,
      primary: this.determinePrimaryLanguage(languages),
      testFramework,
      buildTool,
      projectType: this.determineProjectType(languages, testFramework),
    };
  }

  /**
   * 检测项目中使用的编程语言
   */
  async detectLanguages() {
    const detectedLanguages = [];

    // 检查配置文件
    const configChecks = [
      { file: 'package.json', language: 'javascript', weight: 10 },
      { file: 'tsconfig.json', language: 'typescript', weight: 10 },
      { file: 'requirements.txt', language: 'python', weight: 8 },
      { file: 'setup.py', language: 'python', weight: 9 },
      { file: 'Pipfile', language: 'python', weight: 8 },
      { file: 'pom.xml', language: 'java', weight: 10 },
      { file: 'build.gradle', language: 'java', weight: 10 },
      { file: 'go.mod', language: 'go', weight: 10 },
      { file: 'Cargo.toml', language: 'rust', weight: 10 },
      { file: 'Gemfile', language: 'ruby', weight: 8 },
      { file: 'composer.json', language: 'php', weight: 8 },
      { file: '.csproj', language: 'csharp', weight: 10 },
    ];

    for (const check of configChecks) {
      if (await this.fileExists(check.file)) {
        detectedLanguages.push({
          language: check.language,
          confidence: check.weight,
          source: 'config',
        });
      }
    }

    // 扫描源代码文件
    const sourcePatterns = await this.scanSourceFiles();
    detectedLanguages.push(...sourcePatterns);

    return this.consolidateLanguages(detectedLanguages);
  }

  /**
   * 扫描源代码文件
   */
  async scanSourceFiles() {
    const extensions = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.go': 'go',
      '.rs': 'rust',
      '.rb': 'ruby',
      '.php': 'php',
      '.cs': 'csharp',
      '.cpp': 'cpp',
      '.c': 'c',
      '.h': 'c',
    };

    const counts = {};

    try {
      const files = await this.getAllFiles(this.projectPath);

      for (const file of files) {
        const ext = path.extname(file);
        if (extensions[ext]) {
          const lang = extensions[ext];
          counts[lang] = (counts[lang] || 0) + 1;
        }
      }

      return Object.entries(counts).map(([language, count]) => ({
        language,
        confidence: Math.min(count / 10, 10),
        source: 'files',
      }));
    } catch (error) {
      console.warn('扫描源文件失败:', error.message);
      return [];
    }
  }

  /**
   * 检测测试框架
   */
  async detectTestFramework(languages) {
    const frameworks = [];
    const primaryLang = this.determinePrimaryLanguage(languages);

    // JavaScript/TypeScript 测试框架
    if (['javascript', 'typescript'].includes(primaryLang)) {
      const jsFrameworks = [
        { name: 'jest', files: ['jest.config.js', 'jest.config.ts'], package: 'jest' },
        { name: 'mocha', files: ['.mocharc.js', 'mocha.opts'], package: 'mocha' },
        { name: 'jasmine', files: ['jasmine.json'], package: 'jasmine' },
        { name: 'vitest', files: ['vitest.config.js'], package: 'vitest' },
        { name: 'cypress', files: ['cypress.json'], package: 'cypress' },
      ];

      for (const fw of jsFrameworks) {
        if (await this.checkFramework(fw.files, fw.package)) {
          frameworks.push(fw.name);
        }
      }
    }

    // Python 测试框架
    if (primaryLang === 'python') {
      const pyFrameworks = [
        { name: 'pytest', files: ['pytest.ini', 'pyproject.toml'], command: 'pytest' },
        { name: 'unittest', files: [], command: 'python -m unittest' },
        { name: 'nose', files: ['.noserc'], command: 'nosetests' },
      ];

      for (const fw of pyFrameworks) {
        if (await this.checkFramework(fw.files) || await this.checkCommand(fw.command)) {
          frameworks.push(fw.name);
        }
      }
    }

    // Java 测试框架
    if (primaryLang === 'java') {
      const javaFrameworks = [
        { name: 'junit', indicator: 'org.junit' },
        { name: 'testng', indicator: 'org.testng' },
      ];

      for (const fw of javaFrameworks) {
        if (await this.checkJavaFramework(fw.indicator)) {
          frameworks.push(fw.name);
        }
      }
    }

    // Go 测试框架
    if (primaryLang === 'go') {
      frameworks.push('go test'); // Go 内置测试
    }

    return frameworks.length > 0 ? frameworks : ['generic'];
  }

  /**
   * 检测构建工具
   */
  async detectBuildTool(languages) {
    const primaryLang = this.determinePrimaryLanguage(languages);

    const buildTools = {
      javascript: [
        { name: 'npm', file: 'package-lock.json' },
        { name: 'yarn', file: 'yarn.lock' },
        { name: 'pnpm', file: 'pnpm-lock.yaml' },
      ],
      python: [
        { name: 'pip', file: 'requirements.txt' },
        { name: 'poetry', file: 'poetry.lock' },
        { name: 'pipenv', file: 'Pipfile.lock' },
      ],
      java: [
        { name: 'maven', file: 'pom.xml' },
        { name: 'gradle', file: 'build.gradle' },
      ],
      go: [
        { name: 'go modules', file: 'go.mod' },
      ],
    };

    const tools = buildTools[primaryLang] || [];

    for (const tool of tools) {
      if (await this.fileExists(tool.file)) {
        return tool.name;
      }
    }

    return 'unknown';
  }

  /**
   * 确定主要编程语言
   */
  determinePrimaryLanguage(languages) {
    if (languages.length === 0) return 'unknown';

    // 按置信度排序
    const sorted = languages.sort((a, b) => b.confidence - a.confidence);
    return sorted[0].language;
  }

  /**
   * 确定项目类型
   */
  determineProjectType(languages, testFrameworks) {
    const primary = this.determinePrimaryLanguage(languages);

    if (testFrameworks.includes('cypress') || testFrameworks.includes('playwright')) {
      return 'e2e';
    }

    if (['javascript', 'typescript'].includes(primary)) {
      if (this.hasReactIndicators()) return 'frontend-react';
      if (this.hasVueIndicators()) return 'frontend-vue';
      if (this.hasExpressIndicators()) return 'backend-api';
      return 'nodejs';
    }

    if (primary === 'python') {
      if (this.hasDjangoIndicators()) return 'backend-django';
      if (this.hasFlaskIndicators()) return 'backend-flask';
      return 'python';
    }

    if (primary === 'java') {
      if (this.hasSpringIndicators()) return 'backend-spring';
      return 'java';
    }

    return primary || 'generic';
  }

  /**
   * 合并语言检测结果
   */
  consolidateLanguages(detections) {
    const languageMap = {};

    for (const detection of detections) {
      const { language, confidence } = detection;

      if (!languageMap[language]) {
        languageMap[language] = {
          language,
          confidence: 0,
        };
      }

      languageMap[language].confidence += confidence;
    }

    return Object.values(languageMap);
  }

  /**
   * 辅助方法
   */
  async fileExists(filename) {
    try {
      await fs.access(path.join(this.projectPath, filename));
      return true;
    } catch {
      return false;
    }
  }

  async getAllFiles(dir, fileList = []) {
    const files = await fs.readdir(dir);

    for (const file of files) {
      const filePath = path.join(dir, file);
      const stat = await fs.stat(filePath);

      if (stat.isDirectory() && !file.startsWith('.') && file !== 'node_modules') {
        await this.getAllFiles(filePath, fileList);
      } else if (stat.isFile()) {
        fileList.push(filePath);
      }
    }

    return fileList;
  }

  async checkFramework(files, packageName = null) {
    // 检查配置文件
    for (const file of files) {
      if (await this.fileExists(file)) {
        return true;
      }
    }

    // 检查 package.json
    if (packageName && await this.fileExists('package.json')) {
      try {
        const pkgContent = await fs.readFile(
          path.join(this.projectPath, 'package.json'),
          'utf-8'
        );
        const pkg = JSON.parse(pkgContent);

        return !!(
          pkg.dependencies?.[packageName] ||
          pkg.devDependencies?.[packageName]
        );
      } catch {
        return false;
      }
    }

    return false;
  }

  async checkCommand(command) {
    // 简化版本：假设命令存在
    return false;
  }

  async checkJavaFramework(indicator) {
    // 检查 pom.xml 或 build.gradle
    try {
      if (await this.fileExists('pom.xml')) {
        const content = await fs.readFile(
          path.join(this.projectPath, 'pom.xml'),
          'utf-8'
        );
        return content.includes(indicator);
      }

      if (await this.fileExists('build.gradle')) {
        const content = await fs.readFile(
          path.join(this.projectPath, 'build.gradle'),
          'utf-8'
        );
        return content.includes(indicator);
      }
    } catch {
      return false;
    }

    return false;
  }

  hasReactIndicators() {
    // 简化版本
    return false;
  }

  hasVueIndicators() {
    return false;
  }

  hasExpressIndicators() {
    return false;
  }

  hasDjangoIndicators() {
    return false;
  }

  hasFlaskIndicators() {
    return false;
  }

  hasSpringIndicators() {
    return false;
  }
}

module.exports = LanguageDetector;
