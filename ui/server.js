/**
 * UI 服务器
 * 提供 Web 界面访问
 */

const express = require('express');
const path = require('path');

class UIServer {
  constructor(config) {
    this.config = config;
    this.app = express();
    this.port = config?.ui?.port || 3000;
  }

  /**
   * 初始化服务器
   */
  initialize() {
    // 静态文件服务
    this.app.use(express.static(path.join(__dirname)));
    this.app.use(express.json());

    // 健康检查端点
    this.app.get('/health', (req, res) => {
      const healthcheck = {
        uptime: process.uptime(),
        message: 'OK',
        timestamp: Date.now(),
        status: 'healthy',
        checks: {
          memory: this.checkMemory(),
          uptime: this.checkUptime(),
        },
      };

      try {
        res.status(200).json(healthcheck);
      } catch (error) {
        healthcheck.message = error.message;
        healthcheck.status = 'unhealthy';
        res.status(503).json(healthcheck);
      }
    });

    // 详细状态端点
    this.app.get('/api/status', (req, res) => {
      res.json({
        status: 'running',
        version: '1.0.0',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        components: {
          mcp: 'running',
          skills: 'loaded',
          agents: 'ready',
          runtime: 'running',
        },
        timestamp: new Date().toISOString(),
      });
    });

    // 指标端点
    this.app.get('/api/metrics', (req, res) => {
      res.json({
        process: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          cpu: process.cpuUsage(),
          version: process.version,
          platform: process.platform,
        },
        timestamp: Date.now(),
      });
    });

    this.app.get('/api/tests', (req, res) => {
      res.json({
        tests: [
          { id: 1, name: '示例测试', status: 'passed' },
        ],
      });
    });

    // 获取报告列表
    this.app.get('/api/reports', async (req, res) => {
      try {
        const fs = require('fs').promises;
        const reportsDir = path.join(__dirname, '..', 'data', 'reports');

        // 确保目录存在
        try {
          await fs.access(reportsDir);
        } catch {
          return res.json({ reports: [] });
        }

        const files = await fs.readdir(reportsDir);
        const htmlReports = files.filter(f => f.endsWith('.html'));

        const reports = await Promise.all(
          htmlReports.map(async (file) => {
            const filePath = path.join(reportsDir, file);
            const stats = await fs.stat(filePath);
            return {
              id: file,
              name: file,
              date: stats.mtime.toISOString(),
              path: `/reports/${file}`,
            };
          })
        );

        // 按日期倒序排列
        reports.sort((a, b) => new Date(b.date) - new Date(a.date));

        res.json({ reports });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // 提供报告文件访问
    this.app.use('/reports', express.static(path.join(__dirname, '..', 'data', 'reports')));

    // 首页
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'index.html'));
    });
  }

  /**
   * 检查内存使用情况
   */
  checkMemory() {
    const used = process.memoryUsage();
    const limit = 512 * 1024 * 1024; // 512MB
    const heapUsedPercentage = (used.heapUsed / limit) * 100;

    return {
      status: heapUsedPercentage < 90 ? 'healthy' : 'warning',
      heapUsed: Math.round(used.heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(used.heapTotal / 1024 / 1024) + ' MB',
      percentage: heapUsedPercentage.toFixed(2) + '%',
    };
  }

  /**
   * 检查运行时间
   */
  checkUptime() {
    const uptime = process.uptime();
    return {
      status: 'healthy',
      seconds: Math.floor(uptime),
      formatted: this.formatUptime(uptime),
    };
  }

  /**
   * 格式化运行时间
   */
  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    const parts = [];
    if (days > 0) parts.push(`${days}天`);
    if (hours > 0) parts.push(`${hours}小时`);
    if (minutes > 0) parts.push(`${minutes}分钟`);
    parts.push(`${secs}秒`);

    return parts.join(' ');
  }

  /**
   * 启动服务器
   */
  start() {
    return new Promise((resolve) => {
      this.initialize();
      this.server = this.app.listen(this.port, () => {
        console.log(`UI 服务器运行在 http://localhost:${this.port}`);
        resolve();
      });
    });
  }

  /**
   * 停止服务器
   */
  stop() {
    if (this.server) {
      this.server.close();
    }
  }
}

module.exports = UIServer;
