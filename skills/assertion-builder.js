/**
 * 断言构建器 Skill
 */

class AssertionBuilder {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description;
    this.capabilities = config.capabilities;
  }

  async execute(options) {
    const { value, expectedType, operation } = options;

    const assertions = this.buildAssertions(value, expectedType, operation);

    return {
      success: true,
      assertions,
    };
  }

  buildAssertions(value, expectedType, operation) {
    const assertions = [];

    // 基本类型断言
    assertions.push(`expect(result).toBeDefined();`);

    if (expectedType) {
      assertions.push(`expect(typeof result).toBe('${expectedType}');`);
    }

    // 根据操作类型添加特定断言
    switch (operation) {
      case 'create':
        assertions.push(`expect(result.id).toBeDefined();`);
        assertions.push(`expect(result.createdAt).toBeDefined();`);
        break;
      case 'update':
        assertions.push(`expect(result.updatedAt).toBeDefined();`);
        break;
      case 'delete':
        assertions.push(`expect(result.success).toBe(true);`);
        break;
      case 'list':
        assertions.push(`expect(Array.isArray(result)).toBe(true);`);
        break;
    }

    return assertions;
  }

  suggestAssertions(testCase) {
    // 基于测试用例智能建议断言
    const suggestions = [];

    if (testCase.expectedOutput) {
      suggestions.push({
        type: 'equality',
        code: `expect(result).toEqual(${JSON.stringify(testCase.expectedOutput)});`,
      });
    }

    if (testCase.shouldThrow) {
      suggestions.push({
        type: 'error',
        code: `expect(() => testFunction()).toThrow();`,
      });
    }

    return suggestions;
  }
}

module.exports = AssertionBuilder;
