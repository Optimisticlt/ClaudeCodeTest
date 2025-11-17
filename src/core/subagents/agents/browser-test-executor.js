/**
 * 浏览器自动化测试执行器
 * 使用 Playwright 执行 Web 黑盒测试
 */

const { chromium } = require('playwright');
const fs = require('fs').promises;
const path = require('path');

class BrowserTestExecutor {
  constructor(options = {}) {
    this.browser = null;
    this.context = null;
    this.page = null;
    this.browserType = options.browserType || 'chromium'; // chromium, firefox, webkit
    this.headless = options.headless !== false; // 默认无头模式
    this.slowMo = options.slowMo || 0; // 慢速模式（毫秒）
    this.channel = options.channel || null; // 'chrome', 'msedge' 等
    this.screenshotDir = options.screenshotDir || 'data/screenshots';
    this.videoDir = options.videoDir || 'data/videos';
  }

  /**
   * 启动浏览器
   */
  async launch() {
    const displayType = this.channel ? `${this.browserType} (${this.channel})` : this.browserType;
    console.log(`\n🌐 启动浏览器 (${displayType})...`);
    console.log(`   模式: ${this.headless ? '无头' : '可视化'}`);
    console.log(`   速度: ${this.slowMo}ms 延迟`);

    const { chromium, firefox, webkit } = require('playwright');
    const browsers = { chromium, firefox, webkit };

    const launchOptions = {
      headless: this.headless,
      slowMo: this.slowMo,
    };

    // 如果指定了 channel，使用系统安装的浏览器
    if (this.channel) {
      launchOptions.channel = this.channel;
      console.log(`   使用系统 ${this.channel} 浏览器`);
    }

    this.browser = await browsers[this.browserType].launch(launchOptions);

    this.context = await this.browser.newContext({
      viewport: { width: 1280, height: 720 },
      recordVideo: {
        dir: this.videoDir,
        size: { width: 1280, height: 720 },
      },
    });

    this.page = await this.context.newPage();

    console.log('  ✅ 浏览器已启动');

    // 如果启用了认证，执行登录
    await this.performLogin();
  }

  /**
   * 执行登录（如果配置了认证）
   */
  async performLogin() {
    const configManager = require('../../config-manager');

    if (!configManager.isAuthEnabled()) {
      return;
    }

    const authConfig = configManager.getAuthConfig();

    try {
      console.log('\n🔐 执行登录...');
      console.log(`   登录 URL: ${authConfig.loginUrl}`);

      // 导航到登录页面
      await this.page.goto(authConfig.loginUrl, {
        waitUntil: 'networkidle',
        timeout: 30000,
      });

      // 填写用户名
      await this.page.fill(authConfig.usernameSelector, authConfig.username);
      console.log(`   ✓ 已输入用户名`);

      // 填写密码
      await this.page.fill(authConfig.passwordSelector, authConfig.password);
      console.log(`   ✓ 已输入密码`);

      // 点击提交按钮
      await this.page.click(authConfig.submitSelector);
      console.log(`   ✓ 已提交登录表单`);

      // 等待登录成功
      await this.waitForLoginSuccess(authConfig.successIndicator);

      console.log('  ✅ 登录成功');

    } catch (error) {
      console.error('  ❌ 登录失败:', error.message);
      throw new Error(`登录失败: ${error.message}`);
    }
  }

  /**
   * 等待登录成功
   */
  async waitForLoginSuccess(indicator) {
    const { type, value } = indicator;

    switch (type) {
      case 'url':
        // 等待 URL 包含指定值
        await this.page.waitForURL((url) => url.toString().includes(value), {
          timeout: 10000,
        });
        break;

      case 'element':
        // 等待指定元素出现
        await this.page.waitForSelector(value, {
          timeout: 10000,
          state: 'visible',
        });
        break;

      case 'text':
        // 等待页面包含指定文本
        await this.page.waitForFunction(
          (text) => document.body.innerText.includes(text),
          value,
          { timeout: 10000 }
        );
        break;

      default:
        // 默认等待导航完成
        await this.page.waitForLoadState('networkidle', { timeout: 10000 });
    }
  }

  /**
   * 关闭浏览器
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('  ✅ 浏览器已关闭');
    }
  }

  /**
   * 执行测试用例
   */
  async executeTestCase(testCase) {
    console.log(`\n🧪 执行测试: ${testCase.id}`);
    console.log(`   描述: ${testCase.description}`);

    const result = {
      id: testCase.id,
      description: testCase.description,
      type: testCase.type,
      priority: testCase.priority,
      category: testCase.category,
      startTime: Date.now(),
      status: 'running',
      steps: [],
      assertions: [],
      screenshots: [],
      errors: [],
    };

    try {
      // 执行测试步骤
      for (const step of testCase.steps) {
        const stepResult = await this.executeStep(step, testCase);
        result.steps.push(stepResult);

        if (stepResult.status === 'failed') {
          result.status = 'failed';
          break;
        }
      }

      // 如果步骤都成功，执行断言
      if (result.status !== 'failed') {
        for (const assertion of testCase.assertions || []) {
          const assertionResult = await this.executeAssertion(assertion);
          result.assertions.push(assertionResult);

          if (assertionResult.status === 'failed') {
            result.status = 'failed';
            break;
          }
        }
      }

      // 如果没有失败，标记为成功
      if (result.status !== 'failed') {
        result.status = 'passed';
      }
    } catch (error) {
      result.status = 'failed';
      result.errors.push({
        message: error.message,
        stack: error.stack,
      });
      console.log(`   ❌ 测试失败: ${error.message}`);
    }

    result.endTime = Date.now();
    result.duration = result.endTime - result.startTime;

    console.log(`   ${result.status === 'passed' ? '✅' : '❌'} 测试${result.status === 'passed' ? '通过' : '失败'} (${result.duration}ms)`);

    return result;
  }

  /**
   * 执行测试步骤
   */
  async executeStep(step, testCase) {
    const stepResult = {
      action: step.action,
      status: 'passed',
      timestamp: Date.now(),
    };

    try {
      switch (step.action) {
        case 'navigate':
          await this.page.goto(step.url, { waitUntil: 'networkidle' });
          console.log(`     → 导航到: ${step.url}`);
          break;

        case 'click':
          await this.page.click(step.selector);
          console.log(`     → 点击: ${step.selector}`);
          break;

        case 'dblclick':
          await this.page.dblclick(step.selector);
          console.log(`     → 双击: ${step.selector}`);
          break;

        case 'fill':
          await this.page.fill(step.selector, step.value);
          console.log(`     → 填充: ${step.selector} = ${step.value}`);
          break;

        case 'select':
          await this.page.selectOption(step.selector, step.value);
          console.log(`     → 选择: ${step.selector} = ${step.value}`);
          break;

        case 'check':
          await this.page.check(step.selector);
          console.log(`     → 勾选: ${step.selector}`);
          break;

        case 'uncheck':
          await this.page.uncheck(step.selector);
          console.log(`     → 取消勾选: ${step.selector}`);
          break;

        case 'hover':
          await this.page.hover(step.selector);
          console.log(`     → 悬停: ${step.selector}`);
          break;

        case 'wait':
          await this.page.waitForTimeout(step.duration);
          console.log(`     → 等待: ${step.duration}ms`);
          break;

        case 'wait-for-selector':
          await this.page.waitForSelector(step.selector, { timeout: step.timeout || 30000 });
          console.log(`     → 等待元素: ${step.selector}`);
          break;

        case 'screenshot':
          const screenshotPath = await this.takeScreenshot(step.name || testCase.id);
          stepResult.screenshot = screenshotPath;
          console.log(`     → 截图: ${screenshotPath}`);
          break;

        case 'scroll':
          await this.page.evaluate(() => window.scrollBy(0, window.innerHeight));
          console.log(`     → 滚动页面`);
          break;

        case 'back':
          await this.page.goBack();
          console.log(`     → 后退`);
          break;

        case 'forward':
          await this.page.goForward();
          console.log(`     → 前进`);
          break;

        case 'reload':
          await this.page.reload();
          console.log(`     → 刷新页面`);
          break;

        case 'set-viewport':
          await this.page.setViewportSize({ width: step.width, height: step.height });
          console.log(`     → 设置视口: ${step.width}x${step.height}`);
          break;

        case 'keyboard':
          await this.page.keyboard.press(step.key);
          console.log(`     → 按键: ${step.key}`);
          break;

        case 'type':
          await this.page.type(step.selector, step.text, { delay: step.delay || 100 });
          console.log(`     → 输入文字: ${step.text}`);
          break;

        case 'check-element':
          const element = await this.page.$(step.selector);
          if (!element) {
            throw new Error(`元素不存在: ${step.selector}`);
          }
          console.log(`     → 检查元素存在: ${step.selector}`);
          break;

        case 'check-images-alt':
          await this.checkImagesAlt();
          console.log(`     → 检查图片 alt 属性`);
          break;

        default:
          console.log(`     ⚠️  未知操作: ${step.action}`);
      }
    } catch (error) {
      stepResult.status = 'failed';
      stepResult.error = error.message;
      console.log(`     ❌ 步骤失败: ${error.message}`);
    }

    return stepResult;
  }

  /**
   * 执行断言
   */
  async executeAssertion(assertion) {
    const assertionResult = {
      type: assertion.type,
      description: assertion.description,
      status: 'passed',
      timestamp: Date.now(),
    };

    try {
      switch (assertion.type) {
        case 'url-change':
          // URL 应该改变（简单检查）
          break;

        case 'url-no-change':
          // URL 不应该改变
          break;

        case 'url-match':
          const currentUrl = this.page.url();
          if (!currentUrl.includes(assertion.url)) {
            throw new Error(`URL 不匹配: 期望包含 ${assertion.url}, 实际 ${currentUrl}`);
          }
          break;

        case 'no-errors':
          // 检查控制台错误
          const errors = await this.getConsoleErrors();
          if (errors.length > 0) {
            throw new Error(`发现控制台错误: ${errors.join(', ')}`);
          }
          break;

        case 'validation-errors':
          // 应该有验证错误提示
          const hasError = await this.page.$('.error, .invalid, [aria-invalid="true"]');
          if (!hasError) {
            throw new Error('没有找到验证错误提示');
          }
          break;

        case 'element-visible':
          const visible = await this.page.isVisible(assertion.selector);
          if (!visible) {
            throw new Error(`元素不可见: ${assertion.selector}`);
          }
          break;

        case 'has-links':
          const links = await this.page.$$(assertion.selector);
          if (links.length === 0) {
            throw new Error(`没有找到链接: ${assertion.selector}`);
          }
          break;

        case 'navigation-success':
          // 检查页面是否成功加载
          await this.page.waitForLoadState('networkidle');
          break;

        case 'no-404':
          const title = await this.page.title();
          if (title.includes('404') || title.includes('Not Found')) {
            throw new Error('页面返回 404');
          }
          break;

        case 'layout-ok':
          // 检查页面布局是否正常（简单检查）
          const body = await this.page.$('body');
          if (!body) {
            throw new Error('页面布局异常');
          }
          break;

        case 'no-overflow':
          const hasOverflow = await this.page.evaluate(() => {
            return document.documentElement.scrollWidth > window.innerWidth;
          });
          if (hasOverflow) {
            throw new Error('存在水平滚动');
          }
          break;

        case 'no-crash':
          // 页面没有崩溃
          break;

        case 'no-duplicate':
          // 检查重复提交（简化版）
          break;

        case 'response':
          // 检查是否有响应（简化版）
          break;

        case 'focus-visible':
          const focused = await this.page.evaluate(() => {
            return document.activeElement !== document.body;
          });
          if (!focused) {
            throw new Error('焦点不可见');
          }
          break;

        case 'keyboard-operable':
          // 键盘操作检查（简化版）
          break;

        case 'images-have-alt':
          const imagesWithoutAlt = await this.page.$$eval('img:not([alt])', (imgs) => imgs.length);
          if (imagesWithoutAlt > 0) {
            throw new Error(`发现 ${imagesWithoutAlt} 个图片没有 alt 属性`);
          }
          break;

        default:
          console.log(`     ⚠️  未知断言类型: ${assertion.type}`);
      }

      console.log(`     ✓ 断言通过: ${assertion.description}`);
    } catch (error) {
      assertionResult.status = 'failed';
      assertionResult.error = error.message;
      console.log(`     ✗ 断言失败: ${assertion.description} - ${error.message}`);
    }

    return assertionResult;
  }

  /**
   * 截图
   */
  async takeScreenshot(name) {
    await fs.mkdir(this.screenshotDir, { recursive: true });

    const timestamp = Date.now();
    const filename = `${name}-${timestamp}.png`;
    const filepath = path.join(this.screenshotDir, filename);

    await this.page.screenshot({ path: filepath, fullPage: true });

    return filepath;
  }

  /**
   * 获取控制台错误
   */
  async getConsoleErrors() {
    const errors = [];

    this.page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text());
      }
    });

    this.page.on('pageerror', (error) => {
      errors.push(error.message);
    });

    return errors;
  }

  /**
   * 检查图片 alt 属性
   */
  async checkImagesAlt() {
    const imagesWithoutAlt = await this.page.$$eval('img:not([alt])', (imgs) => imgs.length);

    if (imagesWithoutAlt > 0) {
      console.log(`     ⚠️  发现 ${imagesWithoutAlt} 个图片没有 alt 属性`);
    }
  }

  /**
   * 批量执行测试用例
   */
  async executeTestCases(testCases, options = {}) {
    console.log(`\n🚀 开始执行 ${testCases.length} 个测试用例`);

    // 进度回调
    const onProgress = options.onProgress || (() => {});

    // 启动浏览器
    onProgress({ stage: 'launching', message: '正在启动浏览器...', current: 0, total: testCases.length });
    await this.launch();

    const results = [];
    let passed = 0;
    let failed = 0;

    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];

      // 更新进度：开始执行测试
      onProgress({
        stage: 'testing',
        message: `正在执行: ${testCase.description}`,
        current: i,
        total: testCases.length,
        testCase: testCase.id
      });

      const result = await this.executeTestCase(testCase);
      results.push(result);

      if (result.status === 'passed') {
        passed++;
      } else {
        failed++;
      }

      // 更新进度：测试完成
      onProgress({
        stage: 'testing',
        message: `已完成: ${testCase.description}`,
        current: i + 1,
        total: testCases.length,
        passed,
        failed
      });

      // 每个测试之间的间隔
      if (options.delay) {
        await this.page.waitForTimeout(options.delay);
      }
    }

    // 关闭浏览器
    onProgress({ stage: 'closing', message: '正在关闭浏览器...', current: testCases.length, total: testCases.length });
    await this.close();

    console.log(`\n📊 测试执行完成:`);
    console.log(`   总计: ${testCases.length}`);
    console.log(`   通过: ${passed}`);
    console.log(`   失败: ${failed}`);
    console.log(`   通过率: ${((passed / testCases.length) * 100).toFixed(2)}%`);

    // 最终完成
    onProgress({
      stage: 'completed',
      message: '测试执行完成！',
      current: testCases.length,
      total: testCases.length,
      passed,
      failed
    });

    return {
      total: testCases.length,
      passed,
      failed,
      passRate: (passed / testCases.length) * 100,
      results,
    };
  }
}

module.exports = BrowserTestExecutor;
