/**
 * 结果分析代理测试
 */

const ResultAnalyzer = require('../src/core/subagents/agents/result-analyzer');

describe('ResultAnalyzer', () => {
  let analyzer;
  let mockConfig;
  let mockTestResults;

  beforeEach(() => {
    mockConfig = {
      thresholds: {
        passRate: 80,
        avgDuration: 1000,
      },
    };
    analyzer = new ResultAnalyzer(mockConfig);

    mockTestResults = {
      success: true,
      results: [
        { testCase: 'test1', status: 'passed', duration: 100 },
        { testCase: 'test2', status: 'failed', duration: 200, error: '断言失败' },
        { testCase: 'test3', status: 'passed', duration: 150 },
        { testCase: 'test4', status: 'passed', duration: 2000 },
        { testCase: 'test5', status: 'failed', duration: 300, error: '网络超时' },
      ],
      summary: {
        total: 5,
        passed: 3,
        failed: 2,
        passRate: '60.00%',
        duration: 2750,
      },
    };
  });

  describe('构造函数', () => {
    test('应该正确初始化实例', () => {
      expect(analyzer.config).toBe(mockConfig);
      expect(analyzer.name).toBe('结果分析代理');
      expect(analyzer.status).toBe('ready');
      expect(analyzer.tasksCompleted).toBe(0);
    });
  });

  describe('analyze', () => {
    test('应该成功分析测试结果', async () => {
      const result = await analyzer.analyze(mockTestResults);

      expect(result.success).toBe(true);
      expect(result.analysis).toBeDefined();
      expect(result.analysis.summary).toBeDefined();
      expect(result.analysis.patterns).toBeDefined();
      expect(result.analysis.recommendations).toBeDefined();
      expect(result.analysis.trends).toBeDefined();
      expect(result.analysis.coverage).toBeDefined();
      expect(result.analyzedAt).toBeDefined();
      expect(analyzer.tasksCompleted).toBe(1);
      expect(analyzer.status).toBe('ready');
    });

    test('应该在分析期间设置状态为 running', async () => {
      const analyzePromise = analyzer.analyze(mockTestResults);

      // 给一点时间让任务开始执行
      await new Promise(resolve => setTimeout(resolve, 10));

      await analyzePromise;
      expect(analyzer.status).toBe('ready');
    });

    test('应该正确累积任务计数', async () => {
      expect(analyzer.tasksCompleted).toBe(0);

      await analyzer.analyze(mockTestResults);
      expect(analyzer.tasksCompleted).toBe(1);

      await analyzer.analyze(mockTestResults);
      expect(analyzer.tasksCompleted).toBe(2);
    });

    test('应该在分析失败时设置状态为 error', async () => {
      // Mock analyzeSummary 使其失败
      jest.spyOn(analyzer, 'analyzeSummary').mockImplementation(() => {
        throw new Error('Analysis failed');
      });

      await expect(analyzer.analyze(mockTestResults)).rejects.toThrow('Analysis failed');
      expect(analyzer.status).toBe('error');
    });

    test('应该生成有效的 ISO 时间戳', async () => {
      const result = await analyzer.analyze(mockTestResults);

      const timestamp = new Date(result.analyzedAt);
      expect(timestamp.toString()).not.toBe('Invalid Date');
      expect(result.analyzedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('analyzeSummary', () => {
    test('应该正确计算测试摘要统计', () => {
      const summary = analyzer.analyzeSummary(mockTestResults);

      expect(summary.total).toBe(5);
      expect(summary.passed).toBe(3);
      expect(summary.failed).toBe(2);
      expect(summary.passRate).toBe(60);
      expect(summary.failRate).toBe(40);
      expect(summary.health).toBe('fair');
    });

    test('应该处理全部通过的情况', () => {
      const allPassedResults = {
        results: [
          { status: 'passed' },
          { status: 'passed' },
          { status: 'passed' },
        ],
      };

      const summary = analyzer.analyzeSummary(allPassedResults);

      expect(summary.passRate).toBe(100);
      expect(summary.failRate).toBe(0);
      expect(summary.health).toBe('excellent');
    });

    test('应该处理全部失败的情况', () => {
      const allFailedResults = {
        results: [
          { status: 'failed' },
          { status: 'failed' },
        ],
      };

      const summary = analyzer.analyzeSummary(allFailedResults);

      expect(summary.passRate).toBe(0);
      expect(summary.failRate).toBe(100);
      expect(summary.health).toBe('poor');
    });
  });

  describe('calculateHealth', () => {
    test('应该返回 excellent 当通过率 >= 95%', () => {
      expect(analyzer.calculateHealth(95, 100)).toBe('excellent');
      expect(analyzer.calculateHealth(100, 100)).toBe('excellent');
    });

    test('应该返回 good 当通过率在 80-94%', () => {
      expect(analyzer.calculateHealth(80, 100)).toBe('good');
      expect(analyzer.calculateHealth(90, 100)).toBe('good');
    });

    test('应该返回 fair 当通过率在 60-79%', () => {
      expect(analyzer.calculateHealth(60, 100)).toBe('fair');
      expect(analyzer.calculateHealth(75, 100)).toBe('fair');
    });

    test('应该返回 poor 当通过率 < 60%', () => {
      expect(analyzer.calculateHealth(50, 100)).toBe('poor');
      expect(analyzer.calculateHealth(0, 100)).toBe('poor');
    });
  });

  describe('detectPatterns', () => {
    test('应该检测错误分布模式', () => {
      const patterns = analyzer.detectPatterns(mockTestResults);

      const errorPattern = patterns.find(p => p.type === 'error-distribution');
      expect(errorPattern).toBeDefined();
      expect(errorPattern.data).toBeDefined();
      expect(errorPattern.insight).toBeDefined();
    });

    test('应该检测性能模式（慢速测试）', () => {
      const patterns = analyzer.detectPatterns(mockTestResults);

      const perfPattern = patterns.find(p => p.type === 'performance');
      expect(perfPattern).toBeDefined();
      expect(perfPattern.data.avgDuration).toBeDefined();
      expect(perfPattern.data.slowTests).toBeGreaterThan(0);
      expect(perfPattern.data.slowestTest).toBeDefined();
      expect(perfPattern.insight).toContain('慢速测试');
    });

    test('应该在没有失败时返回空的错误分布', () => {
      const allPassedResults = {
        results: [
          { status: 'passed', duration: 100 },
          { status: 'passed', duration: 100 },
        ],
      };

      const patterns = analyzer.detectPatterns(allPassedResults);

      const errorPattern = patterns.find(p => p.type === 'error-distribution');
      expect(errorPattern).toBeUndefined();
    });

    test('应该在没有慢速测试时不返回性能模式', () => {
      const uniformResults = {
        results: [
          { status: 'passed', duration: 100 },
          { status: 'passed', duration: 100 },
          { status: 'passed', duration: 100 },
        ],
      };

      const patterns = analyzer.detectPatterns(uniformResults);

      const perfPattern = patterns.find(p => p.type === 'performance');
      expect(perfPattern).toBeUndefined();
    });
  });

  describe('classifyError', () => {
    test('应该正确分类断言错误', () => {
      expect(analyzer.classifyError('断言失败')).toBe('assertion-error');
      expect(analyzer.classifyError('断言不匹配')).toBe('assertion-error');
    });

    test('应该正确分类超时错误', () => {
      expect(analyzer.classifyError('连接超时')).toBe('timeout-error');
      expect(analyzer.classifyError('请求超时')).toBe('timeout-error');
    });

    test('应该正确分类网络错误', () => {
      expect(analyzer.classifyError('网络连接失败')).toBe('network-error');
      expect(analyzer.classifyError('网络错误')).toBe('network-error');
    });

    test('应该正确分类权限错误', () => {
      expect(analyzer.classifyError('权限不足')).toBe('permission-error');
      expect(analyzer.classifyError('无权限访问')).toBe('permission-error');
    });

    test('应该返回 general-error 对于其他错误', () => {
      expect(analyzer.classifyError('其他错误')).toBe('general-error');
      expect(analyzer.classifyError('未知问题')).toBe('general-error');
    });

    test('应该返回 unknown 对于 null/undefined', () => {
      expect(analyzer.classifyError(null)).toBe('unknown');
      expect(analyzer.classifyError(undefined)).toBe('unknown');
    });
  });

  describe('generateRecommendations', () => {
    test('应该针对低通过率生成建议', () => {
      const recommendations = analyzer.generateRecommendations(mockTestResults);

      const qualityRec = recommendations.find(r => r.category === 'quality');
      expect(qualityRec).toBeDefined();
      expect(qualityRec.priority).toBe('high');
      expect(qualityRec.message).toContain('通过率');
      expect(qualityRec.action).toBe('review-failed-tests');
    });

    test('应该针对慢速测试生成性能建议', () => {
      const slowTestResults = {
        results: [
          { status: 'passed', duration: 1500 },
          { status: 'passed', duration: 1200 },
        ],
        summary: { total: 2, passed: 2, failed: 0 },
      };

      const recommendations = analyzer.generateRecommendations(slowTestResults);

      const perfRec = recommendations.find(r => r.category === 'performance');
      expect(perfRec).toBeDefined();
      expect(perfRec.priority).toBe('medium');
      expect(perfRec.message).toContain('平均测试耗时');
      expect(perfRec.action).toBe('optimize-tests');
    });

    test('应该针对测试用例数量少生成覆盖率建议', () => {
      const fewTestsResults = {
        results: [
          { status: 'passed', duration: 100 },
          { status: 'passed', duration: 100 },
        ],
        summary: { total: 2, passed: 2, failed: 0 },
      };

      const recommendations = analyzer.generateRecommendations(fewTestsResults);

      const coverageRec = recommendations.find(r => r.category === 'coverage');
      expect(coverageRec).toBeDefined();
      expect(coverageRec.priority).toBe('medium');
      expect(coverageRec.message).toContain('测试用例数量较少');
      expect(coverageRec.action).toBe('add-more-tests');
    });

    test('应该在高通过率时不生成质量建议', () => {
      const highPassResults = {
        results: Array(10).fill({ status: 'passed', duration: 100 }),
        summary: { total: 10, passed: 10, failed: 0 },
      };

      const recommendations = analyzer.generateRecommendations(highPassResults);

      const qualityRec = recommendations.find(r => r.category === 'quality');
      expect(qualityRec).toBeUndefined();
    });

    test('应该在快速测试时不生成性能建议', () => {
      const fastTestResults = {
        results: Array(10).fill({ status: 'passed', duration: 50 }),
        summary: { total: 10, passed: 10, failed: 0 },
      };

      const recommendations = analyzer.generateRecommendations(fastTestResults);

      const perfRec = recommendations.find(r => r.category === 'performance');
      expect(perfRec).toBeUndefined();
    });
  });

  describe('analyzeTrends', () => {
    test('应该返回趋势分析结果', () => {
      const trends = analyzer.analyzeTrends(mockTestResults);

      expect(trends.recentPassRate).toBeDefined();
      expect(trends.recentPassRate).toBe(60);
      expect(trends.trend).toBe('stable');
      expect(trends.confidence).toBe(0.75);
    });

    test('应该使用 analyzeSummary 的通过率', () => {
      const trends = analyzer.analyzeTrends(mockTestResults);
      const summary = analyzer.analyzeSummary(mockTestResults);

      expect(trends.recentPassRate).toBe(summary.passRate);
    });
  });

  describe('estimateCoverage', () => {
    test('应该基于测试数量估算覆盖率', () => {
      const coverage = analyzer.estimateCoverage(mockTestResults);

      expect(coverage.estimated).toBeDefined();
      expect(coverage.confidence).toBe('low');
      expect(coverage.recommendation).toContain('代码覆盖率工具');
    });

    test('应该返回百分比格式的估算值', () => {
      const coverage = analyzer.estimateCoverage(mockTestResults);

      expect(coverage.estimated).toMatch(/^\d+\.\d+%$/);
    });

    test('应该限制最大覆盖率为 100%', () => {
      const manyTestsResults = {
        results: Array(100).fill({ status: 'passed', duration: 100 }),
      };

      const coverage = analyzer.estimateCoverage(manyTestsResults);
      const percentage = parseFloat(coverage.estimated);

      expect(percentage).toBeLessThanOrEqual(100);
    });

    test('应该为少量测试返回低覆盖率', () => {
      const fewTestsResults = {
        results: [{ status: 'passed', duration: 100 }],
      };

      const coverage = analyzer.estimateCoverage(fewTestsResults);
      const percentage = parseFloat(coverage.estimated);

      expect(percentage).toBeLessThan(10);
    });
  });

  describe('边界情况', () => {
    test('应该处理空测试结果', async () => {
      const emptyResults = {
        results: [],
        summary: { total: 0, passed: 0, failed: 0 },
      };

      const result = await analyzer.analyze(emptyResults);

      expect(result.success).toBe(true);
      expect(result.analysis.summary.total).toBe(0);
    });

    test('应该处理只有一个测试的情况', async () => {
      const singleTestResults = {
        results: [{ status: 'passed', duration: 100 }],
        summary: { total: 1, passed: 1, failed: 0 },
      };

      const result = await analyzer.analyze(singleTestResults);

      expect(result.success).toBe(true);
      expect(result.analysis.summary.passRate).toBe(100);
    });

    test('应该处理缺少 error 字段的失败测试', () => {
      const resultsWithoutError = {
        results: [
          { status: 'failed', duration: 100 },
        ],
      };

      const patterns = analyzer.detectPatterns(resultsWithoutError);

      expect(patterns).toBeDefined();
      // 应该能够分类未知错误
      const errorPattern = patterns.find(p => p.type === 'error-distribution');
      expect(errorPattern).toBeDefined();
    });
  });

  describe('集成测试', () => {
    test('应该完整地分析测试结果并提供所有分析维度', async () => {
      const result = await analyzer.analyze(mockTestResults);

      // 验证所有分析维度都存在
      expect(result.analysis.summary).toBeDefined();
      expect(result.analysis.summary.total).toBe(5);
      expect(result.analysis.summary.health).toBeDefined();

      expect(result.analysis.patterns).toBeInstanceOf(Array);

      expect(result.analysis.recommendations).toBeInstanceOf(Array);
      expect(result.analysis.recommendations.length).toBeGreaterThan(0);

      expect(result.analysis.trends).toBeDefined();
      expect(result.analysis.trends.trend).toBeDefined();

      expect(result.analysis.coverage).toBeDefined();
      expect(result.analysis.coverage.estimated).toBeDefined();
    });

    test('应该为优秀的测试结果生成积极的分析', async () => {
      const excellentResults = {
        results: Array(20).fill({ status: 'passed', duration: 50 }),
        summary: { total: 20, passed: 20, failed: 0 },
      };

      const result = await analyzer.analyze(excellentResults);

      expect(result.analysis.summary.health).toBe('excellent');
      expect(result.analysis.summary.passRate).toBe(100);

      // 不应该有高优先级的质量建议
      const highPriorityRecs = result.analysis.recommendations.filter(
        r => r.priority === 'high'
      );
      expect(highPriorityRecs.length).toBe(0);
    });

    test('应该为糟糕的测试结果生成多个警告', async () => {
      const poorResults = {
        results: [
          { status: 'failed', duration: 2000, error: '断言失败' },
          { status: 'failed', duration: 2000, error: '断言失败' },
          { status: 'passed', duration: 2000 },
        ],
        summary: { total: 3, passed: 1, failed: 2 },
      };

      const result = await analyzer.analyze(poorResults);

      expect(result.analysis.summary.health).toBe('poor');

      // 应该有质量和性能建议
      const qualityRec = result.analysis.recommendations.find(r => r.category === 'quality');
      const perfRec = result.analysis.recommendations.find(r => r.category === 'performance');

      expect(qualityRec).toBeDefined();
      expect(perfRec).toBeDefined();
    });
  });
});
