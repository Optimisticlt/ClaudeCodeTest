/**
 * 配置验证工具
 */

class ConfigValidator {
  /**
   * 验证平台配置
   * @param {Object} config - 配置对象
   * @throws {Error} 配置无效时抛出错误
   */
  static validatePlatformConfig(config) {
    const errors = [];

    // 验证基本结构
    if (!config.platform) {
      errors.push('缺少 platform 配置');
    }

    // 验证 paths
    if (!config.paths) {
      errors.push('缺少 paths 配置');
    } else {
      const requiredPaths = ['testCases', 'testResults', 'reports', 'memory', 'logs'];
      requiredPaths.forEach((path) => {
        if (!config.paths[path]) {
          errors.push(`缺少必要的路径配置: ${path}`);
        }
      });
    }

    // 验证 execution
    if (!config.execution) {
      errors.push('缺少 execution 配置');
    } else {
      if (typeof config.execution.maxConcurrent !== 'number' || config.execution.maxConcurrent < 1) {
        errors.push('maxConcurrent 必须是大于 0 的数字');
      }
      if (typeof config.execution.timeout !== 'number' || config.execution.timeout < 1000) {
        errors.push('timeout 必须是大于等于 1000 的数字');
      }
      if (typeof config.execution.retryAttempts !== 'number' || config.execution.retryAttempts < 0) {
        errors.push('retryAttempts 必须是非负数');
      }
    }

    // 验证 reporting
    if (!config.reporting) {
      errors.push('缺少 reporting 配置');
    } else {
      if (!Array.isArray(config.reporting.formats)) {
        errors.push('reporting.formats 必须是数组');
      } else {
        const validFormats = ['html', 'json', 'markdown'];
        const invalidFormats = config.reporting.formats.filter((f) => !validFormats.includes(f));
        if (invalidFormats.length > 0) {
          errors.push(`无效的报告格式: ${invalidFormats.join(', ')}`);
        }
      }
    }

    if (errors.length > 0) {
      throw new Error(`配置验证失败:\n${errors.map((e) => `- ${e}`).join('\n')}`);
    }

    return true;
  }

  /**
   * 验证 MCP 配置
   * @param {Object} config - MCP 配置
   */
  static validateMCPConfig(config) {
    const errors = [];

    if (!config.mcpServers) {
      errors.push('缺少 mcpServers 配置');
    } else {
      Object.entries(config.mcpServers).forEach(([name, server]) => {
        if (!server.command) {
          errors.push(`MCP 服务器 ${name} 缺少 command 配置`);
        }
        if (!server.capabilities || !Array.isArray(server.capabilities)) {
          errors.push(`MCP 服务器 ${name} 缺少 capabilities 配置`);
        }
      });
    }

    if (errors.length > 0) {
      throw new Error(`MCP 配置验证失败:\n${errors.map((e) => `- ${e}`).join('\n')}`);
    }

    return true;
  }

  /**
   * 验证环境变量
   */
  static validateEnvironment() {
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split('.')[0]);

    if (majorVersion < 14) {
      throw new Error(`Node.js 版本过低: ${nodeVersion}，需要 >= 14.0.0`);
    }

    return true;
  }
}

module.exports = ConfigValidator;
