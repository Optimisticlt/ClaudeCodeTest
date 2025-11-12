/**
 * 测试用例生成器 Skill
 * 分析代码并自动生成测试用例
 */

class TestCaseGenerator {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description;
    this.capabilities = config.capabilities;
    this.config = config.config;
  }

  /**
   * 执行技能
   */
  async execute(options) {
    const { sourceCode, type = 'unit', targetFunction } = options;

    console.log(`生成 ${type} 测试用例...`);

    // 分析源代码
    const analysis = await this.analyzeCode(sourceCode);

    // 生成测试用例
    const testCases = await this.generateTests(analysis, type, targetFunction);

    return {
      success: true,
      analysis,
      testCases,
      metadata: {
        generatedAt: new Date().toISOString(),
        type,
        count: testCases.length,
      },
    };
  }

  /**
   * 分析代码
   */
  async analyzeCode(sourceCode) {
    // 简化的代码分析（实际应用中会使用 AST 解析）
    const functions = this.extractFunctions(sourceCode);
    const dependencies = this.extractDependencies(sourceCode);

    return {
      functions,
      dependencies,
      complexity: this.calculateComplexity(functions),
    };
  }

  /**
   * 提取函数
   */
  extractFunctions(sourceCode) {
    const functionRegex = /function\s+(\w+)\s*\(([^)]*)\)/g;
    const functions = [];
    let match;

    while ((match = functionRegex.exec(sourceCode)) !== null) {
      functions.push({
        name: match[1],
        params: match[2].split(',').map((p) => p.trim()).filter(Boolean),
      });
    }

    return functions;
  }

  /**
   * 提取依赖
   */
  extractDependencies(sourceCode) {
    const requireRegex = /require\(['"]([^'"]+)['"]\)/g;
    const dependencies = [];
    let match;

    while ((match = requireRegex.exec(sourceCode)) !== null) {
      dependencies.push(match[1]);
    }

    return dependencies;
  }

  /**
   * 计算复杂度
   */
  calculateComplexity(functions) {
    // 简化的复杂度计算
    return {
      functionCount: functions.length,
      averageParams: functions.reduce((sum, f) => sum + f.params.length, 0) / functions.length || 0,
    };
  }

  /**
   * 生成测试用例
   */
  async generateTests(analysis, type, targetFunction) {
    const testCases = [];

    for (const func of analysis.functions) {
      if (targetFunction && func.name !== targetFunction) {
        continue;
      }

      // 为每个函数生成测试用例
      const cases = this.generateTestsForFunction(func, type);
      testCases.push(...cases);
    }

    return testCases;
  }

  /**
   * 为单个函数生成测试
   */
  generateTestsForFunction(func, type) {
    const testCases = [];

    // 正常情况测试
    testCases.push({
      name: `${func.name} - 正常输入`,
      type: 'normal',
      function: func.name,
      code: this.generateTestCode(func, 'normal'),
      description: `测试 ${func.name} 函数的正常输入情况`,
    });

    // 边界情况测试
    if (this.config.includeEdgeCases) {
      testCases.push({
        name: `${func.name} - 边界值`,
        type: 'edge',
        function: func.name,
        code: this.generateTestCode(func, 'edge'),
        description: `测试 ${func.name} 函数的边界值情况`,
      });

      // 异常情况测试
      testCases.push({
        name: `${func.name} - 异常输入`,
        type: 'error',
        function: func.name,
        code: this.generateTestCode(func, 'error'),
        description: `测试 ${func.name} 函数的异常输入情况`,
      });
    }

    return testCases;
  }

  /**
   * 生成测试代码
   */
  generateTestCode(func, testType) {
    const funcName = func.name;
    const params = func.params;

    let testCode = `describe('${funcName}', () => {\n`;
    testCode += `  test('应该正确处理${this.getTestTypeDesc(testType)}', () => {\n`;

    // 生成测试参数
    const testParams = this.generateTestParams(params, testType);
    testCode += `    const result = ${funcName}(${testParams.join(', ')});\n`;

    // 生成断言
    testCode += `    expect(result).toBeDefined();\n`;

    if (testType === 'error') {
      testCode += `    // 预期会抛出错误或返回错误状态\n`;
    }

    testCode += `  });\n`;
    testCode += `});\n`;

    return testCode;
  }

  /**
   * 生成测试参数
   */
  generateTestParams(params, testType) {
    return params.map((param) => {
      switch (testType) {
        case 'normal':
          return `'normalValue'`;
        case 'edge':
          return `''`; // 空字符串作为边界值
        case 'error':
          return `null`; // null 作为异常值
        default:
          return `'testValue'`;
      }
    });
  }

  /**
   * 获取测试类型描述
   */
  getTestTypeDesc(testType) {
    const types = {
      normal: '正常输入',
      edge: '边界值',
      error: '异常输入',
    };
    return types[testType] || '输入';
  }
}

module.exports = TestCaseGenerator;
