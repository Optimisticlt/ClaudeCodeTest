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
    this.app.use('/demo', express.static(path.join(__dirname, '..', 'demo')));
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

    // ==================== Web 测试 API ====================

    // 解析项目
    this.app.post('/api/analyze', async (req, res) => {
      try {
        const { input } = req.body;
        const WebProjectAnalyzer = require('../src/core/analyzer/web-project-analyzer');
        const analyzer = new WebProjectAnalyzer();
        const result = await analyzer.analyze(input);
        res.json(result);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // 生成测试用例
    this.app.post('/api/generate-tests', async (req, res) => {
      try {
        const { projectData } = req.body;
        const WebTestCaseGenerator = require('../skills/web-test-case-generator');
        const generator = new WebTestCaseGenerator();

        const allTestCases = [];

        // 为每个页面生成测试用例
        for (const page of projectData.pages) {
          const testCases = await generator.generate(page);
          allTestCases.push(...testCases);
        }

        res.json({ testCases: allTestCases, total: allTestCases.length });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    // SSE 端点 - 实时测试进度
    this.app.get('/api/test-progress/:sessionId', (req, res) => {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const sessionId = req.params.sessionId;

      // 保存响应对象以便后续发送进度
      if (!this.progressClients) {
        this.progressClients = new Map();
      }
      this.progressClients.set(sessionId, res);

      // 发送初始连接成功消息
      res.write(`data: ${JSON.stringify({ type: 'connected', sessionId })}\n\n`);

      // 客户端断开连接时清理
      req.on('close', () => {
        this.progressClients.delete(sessionId);
      });
    });

    // 运行测试
    this.app.post('/api/run-tests', async (req, res) => {
      try {
        const { testCases } = req.body;
        const BrowserTestExecutor = require('../src/core/subagents/agents/browser-test-executor');
        const ReportGenerator = require('../src/core/subagents/agents/report-generator');

        console.log(`\n📊 收到测试请求，共 ${testCases.length} 个测试用例`);

        // 生成会话 ID
        const sessionId = Date.now().toString();

        // 立即返回会话 ID
        res.json({ sessionId, status: 'started', total: testCases.length });

        // 异步执行测试
        (async () => {
          try {
            const executor = new BrowserTestExecutor({
              headless: false,      // 显示浏览器窗口
              slowMo: 500,          // 每个操作延迟 500ms，方便观察
              // channel: 'chrome', // 使用 Playwright 的 Chromium（更稳定）
            });

            // 执行测试并发送进度
            const result = await executor.executeTestCases(testCases, {
              onProgress: (progress) => {
                // 通过 SSE 发送进度更新
                if (this.progressClients && this.progressClients.has(sessionId)) {
                  const client = this.progressClients.get(sessionId);
                  client.write(`data: ${JSON.stringify({ type: 'progress', ...progress })}\n\n`);
                }
              }
            });

            // 生成测试报告
            console.log(`\n📄 生成测试报告...`);
            const reportGenerator = new ReportGenerator();
            const reportData = await reportGenerator.generate(result);
            const reports = reportData.reports;

            console.log(`✅ 报告已生成:`);
            if (reports.html) console.log(`   - HTML: ${reports.html}`);
            if (reports.json) console.log(`   - JSON: ${reports.json}`);
            if (reports.markdown) console.log(`   - Markdown: ${reports.markdown}`);

            // 发送完成消息
            if (this.progressClients && this.progressClients.has(sessionId)) {
              const client = this.progressClients.get(sessionId);
              client.write(`data: ${JSON.stringify({
                type: 'completed',
                result: {
                  ...result,
                  reports: {
                    html: reports.html ? `/reports/${path.basename(reports.html)}` : null,
                    json: reports.json ? `/reports/${path.basename(reports.json)}` : null,
                    markdown: reports.markdown ? `/reports/${path.basename(reports.markdown)}` : null,
                  }
                }
              })}\n\n`);

              // 关闭连接
              setTimeout(() => {
                client.end();
                this.progressClients.delete(sessionId);
              }, 1000);
            }
          } catch (error) {
            console.error('❌ 测试执行失败:', error);

            // 发送错误消息
            if (this.progressClients && this.progressClients.has(sessionId)) {
              const client = this.progressClients.get(sessionId);
              client.write(`data: ${JSON.stringify({ type: 'error', error: error.message })}\n\n`);
              client.end();
              this.progressClients.delete(sessionId);
            }
          }
        })();

      } catch (error) {
        console.error('❌ 测试启动失败:', error);
        res.status(500).json({ error: error.message });
      }
    });

    // ==================== 测试用例管理 API ====================

    // 获取测试用例管理器实例
    const getTestCaseManager = () => {
      if (!this.testCaseManager) {
        const TestCaseManager = require('../src/core/test-case-manager');
        this.testCaseManager = new TestCaseManager();
        // 尝试加载已保存的自定义测试用例
        this.testCaseManager.loadCustomCases().catch(() => {
          console.log('⚠️ 未找到已保存的测试用例');
        });
      }
      return this.testCaseManager;
    };

    // 保存自动生成的测试用例
    this.app.post('/api/test-cases/auto-generated', async (req, res) => {
      try {
        const { testCases } = req.body;
        const manager = getTestCaseManager();

        // 添加自动生成的测试用例
        manager.addAutoGeneratedCases(testCases);

        // 合并测试用例
        const mergedTestCases = manager.mergeTestCases();

        res.json({
          success: true,
          autoCount: testCases.length,
          customCount: manager.getCustomTestCases().length,
          mergedTestCases,
          total: mergedTestCases.length,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 获取所有测试用例（合并后的）
    this.app.get('/api/test-cases', async (req, res) => {
      try {
        const manager = getTestCaseManager();
        const testCases = manager.getMergedTestCases();
        const statistics = manager.getStatistics();

        res.json({
          success: true,
          testCases,
          statistics,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 创建自定义测试用例
    this.app.post('/api/test-cases', async (req, res) => {
      try {
        const manager = getTestCaseManager();
        const testCase = await manager.addCustomTestCase(req.body);

        res.json({
          success: true,
          testCase,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 更新自定义测试用例
    this.app.put('/api/test-cases/:id', async (req, res) => {
      try {
        const manager = getTestCaseManager();
        const testCase = await manager.updateCustomTestCase(req.params.id, req.body);

        res.json({
          success: true,
          testCase,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 删除自定义测试用例
    this.app.delete('/api/test-cases/:id', async (req, res) => {
      try {
        const manager = getTestCaseManager();
        const deleted = await manager.deleteCustomTestCase(req.params.id);

        res.json({
          success: true,
          deleted,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 获取所有模板
    this.app.get('/api/templates', (req, res) => {
      try {
        const TestCaseTemplates = require('../src/core/test-case-templates');
        const templates = TestCaseTemplates.getAllTemplates();

        res.json({
          success: true,
          templates,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 从模板实例化测试用例
    this.app.post('/api/templates/instantiate', async (req, res) => {
      try {
        const { templateId, variables } = req.body;
        const TestCaseTemplates = require('../src/core/test-case-templates');

        const template = TestCaseTemplates.getTemplateById(templateId);
        if (!template) {
          return res.status(404).json({ success: false, error: '模板不存在' });
        }

        const testCase = TestCaseTemplates.instantiateTemplate(template, variables);

        const manager = getTestCaseManager();
        const savedTestCase = await manager.addCustomTestCase(testCase);

        res.json({
          success: true,
          testCase: savedTestCase,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 导出测试用例
    this.app.get('/api/test-cases/export', async (req, res) => {
      try {
        const manager = getTestCaseManager();
        const testCases = manager.getMergedTestCases();

        const exportData = {
          version: '1.0.0',
          exportedAt: new Date().toISOString(),
          totalCount: testCases.length,
          testCases,
        };

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="test-cases-${Date.now()}.json"`);
        res.json(exportData);
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 导入测试用例
    this.app.post('/api/test-cases/import', async (req, res) => {
      try {
        const multer = require('multer');
        const upload = multer({ storage: multer.memoryStorage() });

        // 使用multer中间件处理文件上传
        upload.single('file')(req, res, async (err) => {
          if (err) {
            return res.status(500).json({ success: false, error: err.message });
          }

          if (!req.file) {
            return res.status(400).json({ success: false, error: '未上传文件' });
          }

          try {
            const fileContent = req.file.buffer.toString('utf-8');
            const importData = JSON.parse(fileContent);

            if (!importData.testCases || !Array.isArray(importData.testCases)) {
              return res.status(400).json({ success: false, error: '文件格式不正确' });
            }

            const manager = getTestCaseManager();
            let importedCount = 0;

            for (const testCase of importData.testCases) {
              if (manager.validateTestCase(testCase)) {
                testCase.source = testCase.source || 'imported';
                testCase.importedAt = new Date().toISOString();
                await manager.addCustomTestCase(testCase);
                importedCount++;
              }
            }

            res.json({
              success: true,
              count: importedCount,
            });
          } catch (error) {
            res.status(500).json({ success: false, error: error.message });
          }
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    // 获取测试用例统计
    this.app.get('/api/test-cases/stats', (req, res) => {
      try {
        const manager = getTestCaseManager();
        const statistics = manager.getStatistics();

        res.json({
          success: true,
          statistics,
        });
      } catch (error) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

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
