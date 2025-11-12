/**
 * Runtime 调度器
 * 负责任务调度和运行时控制
 */

const EventEmitter = require('events');

class RuntimeScheduler extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.queue = [];
    this.running = [];
    this.completed = [];
    this.failed = [];
    this.isRunning = false;
    this.stats = {
      totalTasks: 0,
      successCount: 0,
      failureCount: 0,
      avgDuration: 0,
    };
  }

  /**
   * 启动调度器
   */
  async start() {
    console.log('启动 Runtime 调度器...');
    this.isRunning = true;
    this.emit('started');

    // 启动任务处理循环
    this.processLoop();
  }

  /**
   * 调度任务
   */
  async schedule(task) {
    const taskId = this.generateTaskId();
    const scheduledTask = {
      id: taskId,
      ...task,
      status: 'queued',
      queuedAt: new Date().toISOString(),
      priority: task.priority || 5,
    };

    // 添加到队列
    this.queue.push(scheduledTask);

    // 按优先级排序
    this.queue.sort((a, b) => b.priority - a.priority);

    this.stats.totalTasks++;
    this.emit('task-queued', scheduledTask);

    console.log(`任务已加入队列: ${taskId} (优先级: ${scheduledTask.priority})`);

    return taskId;
  }

  /**
   * 处理循环
   */
  async processLoop() {
    while (this.isRunning) {
      await this.processNextTask();
      await this.delay(100); // 短暂延迟
    }
  }

  /**
   * 处理下一个任务
   */
  async processNextTask() {
    // 检查是否达到并发限制
    const maxConcurrent = this.config?.execution?.maxConcurrent || 5;
    if (this.running.length >= maxConcurrent) {
      return;
    }

    // 从队列中取出任务
    const task = this.queue.shift();
    if (!task) {
      return;
    }

    // 执行任务
    await this.executeTask(task);
  }

  /**
   * 执行任务
   */
  async executeTask(task) {
    task.status = 'running';
    task.startedAt = new Date().toISOString();
    this.running.push(task);

    this.emit('task-start', task);

    try {
      const startTime = Date.now();

      // 执行代理任务
      const result = await task.agent.execute(task.task, task.data);

      const duration = Date.now() - startTime;

      task.status = 'completed';
      task.completedAt = new Date().toISOString();
      task.duration = duration;
      task.result = result;

      // 从运行中移除
      this.running = this.running.filter((t) => t.id !== task.id);

      // 添加到完成列表
      this.completed.push(task);

      this.stats.successCount++;
      this.updateAvgDuration(duration);

      this.emit('task-complete', task);

      return result;
    } catch (error) {
      const duration = Date.now() - Date.parse(task.startedAt);

      task.status = 'failed';
      task.completedAt = new Date().toISOString();
      task.duration = duration;
      task.error = error.message;

      // 从运行中移除
      this.running = this.running.filter((t) => t.id !== task.id);

      // 检查是否需要重试
      if (this.shouldRetry(task)) {
        await this.retryTask(task);
      } else {
        // 添加到失败列表
        this.failed.push(task);
        this.stats.failureCount++;
      }

      this.emit('task-failed', task);

      throw error;
    }
  }

  /**
   * 是否应该重试
   */
  shouldRetry(task) {
    const maxAttempts = this.config?.execution?.retryAttempts || 3;
    return (task.attempts || 0) < maxAttempts;
  }

  /**
   * 重试任务
   */
  async retryTask(task) {
    task.attempts = (task.attempts || 0) + 1;
    task.status = 'retrying';

    console.log(`重试任务 ${task.id} (第 ${task.attempts} 次)`);

    // 等待一段时间后重新加入队列
    const delay = this.config?.execution?.retryDelay || 5000;
    await this.delay(delay * task.attempts);

    this.queue.unshift(task);
    this.emit('task-retry', task);
  }

  /**
   * 获取任务状态
   */
  getTaskStatus(taskId) {
    // 在所有队列中查找任务
    const allTasks = [...this.queue, ...this.running, ...this.completed, ...this.failed];
    return allTasks.find((t) => t.id === taskId);
  }

  /**
   * 获取队列状态
   */
  getQueueStatus() {
    return {
      queued: this.queue.length,
      running: this.running.length,
      completed: this.completed.length,
      failed: this.failed.length,
    };
  }

  /**
   * 获取统计信息
   */
  getStats() {
    return {
      ...this.stats,
      successRate:
        this.stats.totalTasks > 0
          ? ((this.stats.successCount / this.stats.totalTasks) * 100).toFixed(2) + '%'
          : '0%',
    };
  }

  /**
   * 更新平均执行时间
   */
  updateAvgDuration(duration) {
    const totalDuration = this.stats.avgDuration * (this.stats.successCount - 1);
    this.stats.avgDuration = (totalDuration + duration) / this.stats.successCount;
  }

  /**
   * 停止调度器
   */
  async stop() {
    console.log('停止 Runtime 调度器...');
    this.isRunning = false;

    // 等待所有运行中的任务完成
    while (this.running.length > 0) {
      await this.delay(100);
    }

    this.emit('stopped');
  }

  /**
   * 清空队列
   */
  clearQueue() {
    this.queue = [];
    this.completed = [];
    this.failed = [];
  }

  /**
   * 生成任务 ID
   */
  generateTaskId() {
    return `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * 延迟函数
   */
  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = RuntimeScheduler;
