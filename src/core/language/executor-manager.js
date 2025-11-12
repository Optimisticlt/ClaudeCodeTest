/**
 * 执行器管理器
 * 根据语言类型自动选择合适的测试执行器
 */

const LanguageDetector = require('./detector');
const PythonExecutor = require('./executors/python-executor');
const JavaExecutor = require('./executors/java-executor');
const TypeScriptExecutor = require('./executors/typescript-executor');
const GoExecutor = require('./executors/go-executor');

class ExecutorManager {
  constructor(config = {}) {
    this.config = config;
    this.detector = new LanguageDetector(config.projectPath || process.cwd());
    this.executors = new Map();
    this.currentExecutor = null;
  }

  /**
   * 初始化执行器管理器
   */
  async initialize() {
    console.log('正在检测项目语言和框架...');

    // 检测项目语言
    const detection = await this.detector.detect();

    console.log('检测结果:', JSON.stringify(detection, null, 2));

    // 根据检测结果创建执行器
    this.currentExecutor = this.createExecutor(detection);

    if (!this.currentExecutor) {
      throw new Error(`不支持的项目类型: ${detection.primary}`);
    }

    console.log(`✓ 已选择执行器: ${detection.primary} (${detection.testFramework || 'default'})`);

    return detection;
  }

  /**
   * 创建执行器
   */
  createExecutor(detection) {
    const { primary, testFramework, buildTool } = detection;

    let executor = null;

    switch (primary) {
      case 'javascript':
      case 'typescript':
        executor = new TypeScriptExecutor({
          framework: testFramework || 'jest',
          language: primary,
        });
        break;

      case 'python':
        executor = new PythonExecutor({
          framework: testFramework || 'pytest',
          language: 'python',
        });
        break;

      case 'java':
        executor = new JavaExecutor({
          framework: testFramework || 'junit',
          buildTool: buildTool || 'maven',
          language: 'java',
        });
        break;

      case 'go':
        executor = new GoExecutor({
          framework: 'go-test',
          language: 'go',
        });
        break;

      default:
        console.warn(`未知的语言类型: ${primary}, 尝试使用默认执行器`);
        return null;
    }

    // 注册执行器
    this.executors.set(primary, executor);

    return executor;
  }

  /**
   * 获取当前执行器
   */
  getExecutor(language = null) {
    if (language) {
      return this.executors.get(language);
    }
    return this.currentExecutor;
  }

  /**
   * 运行测试
   */
  async runTests(testPath, options = {}) {
    if (!this.currentExecutor) {
      throw new Error('执行器未初始化，请先调用 initialize()');
    }

    console.log(`运行测试: ${testPath}`);

    try {
      const result = await this.currentExecutor.runTests(testPath, options);
      return result;
    } catch (error) {
      console.error('测试执行失败:', error.message);
      throw error;
    }
  }

  /**
   * 生成测试用例
   */
  async generateTestCase(code, options = {}) {
    if (!this.currentExecutor) {
      throw new Error('执行器未初始化，请先调用 initialize()');
    }

    return await this.currentExecutor.generateTestCase(code, options);
  }

  /**
   * 获取支持的语言列表
   */
  getSupportedLanguages() {
    return [
      {
        language: 'javascript',
        frameworks: ['jest', 'mocha'],
        buildTools: ['npm', 'yarn'],
      },
      {
        language: 'typescript',
        frameworks: ['jest', 'mocha'],
        buildTools: ['npm', 'yarn'],
      },
      {
        language: 'python',
        frameworks: ['pytest', 'unittest'],
        buildTools: ['pip', 'poetry'],
      },
      {
        language: 'java',
        frameworks: ['junit', 'testng'],
        buildTools: ['maven', 'gradle'],
      },
      {
        language: 'go',
        frameworks: ['go-test'],
        buildTools: ['go'],
      },
    ];
  }

  /**
   * 检查是否支持某种语言
   */
  isLanguageSupported(language) {
    const supported = ['javascript', 'typescript', 'python', 'java', 'go'];
    return supported.includes(language.toLowerCase());
  }

  /**
   * 获取项目信息
   */
  async getProjectInfo() {
    const detection = await this.detector.detect();

    return {
      language: detection.primary,
      languages: detection.languages,
      testFramework: detection.testFramework,
      buildTool: detection.buildTool,
      projectType: detection.projectType,
      supported: this.isLanguageSupported(detection.primary),
    };
  }

  /**
   * 添加自定义执行器
   */
  addExecutor(language, executor) {
    this.executors.set(language, executor);
    console.log(`✓ 已注册自定义执行器: ${language}`);
  }

  /**
   * 移除执行器
   */
  removeExecutor(language) {
    this.executors.delete(language);
  }

  /**
   * 清理资源
   */
  cleanup() {
    this.executors.clear();
    this.currentExecutor = null;
  }
}

module.exports = ExecutorManager;
