/**
 * 配置验证器测试
 */

const ConfigValidator = require('../src/utils/config-validator');

describe('ConfigValidator', () => {
  describe('validatePlatformConfig', () => {
    test('应该通过有效的配置', () => {
      const validConfig = {
        platform: { name: 'test' },
        paths: {
          testCases: 'data/test-cases',
          testResults: 'data/test-results',
          reports: 'data/reports',
          memory: 'data/memory',
          logs: 'logs',
        },
        execution: {
          maxConcurrent: 5,
          timeout: 300000,
          retryAttempts: 3,
        },
        reporting: {
          formats: ['html', 'json'],
        },
      };

      expect(() => ConfigValidator.validatePlatformConfig(validConfig)).not.toThrow();
    });

    test('应该拒绝缺少 platform 的配置', () => {
      const invalidConfig = {
        paths: {},
        execution: {},
        reporting: {},
      };

      expect(() => ConfigValidator.validatePlatformConfig(invalidConfig)).toThrow('缺少 platform 配置');
    });

    test('应该拒绝无效的 maxConcurrent 值', () => {
      const invalidConfig = {
        platform: {},
        paths: {
          testCases: 'data/test-cases',
          testResults: 'data/test-results',
          reports: 'data/reports',
          memory: 'data/memory',
          logs: 'logs',
        },
        execution: {
          maxConcurrent: 0,
          timeout: 300000,
          retryAttempts: 3,
        },
        reporting: { formats: ['html'] },
      };

      expect(() => ConfigValidator.validatePlatformConfig(invalidConfig)).toThrow('maxConcurrent');
    });

    test('应该拒绝无效的报告格式', () => {
      const invalidConfig = {
        platform: {},
        paths: {
          testCases: 'data/test-cases',
          testResults: 'data/test-results',
          reports: 'data/reports',
          memory: 'data/memory',
          logs: 'logs',
        },
        execution: {
          maxConcurrent: 5,
          timeout: 300000,
          retryAttempts: 3,
        },
        reporting: {
          formats: ['invalid-format'],
        },
      };

      expect(() => ConfigValidator.validatePlatformConfig(invalidConfig)).toThrow('无效的报告格式');
    });
  });

  describe('validateEnvironment', () => {
    test('应该验证 Node.js 版本', () => {
      expect(() => ConfigValidator.validateEnvironment()).not.toThrow();
    });
  });
});
