/**
 * Web 测试用例生成器
 * 基于页面分析结果生成全面的黑盒测试用例
 */

class WebTestCaseGenerator {
  constructor() {
    this.testCases = [];
  }

  /**
   * 生成测试用例
   */
  async generate(pageData) {
    console.log(`\n🔨 为页面生成测试用例: ${pageData.title}`);

    this.testCases = [];

    // 为不同类型的元素生成测试用例
    this.generateFormTests(pageData);
    this.generateButtonTests(pageData);
    this.generateLinkTests(pageData);
    this.generateNavigationTests(pageData);
    this.generateResponsiveTests(pageData);
    this.generateAccessibilityTests(pageData);

    console.log(`  ✅ 生成了 ${this.testCases.length} 个测试用例`);

    return this.testCases;
  }

  /**
   * 生成表单测试用例
   */
  generateFormTests(pageData) {
    const { forms } = pageData.elements;

    forms.forEach((form, index) => {
      const formId = form.id || `form-${index}`;

      // 正常提交测试
      this.testCases.push({
        id: `form-${formId}-valid-submit`,
        type: 'form',
        priority: 'high',
        category: 'functional',
        description: `测试表单 ${formId} 的正常提交`,
        steps: [
          { action: 'navigate', url: pageData.url },
          ...this.generateFormFillSteps(form, 'valid'),
          { action: 'click', selector: this.getSubmitSelector(form) },
          { action: 'wait', duration: 2000 },
        ],
        assertions: [
          {
            type: 'url-change',
            description: '提交后 URL 应该改变或显示成功信息',
          },
          { type: 'no-errors', description: '不应该有错误提示' },
        ],
      });

      // 空值提交测试（必填字段验证）
      const requiredFields = form.fields.filter((f) => f.required);
      if (requiredFields.length > 0) {
        this.testCases.push({
          id: `form-${formId}-empty-submit`,
          type: 'form',
          priority: 'high',
          category: 'validation',
          description: `测试表单 ${formId} 的必填字段验证`,
          steps: [
            { action: 'navigate', url: pageData.url },
            { action: 'click', selector: this.getSubmitSelector(form) },
            { action: 'wait', duration: 1000 },
          ],
          assertions: [
            { type: 'validation-errors', description: '应该显示验证错误' },
            { type: 'url-no-change', description: 'URL 不应该改变' },
          ],
        });
      }

      // 无效数据测试
      form.fields.forEach((field, fieldIndex) => {
        if (field.type === 'email') {
          this.testCases.push({
            id: `form-${formId}-invalid-email-${fieldIndex}`,
            type: 'form',
            priority: 'medium',
            category: 'validation',
            description: `测试表单 ${formId} 的邮箱格式验证`,
            steps: [
              { action: 'navigate', url: pageData.url },
              {
                action: 'fill',
                selector: this.getFieldSelector(field),
                value: 'invalid-email',
              },
              { action: 'click', selector: this.getSubmitSelector(form) },
              { action: 'wait', duration: 1000 },
            ],
            assertions: [
              {
                type: 'validation-errors',
                description: '应该显示邮箱格式错误',
              },
            ],
          });
        }

        if (field.type === 'number') {
          this.testCases.push({
            id: `form-${formId}-invalid-number-${fieldIndex}`,
            type: 'form',
            priority: 'medium',
            category: 'validation',
            description: `测试表单 ${formId} 的数字格式验证`,
            steps: [
              { action: 'navigate', url: pageData.url },
              {
                action: 'fill',
                selector: this.getFieldSelector(field),
                value: 'not-a-number',
              },
              { action: 'click', selector: this.getSubmitSelector(form) },
              { action: 'wait', duration: 1000 },
            ],
            assertions: [
              { type: 'validation-errors', description: '应该显示格式错误' },
            ],
          });
        }
      });

      // 边界值测试
      this.generateBoundaryTests(form, formId, pageData.url);
    });
  }

  /**
   * 生成边界值测试
   */
  generateBoundaryTests(form, formId, url) {
    form.fields.forEach((field, fieldIndex) => {
      if (field.type === 'text' || field.type === 'textarea') {
        // 超长文本测试
        this.testCases.push({
          id: `form-${formId}-field-${fieldIndex}-max-length`,
          type: 'form',
          priority: 'medium',
          category: 'boundary',
          description: `测试字段 ${field.name || field.id} 的最大长度限制`,
          steps: [
            { action: 'navigate', url },
            {
              action: 'fill',
              selector: this.getFieldSelector(field),
              value: 'A'.repeat(10000),
            },
            { action: 'click', selector: this.getSubmitSelector(form) },
            { action: 'wait', duration: 1000 },
          ],
          assertions: [
            { type: 'no-crash', description: '应用不应该崩溃' },
          ],
        });
      }

      if (field.type === 'number') {
        // 极大值测试
        this.testCases.push({
          id: `form-${formId}-field-${fieldIndex}-max-value`,
          type: 'form',
          priority: 'low',
          category: 'boundary',
          description: `测试数字字段 ${field.name || field.id} 的最大值`,
          steps: [
            { action: 'navigate', url },
            {
              action: 'fill',
              selector: this.getFieldSelector(field),
              value: '999999999999',
            },
            { action: 'click', selector: this.getSubmitSelector(form) },
          ],
          assertions: [
            { type: 'no-crash', description: '应用不应该崩溃' },
          ],
        });
      }
    });
  }

  /**
   * 生成按钮测试用例
   */
  generateButtonTests(pageData) {
    const { buttons } = pageData.elements;

    buttons.forEach((button, index) => {
      const buttonId = button.id || `button-${index}`;

      this.testCases.push({
        id: `button-${buttonId}-click`,
        type: 'interaction',
        priority: 'high',
        category: 'functional',
        description: `测试按钮 "${button.text}" 的点击功能`,
        steps: [
          { action: 'navigate', url: pageData.url },
          { action: 'wait', duration: 1000 },
          { action: 'click', selector: this.getButtonSelector(button) },
          { action: 'wait', duration: 2000 },
        ],
        assertions: [
          { type: 'no-errors', description: '点击后不应该有错误' },
          { type: 'response', description: '应该有相应的响应或页面变化' },
        ],
      });

      // 双击测试
      this.testCases.push({
        id: `button-${buttonId}-double-click`,
        type: 'interaction',
        priority: 'medium',
        category: 'edge-case',
        description: `测试按钮 "${button.text}" 的双击行为`,
        steps: [
          { action: 'navigate', url: pageData.url },
          { action: 'wait', duration: 1000 },
          { action: 'dblclick', selector: this.getButtonSelector(button) },
          { action: 'wait', duration: 2000 },
        ],
        assertions: [
          { type: 'no-duplicate', description: '不应该重复提交' },
          { type: 'no-errors', description: '不应该有错误' },
        ],
      });
    });
  }

  /**
   * 生成链接测试用例
   */
  generateLinkTests(pageData) {
    const { links } = pageData.elements;

    // 只测试前 10 个主要链接
    links.slice(0, 10).forEach((link, index) => {
      if (link.href && !link.href.startsWith('#')) {
        this.testCases.push({
          id: `link-${index}-navigation`,
          type: 'navigation',
          priority: 'medium',
          category: 'functional',
          description: `测试链接 "${link.text}" 的导航功能`,
          steps: [
            { action: 'navigate', url: pageData.url },
            { action: 'click', selector: this.getLinkSelector(link, index) },
            { action: 'wait', duration: 2000 },
          ],
          assertions: [
            { type: 'navigation-success', description: '应该成功导航到目标页面' },
            { type: 'no-404', description: '不应该出现 404 错误' },
          ],
        });
      }
    });
  }

  /**
   * 生成导航测试用例
   */
  generateNavigationTests(pageData) {
    if (pageData.metadata.hasNavigation) {
      this.testCases.push({
        id: 'navigation-menu',
        type: 'navigation',
        priority: 'high',
        category: 'functional',
        description: '测试导航菜单的可用性',
        steps: [
          { action: 'navigate', url: pageData.url },
          { action: 'wait', duration: 1000 },
          { action: 'check-element', selector: 'nav' },
        ],
        assertions: [
          { type: 'element-visible', selector: 'nav', description: '导航菜单应该可见' },
          { type: 'has-links', selector: 'nav a', description: '导航菜单应该包含链接' },
        ],
      });
    }

    // 浏览器前进后退测试
    this.testCases.push({
      id: 'browser-navigation',
      type: 'navigation',
      priority: 'medium',
      category: 'functional',
      description: '测试浏览器前进后退功能',
      steps: [
        { action: 'navigate', url: pageData.url },
        { action: 'wait', duration: 1000 },
        { action: 'back' },
        { action: 'wait', duration: 1000 },
        { action: 'forward' },
        { action: 'wait', duration: 1000 },
      ],
      assertions: [
        { type: 'url-match', url: pageData.url, description: '应该返回到当前页面' },
      ],
    });
  }

  /**
   * 生成响应式测试用例
   */
  generateResponsiveTests(pageData) {
    const viewports = [
      { name: 'mobile', width: 375, height: 667 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'desktop', width: 1920, height: 1080 },
    ];

    viewports.forEach((viewport) => {
      this.testCases.push({
        id: `responsive-${viewport.name}`,
        type: 'responsive',
        priority: 'medium',
        category: 'ui',
        description: `测试页面在 ${viewport.name} 设备上的显示`,
        viewport,
        steps: [
          { action: 'set-viewport', ...viewport },
          { action: 'navigate', url: pageData.url },
          { action: 'wait', duration: 2000 },
          { action: 'screenshot', name: `${viewport.name}-view` },
        ],
        assertions: [
          { type: 'layout-ok', description: '页面布局应该正常' },
          { type: 'no-overflow', description: '不应该有水平滚动' },
        ],
      });
    });
  }

  /**
   * 生成可访问性测试用例
   */
  generateAccessibilityTests(pageData) {
    this.testCases.push({
      id: 'accessibility-keyboard',
      type: 'accessibility',
      priority: 'high',
      category: 'a11y',
      description: '测试键盘导航功能',
      steps: [
        { action: 'navigate', url: pageData.url },
        { action: 'wait', duration: 1000 },
        { action: 'keyboard', key: 'Tab' },
        { action: 'keyboard', key: 'Tab' },
        { action: 'keyboard', key: 'Enter' },
      ],
      assertions: [
        { type: 'focus-visible', description: '焦点应该可见' },
        { type: 'keyboard-operable', description: '应该可以用键盘操作' },
      ],
    });

    this.testCases.push({
      id: 'accessibility-alt-text',
      type: 'accessibility',
      priority: 'medium',
      category: 'a11y',
      description: '测试图片 alt 属性',
      steps: [
        { action: 'navigate', url: pageData.url },
        { action: 'check-images-alt' },
      ],
      assertions: [
        { type: 'images-have-alt', description: '所有图片应该有 alt 属性' },
      ],
    });
  }

  /**
   * 生成表单填充步骤
   */
  generateFormFillSteps(form, mode = 'valid') {
    const steps = [];

    form.fields.forEach((field) => {
      const value = this.getTestValue(field, mode);
      if (value !== null) {
        steps.push({
          action: 'fill',
          selector: this.getFieldSelector(field),
          value,
        });
      }
    });

    return steps;
  }

  /**
   * 获取测试值
   */
  getTestValue(field, mode) {
    if (mode === 'valid') {
      switch (field.type) {
        case 'email':
          return 'test@example.com';
        case 'password':
          return 'Test@123456';
        case 'number':
          return '123';
        case 'tel':
          return '13800138000';
        case 'url':
          return 'https://example.com';
        case 'text':
        default:
          return field.placeholder || '测试数据';
      }
    }
    return null;
  }

  /**
   * 获取字段选择器
   */
  getFieldSelector(field) {
    if (field.id) return `#${field.id}`;
    if (field.name) return `[name="${field.name}"]`;
    return `input[type="${field.type}"]`;
  }

  /**
   * 获取提交按钮选择器
   */
  getSubmitSelector(form) {
    if (form.id) return `#${form.id} button[type="submit"], #${form.id} input[type="submit"]`;
    return 'button[type="submit"], input[type="submit"]';
  }

  /**
   * 获取按钮选择器
   */
  getButtonSelector(button) {
    if (button.id) return `#${button.id}`;
    if (button.text) return `button:has-text("${button.text}")`;
    return 'button';
  }

  /**
   * 获取链接选择器
   */
  getLinkSelector(link, index) {
    if (link.id) return `#${link.id}`;
    if (link.text) return `a:has-text("${link.text}")`;
    return `a:nth-of-type(${index + 1})`;
  }
}

module.exports = WebTestCaseGenerator;
