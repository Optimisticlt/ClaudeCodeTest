/**
 * 报告生成代理
 * 负责生成测试报告
 */

const fs = require('fs').promises;
const path = require('path');

class ReportGenerator {
  constructor(config) {
    this.config = config;
    this.name = '报告生成代理';
    this.status = 'ready';
    this.tasksCompleted = 0;
  }

  /**
   * 生成报告
   */
  async generate(testResults) {
    this.status = 'running';

    try {
      const reports = {
        html: await this.generateHTMLReport(testResults),
        json: await this.generateJSONReport(testResults),
        markdown: await this.generateMarkdownReport(testResults),
      };

      this.tasksCompleted++;
      this.status = 'ready';

      return {
        success: true,
        reports,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.status = 'error';
      throw error;
    }
  }

  /**
   * 生成 HTML 报告
   */
  async generateHTMLReport(results) {
    const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>AI 自动化测试报告</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(-45deg, #667eea, #764ba2, #f093fb, #4facfe);
      background-size: 400% 400%;
      animation: gradient 15s ease infinite;
      padding: 30px;
      min-height: 100vh;
    }

    @keyframes gradient {
      0%, 100% { background-position: 0% 50%; }
      50% { background-position: 100% 50%; }
    }

    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(20px); }
      to { opacity: 1; transform: translateY(0); }
    }

    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: rgba(255, 255, 255, 0.98);
      border-radius: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
      overflow: hidden;
      animation: fadeIn 0.6s ease;
    }

    header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 40px 30px;
      text-align: center;
    }

    h1 {
      font-size: 2.5em;
      margin-bottom: 10px;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.2);
    }

    .subtitle {
      opacity: 0.95;
      font-size: 1.1em;
      font-weight: 300;
    }

    .content {
      padding: 40px;
    }

    .summary {
      background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
      padding: 30px;
      border-radius: 16px;
      margin-bottom: 30px;
      box-shadow: 0 4px 15px rgba(0,0,0,0.08);
      border-top: 4px solid #667eea;
    }

    .summary h2 {
      color: #2d3748;
      margin-bottom: 20px;
      font-size: 1.8em;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
      margin-top: 20px;
    }

    .stat-item {
      text-align: center;
      padding: 15px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.05);
    }

    .stat-label {
      font-size: 0.9em;
      color: #666;
      margin-bottom: 8px;
      font-weight: 600;
      text-transform: uppercase;
    }

    .stat-value {
      font-size: 2.5em;
      font-weight: 700;
    }

    .stat-value.passed {
      background: linear-gradient(135deg, #28a745, #20c997);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .stat-value.failed {
      background: linear-gradient(135deg, #dc3545, #e83e8c);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    .stat-value.total {
      background: linear-gradient(135deg, #667eea, #764ba2);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }

    h2 {
      color: #2d3748;
      margin: 30px 0 20px;
      font-size: 1.8em;
      position: relative;
      padding-bottom: 10px;
    }

    h2::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      width: 60px;
      height: 4px;
      background: linear-gradient(90deg, #667eea, #764ba2);
      border-radius: 2px;
    }

    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 2px 15px rgba(0,0,0,0.08);
    }

    th {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 18px;
      text-align: left;
      font-weight: 600;
      font-size: 1.05em;
    }

    td {
      padding: 16px 18px;
      border-bottom: 1px solid #e9ecef;
      background: white;
    }

    tr:last-child td {
      border-bottom: none;
    }

    tr:hover td {
      background: #f8f9fa;
    }

    .status-badge {
      display: inline-block;
      padding: 6px 16px;
      border-radius: 20px;
      font-weight: 600;
      font-size: 0.9em;
    }

    .status-badge.passed {
      background: linear-gradient(135deg, #28a745, #20c997);
      color: white;
    }

    .status-badge.failed {
      background: linear-gradient(135deg, #dc3545, #e83e8c);
      color: white;
    }

    footer {
      text-align: center;
      padding: 20px;
      color: #666;
      border-top: 1px solid #e9ecef;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>🤖 AI 自动化测试报告</h1>
      <p class="subtitle">Claude Code 驱动的智能测试系统</p>
    </header>

    <div class="content">
      <div class="summary">
        <h2>测试摘要</h2>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-label">总计</div>
            <div class="stat-value total">${results.summary.total}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">通过</div>
            <div class="stat-value passed">${results.summary.passed}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">失败</div>
            <div class="stat-value failed">${results.summary.failed}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">通过率</div>
            <div class="stat-value total">${results.summary.passRate}</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">执行时间</div>
            <div class="stat-value total">${results.summary.duration}ms</div>
          </div>
        </div>
      </div>

      <h2>测试详情</h2>
      <table>
        <thead>
          <tr>
            <th style="width: 40%;">测试名称</th>
            <th style="width: 15%;">状态</th>
            <th style="width: 15%;">耗时</th>
            <th style="width: 30%;">输出</th>
          </tr>
        </thead>
        <tbody>
          ${results.results
            .map(
              (r) => `
            <tr>
              <td><strong>${r.testCase}</strong></td>
              <td><span class="status-badge ${r.status}">${r.status === 'passed' ? '✅ 通过' : '❌ 失败'}</span></td>
              <td>${r.duration}ms</td>
              <td>${r.output || r.error || '-'}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>

      <footer>
        <p>生成时间: ${new Date().toLocaleString('zh-CN')} | 由 AI 测试平台自动生成</p>
      </footer>
    </div>
  </div>
</body>
</html>
    `;

    const reportPath = path.join(
      process.cwd(),
      'data',
      'reports',
      `test-report-${Date.now()}.html`
    );
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, html);

    return { path: reportPath, format: 'html' };
  }

  /**
   * 生成 JSON 报告
   */
  async generateJSONReport(results) {
    const report = {
      summary: results.summary,
      results: results.results,
      metadata: {
        generatedAt: new Date().toISOString(),
        generator: 'AI Test Platform',
        version: '1.0.0',
      },
    };

    const reportPath = path.join(
      process.cwd(),
      'data',
      'reports',
      `test-report-${Date.now()}.json`
    );
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));

    return { path: reportPath, format: 'json' };
  }

  /**
   * 生成 Markdown 报告
   */
  async generateMarkdownReport(results) {
    let markdown = `# AI 自动化测试报告\n\n`;
    markdown += `## 测试摘要\n\n`;
    markdown += `- 总计: ${results.summary.total}\n`;
    markdown += `- 通过: ${results.summary.passed} ✅\n`;
    markdown += `- 失败: ${results.summary.failed} ❌\n`;
    markdown += `- 通过率: ${results.summary.passRate}\n`;
    markdown += `- 执行时间: ${results.summary.duration}ms\n\n`;

    markdown += `## 测试详情\n\n`;
    markdown += `| 测试名称 | 状态 | 耗时 | 输出 |\n`;
    markdown += `|---------|------|------|------|\n`;

    for (const result of results.results) {
      const status = result.status === 'passed' ? '✅ 通过' : '❌ 失败';
      const output = result.output || result.error || '';
      markdown += `| ${result.testCase} | ${status} | ${result.duration}ms | ${output} |\n`;
    }

    markdown += `\n---\n`;
    markdown += `生成时间: ${new Date().toLocaleString('zh-CN')}\n`;

    const reportPath = path.join(
      process.cwd(),
      'data',
      'reports',
      `test-report-${Date.now()}.md`
    );
    await fs.mkdir(path.dirname(reportPath), { recursive: true });
    await fs.writeFile(reportPath, markdown);

    return { path: reportPath, format: 'markdown' };
  }
}

module.exports = ReportGenerator;
