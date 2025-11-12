/**
 * AI 测试平台核心类
 */

const fs = require('fs').promises;
const path = require('path');
const EventEmitter = require('events');

class AITestPlatform extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.components = {
      mcp: null,
      skills: null,
      subagents: null,
      memory: null,
      workspace: null,
      runtime: null,
      ui: null,
      executor: null,
    };
    this.status = 'initialized';
  }

  /**
   * 初始化平台
   */
  async initialize() {
    try {
      this.emit('status', '正在初始化 AI 测试平台...');

      // 加载各个组件
      await this.loadComponents();

      // 初始化 MCP 服务器
      await this.initializeMCP();

      // 初始化技能系统
      await this.initializeSkills();

      // 初始化 Subagents
      await this.initializeSubagents();

      // 初始化内存系统
      await this.initializeMemory();

      // 初始化工作空间上下文
      await this.initializeWorkspace();

      // 初始化运行时
      await this.initializeRuntime();

      // 初始化执行器管理器
      await this.initializeExecutor();

      this.status = 'ready';
      this.emit('status', '平台初始化完成');
      return true;
    } catch (error) {
      this.status = 'error';
      this.emit('error', `初始化失败: ${error.message}`);
      throw error;
    }
  }

  /**
   * 加载组件
   */
  async loadComponents() {
    const MCPManager = require('./mcp/manager');
    const SkillRegistry = require('./skills/registry');
    const SubagentManager = require('./subagents/manager');
    const MemoryStore = require('./memory/store');
    const WorkspaceContext = require('./workspace/context');
    const RuntimeScheduler = require('./runtime/scheduler');
    const ExecutorManager = require('./language/executor-manager');

    this.components.mcp = new MCPManager(this.config);
    this.components.skills = new SkillRegistry(this.config);
    this.components.subagents = new SubagentManager(this.config);
    this.components.memory = new MemoryStore(this.config);
    this.components.workspace = new WorkspaceContext(this.config);
    this.components.runtime = new RuntimeScheduler(this.config);
    this.components.executor = new ExecutorManager(this.config);
  }

  /**
   * 初始化 MCP
   */
  async initializeMCP() {
    this.emit('status', '初始化 MCP 服务器...');
    await this.components.mcp.initialize();
  }

  /**
   * 初始化技能系统
   */
  async initializeSkills() {
    this.emit('status', '加载测试技能...');
    await this.components.skills.loadAll();
  }

  /**
   * 初始化 Subagents
   */
  async initializeSubagents() {
    this.emit('status', '初始化 Subagents...');
    await this.components.subagents.initialize();
  }

  /**
   * 初始化内存系统
   */
  async initializeMemory() {
    this.emit('status', '初始化内存系统...');
    await this.components.memory.initialize();
  }

  /**
   * 初始化工作空间
   */
  async initializeWorkspace() {
    this.emit('status', '加载工作空间上下文...');
    await this.components.workspace.load();
  }

  /**
   * 初始化运行时
   */
  async initializeRuntime() {
    this.emit('status', '启动运行时调度器...');
    await this.components.runtime.start();
  }

  /**
   * 初始化执行器管理器
   */
  async initializeExecutor() {
    this.emit('status', '初始化语言执行器...');
    try {
      const detection = await this.components.executor.initialize();
      this.emit('status', `检测到项目语言: ${detection.primary}`);
    } catch (error) {
      console.warn('执行器初始化警告:', error.message);
      // 不中断初始化流程，使用默认执行器
    }
  }

  /**
   * 生成测试用例
   */
  async generateTestCases(options) {
    const skill = this.components.skills.get('test-case-generator');
    return await skill.execute(options);
  }

  /**
   * 执行测试
   */
  async executeTests(testCases) {
    const agent = this.components.subagents.get('test-executor');
    // 直接调用 agent 执行，不通过 scheduler
    return await agent.execute('execute', testCases);
  }

  /**
   * 生成报告
   */
  async generateReport(results) {
    const agent = this.components.subagents.get('report-generator');
    return await agent.generate(results);
  }

  /**
   * 分析结果
   */
  async analyzeResults(results) {
    const agent = this.components.subagents.get('result-analyzer');
    return await agent.analyze(results);
  }

  /**
   * 获取平台状态
   */
  getStatus() {
    return {
      status: this.status,
      components: Object.keys(this.components).reduce((acc, key) => {
        acc[key] = this.components[key] ? 'loaded' : 'not-loaded';
        return acc;
      }, {}),
    };
  }

  /**
   * 关闭平台
   */
  async shutdown() {
    this.emit('status', '正在关闭平台...');
    await this.components.runtime?.stop();
    await this.components.mcp?.shutdown();
    this.status = 'stopped';
    this.emit('status', '平台已关闭');
  }
}

module.exports = AITestPlatform;
