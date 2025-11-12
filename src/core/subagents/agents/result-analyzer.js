/**
 * 结果分析代理
 * 负责分析测试结果并提供智能建议
 */

class ResultAnalyzer {
  constructor(config) {
    this.config = config;
    this.name = '结果分析代理';
    this.status = 'ready';
    this.tasksCompleted = 0;
  }

  /**
   * 分析测试结果
   */
  async analyze(testResults) {
    this.status = 'running';

    try {
      const analysis = {
        summary: this.analyzeSummary(testResults),
        patterns: this.detectPatterns(testResults),
        recommendations: this.generateRecommendations(testResults),
        trends: this.analyzeTrends(testResults),
        coverage: this.estimateCoverage(testResults),
      };

      this.tasksCompleted++;
      this.status = 'ready';

      return {
        success: true,
        analysis,
        analyzedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.status = 'error';
      throw error;
    }
  }

  /**
   * 分析摘要
   */
  analyzeSummary(results) {
    const total = results.results.length;
    const passed = results.results.filter((r) => r.status === 'passed').length;
    const failed = results.results.filter((r) => r.status === 'failed').length;

    return {
      total,
      passed,
      failed,
      passRate: (passed / total) * 100,
      failRate: (failed / total) * 100,
      health: this.calculateHealth(passed, total),
    };
  }

  /**
   * 计算健康度
   */
  calculateHealth(passed, total) {
    const passRate = (passed / total) * 100;

    if (passRate >= 95) return 'excellent';
    if (passRate >= 80) return 'good';
    if (passRate >= 60) return 'fair';
    return 'poor';
  }

  /**
   * 检测模式
   */
  detectPatterns(results) {
    const patterns = [];

    // 检测高频失败模式
    const failedTests = results.results.filter((r) => r.status === 'failed');
    if (failedTests.length > 0) {
      const errorTypes = {};
      failedTests.forEach((test) => {
        const errorType = this.classifyError(test.error);
        errorTypes[errorType] = (errorTypes[errorType] || 0) + 1;
      });

      patterns.push({
        type: 'error-distribution',
        data: errorTypes,
        insight: `最常见的错误类型: ${Object.keys(errorTypes).sort((a, b) => errorTypes[b] - errorTypes[a])[0]}`,
      });
    }

    // 检测性能模式
    const avgDuration =
      results.results.reduce((sum, r) => sum + r.duration, 0) /
      results.results.length;
    const slowTests = results.results.filter((r) => r.duration > avgDuration * 2);

    if (slowTests.length > 0) {
      patterns.push({
        type: 'performance',
        data: {
          avgDuration,
          slowTests: slowTests.length,
          slowestTest: slowTests.sort((a, b) => b.duration - a.duration)[0],
        },
        insight: `发现 ${slowTests.length} 个慢速测试，平均耗时 ${avgDuration.toFixed(2)}ms`,
      });
    }

    return patterns;
  }

  /**
   * 分类错误
   */
  classifyError(error) {
    if (!error) return 'unknown';

    if (error.includes('断言')) return 'assertion-error';
    if (error.includes('超时')) return 'timeout-error';
    if (error.includes('网络')) return 'network-error';
    if (error.includes('权限')) return 'permission-error';

    return 'general-error';
  }

  /**
   * 生成建议
   */
  generateRecommendations(results) {
    const recommendations = [];

    const summary = this.analyzeSummary(results);

    // 基于通过率的建议
    if (summary.passRate < 80) {
      recommendations.push({
        priority: 'high',
        category: 'quality',
        message: `测试通过率仅为 ${summary.passRate.toFixed(2)}%，建议优先修复失败的测试用例`,
        action: 'review-failed-tests',
      });
    }

    // 基于性能的建议
    const avgDuration =
      results.results.reduce((sum, r) => sum + r.duration, 0) /
      results.results.length;
    if (avgDuration > 1000) {
      recommendations.push({
        priority: 'medium',
        category: 'performance',
        message: `平均测试耗时 ${avgDuration.toFixed(2)}ms，建议优化测试性能`,
        action: 'optimize-tests',
      });
    }

    // 基于覆盖率的建议
    if (results.results.length < 10) {
      recommendations.push({
        priority: 'medium',
        category: 'coverage',
        message: '测试用例数量较少，建议增加更多测试用例以提高覆盖率',
        action: 'add-more-tests',
      });
    }

    return recommendations;
  }

  /**
   * 分析趋势
   */
  analyzeTrends(results) {
    // 简化版趋势分析
    return {
      recentPassRate: this.analyzeSummary(results).passRate,
      trend: 'stable', // 可以是 'improving', 'stable', 'declining'
      confidence: 0.75,
    };
  }

  /**
   * 估算覆盖率
   */
  estimateCoverage(results) {
    // 基于测试用例数量估算覆盖率
    const testCount = results.results.length;

    return {
      estimated: Math.min((testCount / 50) * 100, 100).toFixed(2) + '%',
      confidence: 'low', // 实际应用中需要代码覆盖率工具
      recommendation: '建议使用代码覆盖率工具获取准确数据',
    };
  }
}

module.exports = ResultAnalyzer;
