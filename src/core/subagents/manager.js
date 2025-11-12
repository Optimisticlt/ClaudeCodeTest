/**
 * Subagent 管理器
 * 管理所有独立的智能代理
 */

const EventEmitter = require('events');

class SubagentManager extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.agents = new Map();
  }

  /**
   * 初始化所有 Subagents
   */
  async initialize() {
    console.log('初始化 Subagents...');

    // 加载测试执行代理
    const TestExecutor = require('./agents/test-executor');
    this.agents.set('test-executor', new TestExecutor(this.config));

    // 加载报告生成代理
    const ReportGenerator = require('./agents/report-generator');
    this.agents.set('report-generator', new ReportGenerator(this.config));

    // 加载结果分析代理
    const ResultAnalyzer = require('./agents/result-analyzer');
    this.agents.set('result-analyzer', new ResultAnalyzer(this.config));

    console.log(`已加载 ${this.agents.size} 个 Subagents`);
  }

  /**
   * 获取代理
   */
  get(agentName) {
    const agent = this.agents.get(agentName);
    if (!agent) {
      throw new Error(`Subagent 不存在: ${agentName}`);
    }
    return agent;
  }

  /**
   * 执行代理任务
   */
  async execute(agentName, task, data) {
    const agent = this.get(agentName);
    this.emit('task-start', { agent: agentName, task });

    try {
      const result = await agent.execute(task, data);
      this.emit('task-complete', { agent: agentName, task, result });
      return result;
    } catch (error) {
      this.emit('task-error', { agent: agentName, task, error });
      throw error;
    }
  }

  /**
   * 列出所有代理
   */
  list() {
    return Array.from(this.agents.keys());
  }

  /**
   * 获取代理状态
   */
  getStatus() {
    const status = {};
    for (const [name, agent] of this.agents) {
      status[name] = {
        name: agent.name,
        status: agent.status || 'ready',
        tasksCompleted: agent.tasksCompleted || 0,
      };
    }
    return status;
  }
}

module.exports = SubagentManager;
