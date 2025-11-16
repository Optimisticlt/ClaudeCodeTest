/**
 * 测试用例模板库
 * 提供常见的测试场景模板
 */

class TestCaseTemplates {
  /**
   * 获取所有模板
   */
  static getAllTemplates() {
    return {
      security: this.getSecurityTemplates(),
      workflow: this.getWorkflowTemplates(),
      performance: this.getPerformanceTemplates(),
      exception: this.getExceptionTemplates(),
      custom: this.getCustomTemplates(),
    };
  }

  /**
   * 安全测试模板
   */
  static getSecurityTemplates() {
    return [
      {
        id: 'template-security-sql-injection',
        name: 'SQL 注入测试',
        type: 'security',
        priority: 'high',
        category: 'security',
        description: '测试 SQL 注入漏洞',
        steps: [
          {
            action: 'navigate',
            url: '{{baseUrl}}/login',
            description: '导航到登录页面',
          },
          {
            action: 'fill',
            selector: '{{usernameSelector}}',
            value: "' OR '1'='1",
            description: '输入 SQL 注入代码',
          },
          {
            action: 'fill',
            selector: '{{passwordSelector}}',
            value: "' OR '1'='1",
            description: '输入 SQL 注入代码',
          },
          {
            action: 'click',
            selector: '{{submitSelector}}',
            description: '提交表单',
          },
          { action: 'wait', duration: 2000 },
        ],
        assertions: [
          {
            type: 'url-no-change',
            description: '应该阻止 SQL 注入，URL 不应改变',
          },
          {
            type: 'validation-errors',
            description: '应该显示验证错误',
          },
        ],
        variables: {
          baseUrl: { type: 'string', description: '网站基础 URL' },
          usernameSelector: { type: 'selector', description: '用户名输入框选择器' },
          passwordSelector: { type: 'selector', description: '密码输入框选择器' },
          submitSelector: { type: 'selector', description: '提交按钮选择器' },
        },
      },

      {
        id: 'template-security-xss',
        name: 'XSS 跨站脚本测试',
        type: 'security',
        priority: 'high',
        category: 'security',
        description: '测试 XSS 漏洞',
        steps: [
          { action: 'navigate', url: '{{baseUrl}}/{{targetPage}}' },
          {
            action: 'fill',
            selector: '{{inputSelector}}',
            value: '<script>alert("XSS")</script>',
          },
          { action: 'click', selector: '{{submitSelector}}' },
          { action: 'wait', duration: 2000 },
        ],
        assertions: [
          {
            type: 'no-xss',
            description: '不应该执行 XSS 脚本',
          },
          {
            type: 'no-alert',
            description: '不应该弹出 alert',
          },
        ],
        variables: {
          baseUrl: { type: 'string', description: '网站基础 URL' },
          targetPage: { type: 'string', description: '目标页面路径' },
          inputSelector: { type: 'selector', description: '输入框选择器' },
          submitSelector: { type: 'selector', description: '提交按钮选择器' },
        },
      },

      {
        id: 'template-security-csrf',
        name: 'CSRF 跨站请求伪造测试',
        type: 'security',
        priority: 'high',
        category: 'security',
        description: '测试 CSRF 防护',
        steps: [
          { action: 'navigate', url: '{{baseUrl}}/{{formPage}}' },
          {
            action: 'execute-script',
            script: `
              // 移除 CSRF token
              document.querySelector('input[name="_csrf"]')?.remove();
            `,
          },
          { action: 'fill', selector: '{{inputSelector}}', value: '{{testValue}}' },
          { action: 'click', selector: '{{submitSelector}}' },
          { action: 'wait', duration: 2000 },
        ],
        assertions: [
          {
            type: 'request-rejected',
            description: '应该拒绝没有 CSRF token 的请求',
          },
        ],
        variables: {
          baseUrl: { type: 'string' },
          formPage: { type: 'string' },
          inputSelector: { type: 'selector' },
          testValue: { type: 'string' },
          submitSelector: { type: 'selector' },
        },
      },
    ];
  }

  /**
   * 业务流程模板
   */
  static getWorkflowTemplates() {
    return [
      {
        id: 'template-workflow-login-logout',
        name: '登录-退出流程',
        type: 'workflow',
        priority: 'high',
        category: 'functional',
        description: '完整的登录退出流程测试',
        steps: [
          { action: 'navigate', url: '{{baseUrl}}/login' },
          { action: 'fill', selector: '{{usernameSelector}}', value: '{{username}}' },
          { action: 'fill', selector: '{{passwordSelector}}', value: '{{password}}' },
          { action: 'click', selector: '{{loginButton}}' },
          { action: 'wait-for-navigation' },
          { action: 'wait', duration: 1000 },
          { action: 'click', selector: '{{logoutButton}}' },
          { action: 'wait-for-navigation' },
        ],
        assertions: [
          { type: 'url-contains', value: '/dashboard', description: '登录后应跳转到仪表板' },
          { type: 'element-visible', selector: '{{logoutButton}}', description: '应显示退出按钮' },
          { type: 'url-contains', value: '/login', description: '退出后应跳转到登录页' },
        ],
        variables: {
          baseUrl: { type: 'string' },
          username: { type: 'string', default: 'test@example.com' },
          password: { type: 'string', default: 'Test@123' },
          usernameSelector: { type: 'selector' },
          passwordSelector: { type: 'selector' },
          loginButton: { type: 'selector' },
          logoutButton: { type: 'selector' },
        },
      },

      {
        id: 'template-workflow-registration',
        name: '用户注册流程',
        type: 'workflow',
        priority: 'high',
        category: 'functional',
        description: '完整的用户注册流程',
        steps: [
          { action: 'navigate', url: '{{baseUrl}}/register' },
          { action: 'fill', selector: '#email', value: 'test{{timestamp}}@example.com' },
          { action: 'fill', selector: '#username', value: 'user{{timestamp}}' },
          { action: 'fill', selector: '#password', value: '{{password}}' },
          { action: 'fill', selector: '#confirm-password', value: '{{password}}' },
          { action: 'click', selector: 'button[type="submit"]' },
          { action: 'wait-for-navigation' },
        ],
        assertions: [
          { type: 'url-change', description: '注册成功后应跳转' },
          { type: 'element-visible', selector: '.success-message', description: '应显示成功消息' },
        ],
        variables: {
          baseUrl: { type: 'string' },
          password: { type: 'string', default: 'Test@123456' },
          timestamp: { type: 'dynamic', value: 'Date.now()' },
        },
      },

      {
        id: 'template-workflow-shopping-cart',
        name: '购物车流程',
        type: 'workflow',
        priority: 'high',
        category: 'functional',
        description: '添加商品到购物车并结算',
        steps: [
          { action: 'navigate', url: '{{baseUrl}}/products' },
          { action: 'click', selector: '.product-item:first-child .add-to-cart' },
          { action: 'wait', duration: 1000 },
          { action: 'navigate', url: '{{baseUrl}}/cart' },
          { action: 'click', selector: '.checkout-button' },
          { action: 'wait-for-navigation' },
        ],
        assertions: [
          { type: 'element-visible', selector: '.cart-count', description: '购物车数量应更新' },
          { type: 'url-contains', value: '/checkout', description: '应跳转到结算页' },
        ],
        variables: {
          baseUrl: { type: 'string' },
        },
      },
    ];
  }

  /**
   * 性能测试模板
   */
  static getPerformanceTemplates() {
    return [
      {
        id: 'template-performance-page-load',
        name: '页面加载性能测试',
        type: 'performance',
        priority: 'medium',
        category: 'performance',
        description: '测试页面加载时间',
        steps: [
          { action: 'measure-start', name: 'page-load' },
          { action: 'navigate', url: '{{targetUrl}}' },
          { action: 'wait-for-load' },
          { action: 'measure-end', name: 'page-load' },
        ],
        assertions: [
          { type: 'load-time-under', value: 3000, description: '页面加载应小于 3 秒' },
        ],
        variables: {
          targetUrl: { type: 'string' },
        },
      },

      {
        id: 'template-performance-api-response',
        name: 'API 响应时间测试',
        type: 'performance',
        priority: 'medium',
        category: 'performance',
        description: '测试 API 响应时间',
        steps: [
          { action: 'intercept-request', pattern: '{{apiPattern}}' },
          { action: 'navigate', url: '{{pageUrl}}' },
          { action: 'wait-for-response', pattern: '{{apiPattern}}' },
        ],
        assertions: [
          { type: 'api-response-under', value: 1000, description: 'API 响应应小于 1 秒' },
        ],
        variables: {
          apiPattern: { type: 'string' },
          pageUrl: { type: 'string' },
        },
      },
    ];
  }

  /**
   * 异常测试模板
   */
  static getExceptionTemplates() {
    return [
      {
        id: 'template-exception-network-offline',
        name: '离线模式测试',
        type: 'exception',
        priority: 'high',
        category: 'exception',
        description: '测试离线状态下的行为',
        steps: [
          { action: 'navigate', url: '{{baseUrl}}' },
          { action: 'set-offline', enabled: true },
          { action: 'click', selector: '{{actionButton}}' },
          { action: 'wait', duration: 2000 },
        ],
        assertions: [
          { type: 'offline-message', description: '应显示离线提示' },
          { type: 'no-crash', description: '应用不应崩溃' },
        ],
        variables: {
          baseUrl: { type: 'string' },
          actionButton: { type: 'selector' },
        },
      },

      {
        id: 'template-exception-slow-network',
        name: '慢速网络测试',
        type: 'exception',
        priority: 'medium',
        category: 'exception',
        description: '测试慢速网络下的行为',
        steps: [
          { action: 'set-network-throttle', profile: '3G' },
          { action: 'navigate', url: '{{targetUrl}}' },
          { action: 'wait', duration: 5000 },
        ],
        assertions: [
          { type: 'loading-indicator', description: '应显示加载指示器' },
          { type: 'no-timeout', description: '不应超时' },
        ],
        variables: {
          targetUrl: { type: 'string' },
        },
      },
    ];
  }

  /**
   * 自定义模板
   */
  static getCustomTemplates() {
    return [
      {
        id: 'template-custom-empty',
        name: '空白模板',
        type: 'custom',
        priority: 'medium',
        category: 'functional',
        description: '空白测试用例模板',
        steps: [
          { action: 'navigate', url: '{{baseUrl}}' },
        ],
        assertions: [],
        variables: {
          baseUrl: { type: 'string', description: '网站基础 URL' },
        },
      },
    ];
  }

  /**
   * 根据 ID 获取模板
   */
  static getTemplateById(id) {
    const allTemplates = this.getAllTemplates();

    for (const category in allTemplates) {
      const template = allTemplates[category].find((t) => t.id === id);
      if (template) {
        return template;
      }
    }

    return null;
  }

  /**
   * 实例化模板（替换变量）
   */
  static instantiateTemplate(template, variables = {}) {
    const instance = JSON.parse(JSON.stringify(template));

    // 替换变量
    const replacements = { ...variables };

    // 处理动态变量
    for (const key in template.variables) {
      const varDef = template.variables[key];
      if (varDef.type === 'dynamic' && !replacements[key]) {
        // 评估动态值（简单实现）
        if (varDef.value === 'Date.now()') {
          replacements[key] = Date.now();
        }
      } else if (!replacements[key] && varDef.default) {
        replacements[key] = varDef.default;
      }
    }

    // 递归替换对象中的所有变量
    const replaceVariables = (obj) => {
      if (typeof obj === 'string') {
        // 替换 {{variable}} 格式的变量
        return obj.replace(/\{\{(\w+)\}\}/g, (match, key) => {
          return replacements[key] !== undefined ? replacements[key] : match;
        });
      } else if (Array.isArray(obj)) {
        return obj.map(replaceVariables);
      } else if (typeof obj === 'object' && obj !== null) {
        const result = {};
        for (const key in obj) {
          result[key] = replaceVariables(obj[key]);
        }
        return result;
      }
      return obj;
    };

    instance.steps = replaceVariables(instance.steps);
    instance.assertions = replaceVariables(instance.assertions);

    // 移除模板标记
    delete instance.variables;

    // 生成新的 ID
    instance.id = `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    instance.source = 'template';
    instance.templateId = template.id;

    return instance;
  }
}

module.exports = TestCaseTemplates;
