/**
 * 基础测试执行器
 * 所有语言特定执行器的基类
 */

const { spawn } = require('child_process');
const EventEmitter = require('events');

class BaseExecutor extends EventEmitter {
  constructor(config = {}) {
    super();
    this.config = {
      timeout: 300000,
      retries: 0,
      ...config
    };
    this.status = 'idle';
  }

  /**
   * 执行测试命令
   */
  async execute(command, args = [], options = {}) {
    this.status = 'running';
    this.emit('start', { command, args });

    const timeout = options.timeout || this.config.timeout || 300000;
    const retries = options.retries !== undefined ? options.retries : (this.config.retries || 0);

    return new Promise((resolve, reject) => {
      const childProcess = spawn(command, args, {
        cwd: options.cwd || process.cwd(),
        shell: true,
        ...options,
      });

      let stdout = '';
      let stderr = '';
      let timeoutId;

      // 设置超时
      if (timeout > 0) {
        timeoutId = setTimeout(() => {
          childProcess.kill('SIGTERM');
          this.status = 'failed';
          resolve({ success: false, stdout, stderr, exitCode: -1, error: 'Timeout' });
        }, timeout);
      }

      if (childProcess.stdout) {
        childProcess.stdout.on('data', (data) => {
          const output = data.toString();
          stdout += output;
          this.emit('output', output);
        });
      }

      if (childProcess.stderr) {
        childProcess.stderr.on('data', (data) => {
          const output = data.toString();
          stderr += output;
          this.emit('stderr', output);
        });
      }

      childProcess.on('close', (code) => {
        if (timeoutId) clearTimeout(timeoutId);

        if (code === 0) {
          this.status = 'completed';
          this.emit('complete', { stdout, stderr, exitCode: code });
          resolve({ success: true, stdout, stderr, exitCode: code });
        } else {
          this.status = 'failed';
          this.emit('fail', { stdout, stderr, exitCode: code });
          resolve({ success: false, stdout, stderr, exitCode: code });
        }
      });

      childProcess.on('error', (error) => {
        if (timeoutId) clearTimeout(timeoutId);
        this.status = 'failed';
        this.emit('error', error);
        resolve({ success: false, stdout, stderr, exitCode: -1, error: error.message });
      });
    });
  }

  /**
   * 获取当前状态
   */
  getStatus() {
    return this.status;
  }

  /**
   * 运行测试 - 子类需要实现
   */
  async runTests(testPath, options) {
    throw new Error('必须由子类实现 runTests');
  }

  /**
   * 解析测试结果 - 子类需要实现
   */
  parseResults(output) {
    throw new Error('必须由子类实现 parseResults');
  }

  /**
   * 生成测试命令 - 子类需要实现
   */
  generateCommand(options) {
    throw new Error('必须由子类实现 generateCommand');
  }

  /**
   * 生成测试用例 - 子类需要实现
   */
  async generateTestCase(code, options) {
    throw new Error('必须由子类实现 generateTestCase');
  }
}

module.exports = BaseExecutor;
