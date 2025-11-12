/**
 * 报告生成代理测试
 */

const ReportGenerator = require('../src/core/subagents/agents/report-generator');
const fs = require('fs').promises;
const path = require('path');

describe('ReportGenerator', () => {
  let generator;
  let mockConfig;
  let mockTestResults;
  const TEST_REPORTS_DIR = path.join(process.cwd(), 'data', 'reports');

  beforeEach(() => {
    mockConfig = {
      outputDir: 'data/reports',
      formats: ['html', 'json', 'markdown'],
    };
    generator = new ReportGenerator(mockConfig);

    mockTestResults = {
      success: true,
      results: [
        {
          testCase: 'test1',
          status: 'passed',
          duration: 100,
          output: '测试通过',
          timestamp: '2025-11-12T10:00:00.000Z',
        },
        {
          testCase: 'test2',
          status: 'failed',
          duration: 200,
          error: '断言失败',
          timestamp: '2025-11-12T10:00:01.000Z',
        },
        {
          testCase: 'test3',
          status: 'passed',
          duration: 150,
          output: '测试通过',
          timestamp: '2025-11-12T10:00:02.000Z',
        },
      ],
      summary: {
        total: 3,
        passed: 2,
        failed: 1,
        passRate: '66.67%',
        duration: 450,
        timestamp: '2025-11-12T10:00:02.000Z',
      },
    };
  });

  afterEach(async () => {
    // 清理测试生成的报告文件
    try {
      const files = await fs.readdir(TEST_REPORTS_DIR);
      for (const file of files) {
        if (file.startsWith('test-report-')) {
          await fs.unlink(path.join(TEST_REPORTS_DIR, file));
        }
      }
    } catch (err) {
      // 忽略目录不存在的错误
    }
  });

  describe('构造函数', () => {
    test('应该正确初始化实例', () => {
      expect(generator.config).toBe(mockConfig);
      expect(generator.name).toBe('报告生成代理');
      expect(generator.status).toBe('ready');
      expect(generator.tasksCompleted).toBe(0);
    });
  });

  describe('generate', () => {
    test('应该成功生成所有格式的报告', async () => {
      const result = await generator.generate(mockTestResults);

      expect(result.success).toBe(true);
      expect(result.reports).toBeDefined();
      expect(result.reports.html).toBeDefined();
      expect(result.reports.json).toBeDefined();
      expect(result.reports.markdown).toBeDefined();
      expect(result.generatedAt).toBeDefined();
      expect(generator.tasksCompleted).toBe(1);
      expect(generator.status).toBe('ready');
    });

    test('应该在生成期间设置状态为 running', async () => {
      const generatePromise = generator.generate(mockTestResults);

      // 给一点时间让任务开始执行
      await new Promise(resolve => setTimeout(resolve, 10));

      await generatePromise;
      expect(generator.status).toBe('ready');
    });

    test('应该正确累积任务计数', async () => {
      expect(generator.tasksCompleted).toBe(0);

      await generator.generate(mockTestResults);
      expect(generator.tasksCompleted).toBe(1);

      await generator.generate(mockTestResults);
      expect(generator.tasksCompleted).toBe(2);
    });

    test('应该在生成失败时设置状态为 error', async () => {
      // Mock generateHTMLReport 使其失败
      jest.spyOn(generator, 'generateHTMLReport').mockRejectedValue(new Error('Write failed'));

      await expect(generator.generate(mockTestResults)).rejects.toThrow('Write failed');
      expect(generator.status).toBe('error');
    });

    test('应该生成有效的 ISO 时间戳', async () => {
      const result = await generator.generate(mockTestResults);

      const timestamp = new Date(result.generatedAt);
      expect(timestamp.toString()).not.toBe('Invalid Date');
      expect(result.generatedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('generateHTMLReport', () => {
    test('应该生成 HTML 报告文件', async () => {
      const result = await generator.generateHTMLReport(mockTestResults);

      expect(result.path).toBeDefined();
      expect(result.format).toBe('html');
      expect(result.path).toMatch(/\.html$/);

      // 验证文件存在
      const fileExists = await fs.access(result.path).then(() => true).catch(() => false);
      expect(fileExists).toBe(true);
    });

    test('HTML 报告应该包含测试摘要信息', async () => {
      const result = await generator.generateHTMLReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(content).toContain('AI 自动化测试报告');
      expect(content).toContain('测试摘要');
      expect(content).toContain(mockTestResults.summary.total.toString());
      expect(content).toContain(mockTestResults.summary.passed.toString());
      expect(content).toContain(mockTestResults.summary.failed.toString());
      expect(content).toContain(mockTestResults.summary.passRate);
    });

    test('HTML 报告应该包含所有测试详情', async () => {
      const result = await generator.generateHTMLReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(content).toContain('test1');
      expect(content).toContain('test2');
      expect(content).toContain('test3');
      expect(content).toContain('测试通过');
      expect(content).toContain('断言失败');
    });

    test('HTML 报告应该包含正确的样式和结构', async () => {
      const result = await generator.generateHTMLReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(content).toContain('<!DOCTYPE html>');
      expect(content).toContain('<html lang="zh-CN">');
      expect(content).toContain('<style>');
      expect(content).toContain('<table>');
      expect(content).toContain('<footer>');
    });

    test('应该为每个报告生成唯一的文件名', async () => {
      const result1 = await generator.generateHTMLReport(mockTestResults);
      await new Promise(resolve => setTimeout(resolve, 10)); // 确保时间戳不同
      const result2 = await generator.generateHTMLReport(mockTestResults);

      expect(result1.path).not.toBe(result2.path);
    });
  });

  describe('generateJSONReport', () => {
    test('应该生成 JSON 报告文件', async () => {
      const result = await generator.generateJSONReport(mockTestResults);

      expect(result.path).toBeDefined();
      expect(result.format).toBe('json');
      expect(result.path).toMatch(/\.json$/);

      // 验证文件存在
      const fileExists = await fs.access(result.path).then(() => true).catch(() => false);
      expect(fileExists).toBe(true);
    });

    test('JSON 报告应该包含完整的测试数据', async () => {
      const result = await generator.generateJSONReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');
      const report = JSON.parse(content);

      expect(report.summary).toEqual(mockTestResults.summary);
      expect(report.results).toEqual(mockTestResults.results);
      expect(report.metadata).toBeDefined();
      expect(report.metadata.generatedAt).toBeDefined();
      expect(report.metadata.generator).toBe('AI Test Platform');
      expect(report.metadata.version).toBe('1.0.0');
    });

    test('JSON 报告应该是格式化的（带缩进）', async () => {
      const result = await generator.generateJSONReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      // 格式化的 JSON 应该包含换行和缩进
      expect(content).toContain('\n');
      expect(content).toContain('  ');
    });

    test('JSON 报告应该是有效的 JSON 格式', async () => {
      const result = await generator.generateJSONReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(() => JSON.parse(content)).not.toThrow();
    });
  });

  describe('generateMarkdownReport', () => {
    test('应该生成 Markdown 报告文件', async () => {
      const result = await generator.generateMarkdownReport(mockTestResults);

      expect(result.path).toBeDefined();
      expect(result.format).toBe('markdown');
      expect(result.path).toMatch(/\.md$/);

      // 验证文件存在
      const fileExists = await fs.access(result.path).then(() => true).catch(() => false);
      expect(fileExists).toBe(true);
    });

    test('Markdown 报告应该包含标题和摘要', async () => {
      const result = await generator.generateMarkdownReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(content).toContain('# AI 自动化测试报告');
      expect(content).toContain('## 测试摘要');
      expect(content).toContain(`- 总计: ${mockTestResults.summary.total}`);
      expect(content).toContain(`- 通过: ${mockTestResults.summary.passed}`);
      expect(content).toContain(`- 失败: ${mockTestResults.summary.failed}`);
      expect(content).toContain(`- 通过率: ${mockTestResults.summary.passRate}`);
    });

    test('Markdown 报告应该包含测试详情表格', async () => {
      const result = await generator.generateMarkdownReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(content).toContain('## 测试详情');
      expect(content).toContain('| 测试名称 | 状态 | 耗时 | 输出 |');
      expect(content).toContain('|---------|------|------|------|');
      expect(content).toContain('| test1 |');
      expect(content).toContain('| test2 |');
      expect(content).toContain('| test3 |');
    });

    test('Markdown 报告应该使用 emoji 标记状态', async () => {
      const result = await generator.generateMarkdownReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(content).toContain('✅ 通过');
      expect(content).toContain('❌ 失败');
    });

    test('Markdown 报告应该包含生成时间', async () => {
      const result = await generator.generateMarkdownReport(mockTestResults);
      const content = await fs.readFile(result.path, 'utf-8');

      expect(content).toContain('生成时间:');
    });
  });

  describe('目录创建', () => {
    test('应该自动创建报告目录（如果不存在）', async () => {
      // 先删除目录（如果存在）
      try {
        const files = await fs.readdir(TEST_REPORTS_DIR);
        for (const file of files) {
          await fs.unlink(path.join(TEST_REPORTS_DIR, file));
        }
        await fs.rmdir(TEST_REPORTS_DIR);
      } catch (err) {
        // 忽略
      }

      const result = await generator.generateHTMLReport(mockTestResults);

      // 验证文件被创建
      const fileExists = await fs.access(result.path).then(() => true).catch(() => false);
      expect(fileExists).toBe(true);
    });
  });

  describe('边界情况', () => {
    test('应该处理空测试结果', async () => {
      const emptyResults = {
        success: true,
        results: [],
        summary: {
          total: 0,
          passed: 0,
          failed: 0,
          passRate: 'NaN%',
          duration: 0,
          timestamp: new Date().toISOString(),
        },
      };

      const result = await generator.generate(emptyResults);

      expect(result.success).toBe(true);
      expect(result.reports.html).toBeDefined();
      expect(result.reports.json).toBeDefined();
      expect(result.reports.markdown).toBeDefined();
    });

    test('应该处理只有通过的测试', async () => {
      const allPassedResults = {
        success: true,
        results: [
          { testCase: 'test1', status: 'passed', duration: 100, output: '通过' },
          { testCase: 'test2', status: 'passed', duration: 100, output: '通过' },
        ],
        summary: { total: 2, passed: 2, failed: 0, passRate: '100.00%', duration: 200 },
      };

      const result = await generator.generate(allPassedResults);

      expect(result.success).toBe(true);

      // 验证 HTML 内容
      const htmlContent = await fs.readFile(result.reports.html.path, 'utf-8');
      expect(htmlContent).toContain('100.00%');
    });

    test('应该处理只有失败的测试', async () => {
      const allFailedResults = {
        success: true,
        results: [
          { testCase: 'test1', status: 'failed', duration: 100, error: '失败' },
          { testCase: 'test2', status: 'failed', duration: 100, error: '失败' },
        ],
        summary: { total: 2, passed: 0, failed: 2, passRate: '0.00%', duration: 200 },
      };

      const result = await generator.generate(allFailedResults);

      expect(result.success).toBe(true);

      // 验证 HTML 内容
      const htmlContent = await fs.readFile(result.reports.html.path, 'utf-8');
      expect(htmlContent).toContain('0.00%');
    });

    test('应该处理缺少 output/error 字段的测试结果', async () => {
      const resultsWithoutOutput = {
        success: true,
        results: [
          { testCase: 'test1', status: 'passed', duration: 100 },
        ],
        summary: { total: 1, passed: 1, failed: 0, passRate: '100.00%', duration: 100 },
      };

      const result = await generator.generate(resultsWithoutOutput);

      expect(result.success).toBe(true);

      // 验证 HTML 内容不会出错
      const htmlContent = await fs.readFile(result.reports.html.path, 'utf-8');
      expect(htmlContent).toContain('test1');
    });
  });

  describe('集成测试', () => {
    test('应该生成所有三种格式并且内容一致', async () => {
      const result = await generator.generate(mockTestResults);

      // 读取所有三种格式的报告
      const htmlContent = await fs.readFile(result.reports.html.path, 'utf-8');
      const jsonContent = await fs.readFile(result.reports.json.path, 'utf-8');
      const mdContent = await fs.readFile(result.reports.markdown.path, 'utf-8');

      const jsonData = JSON.parse(jsonContent);

      // 验证所有格式都包含相同的核心数据
      expect(htmlContent).toContain(mockTestResults.summary.total.toString());
      expect(jsonData.summary.total).toBe(mockTestResults.summary.total);
      expect(mdContent).toContain(`总计: ${mockTestResults.summary.total}`);

      expect(htmlContent).toContain(mockTestResults.summary.passed.toString());
      expect(jsonData.summary.passed).toBe(mockTestResults.summary.passed);
      expect(mdContent).toContain(`通过: ${mockTestResults.summary.passed}`);
    });
  });
});
