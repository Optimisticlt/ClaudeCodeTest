/**
 * Workspace Context 管理器
 * 管理项目代码上下文
 */

const fs = require('fs').promises;
const path = require('path');

class WorkspaceContext {
  constructor(config) {
    this.config = config;
    this.context = {
      projectInfo: {},
      codeStructure: {},
      dependencies: {},
      testMetadata: {},
    };
    this.contextFile = path.join(
      process.cwd(),
      '.claude',
      'workspace-context.json'
    );
  }

  /**
   * 加载工作空间上下文
   */
  async load() {
    console.log('加载工作空间上下文...');

    try {
      // 尝试加载已存在的上下文
      const content = await fs.readFile(this.contextFile, 'utf-8');
      this.context = JSON.parse(content);
      console.log('已加载现有工作空间上下文');
    } catch (error) {
      // 如果不存在，创建新的上下文
      console.log('未找到现有上下文，创建新上下文');
      await this.initialize();
    }

    return this.context;
  }

  /**
   * 初始化上下文
   */
  async initialize() {
    // 分析项目结构
    this.context.projectInfo = await this.analyzeProject();

    // 分析代码结构
    this.context.codeStructure = await this.analyzeCodeStructure();

    // 分析依赖
    this.context.dependencies = await this.analyzeDependencies();

    // 保存上下文
    await this.save();
  }

  /**
   * 分析项目
   */
  async analyzeProject() {
    try {
      const packageJsonPath = path.join(process.cwd(), 'package.json');
      const packageJson = JSON.parse(
        await fs.readFile(packageJsonPath, 'utf-8')
      );

      return {
        name: packageJson.name,
        version: packageJson.version,
        description: packageJson.description,
        scripts: Object.keys(packageJson.scripts || {}),
      };
    } catch (error) {
      return {
        name: 'unknown',
        version: '0.0.0',
      };
    }
  }

  /**
   * 分析代码结构
   */
  async analyzeCodeStructure() {
    const structure = {
      sourceFiles: [],
      testFiles: [],
      directories: [],
    };

    try {
      // 扫描 src 目录
      const srcPath = path.join(process.cwd(), 'src');
      structure.sourceFiles = await this.scanDirectory(srcPath, '.js');

      // 扫描 tests 目录
      const testsPath = path.join(process.cwd(), 'tests');
      structure.testFiles = await this.scanDirectory(testsPath, '.test.js');

      structure.directories = ['src', 'tests', 'config', 'data'];
    } catch (error) {
      console.log('代码结构分析出错:', error.message);
    }

    return structure;
  }

  /**
   * 扫描目录
   */
  async scanDirectory(dirPath, extension) {
    const files = [];

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        if (entry.isDirectory()) {
          const subFiles = await this.scanDirectory(fullPath, extension);
          files.push(...subFiles);
        } else if (entry.name.endsWith(extension)) {
          files.push(path.relative(process.cwd(), fullPath));
        }
      }
    } catch (error) {
      // 目录不存在或无权限
    }

    return files;
  }

  /**
   * 分析依赖
   */
  async analyzeDependencies() {
    try {
      const packageJsonPath = path.join(process.cwd(), 'package.json');
      const packageJson = JSON.parse(
        await fs.readFile(packageJsonPath, 'utf-8')
      );

      return {
        production: Object.keys(packageJson.dependencies || {}),
        development: Object.keys(packageJson.devDependencies || {}),
      };
    } catch (error) {
      return {
        production: [],
        development: [],
      };
    }
  }

  /**
   * 更新测试元数据
   */
  async updateTestMetadata(metadata) {
    this.context.testMetadata = {
      ...this.context.testMetadata,
      ...metadata,
      lastUpdated: new Date().toISOString(),
    };

    await this.save();
  }

  /**
   * 获取上下文
   */
  getContext() {
    return this.context;
  }

  /**
   * 获取项目信息
   */
  getProjectInfo() {
    return this.context.projectInfo;
  }

  /**
   * 获取代码结构
   */
  getCodeStructure() {
    return this.context.codeStructure;
  }

  /**
   * 保存上下文
   */
  async save() {
    try {
      await fs.mkdir(path.dirname(this.contextFile), { recursive: true });
      await fs.writeFile(
        this.contextFile,
        JSON.stringify(this.context, null, 2)
      );
      console.log('工作空间上下文已保存');
    } catch (error) {
      console.error('保存上下文失败:', error);
    }
  }

  /**
   * 刷新上下文
   */
  async refresh() {
    await this.initialize();
    return this.context;
  }
}

module.exports = WorkspaceContext;
