/**
 * Web 项目解析器
 * 负责解析 URL 或本地项目，发现页面和可测试元素
 * 支持使用 Playwright 渲染 JavaScript 动态内容
 */

const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs').promises;
const path = require('path');
const URL = require('url-parse');
const playwright = require('playwright');

class WebProjectAnalyzer {
  constructor(options = {}) {
    this.maxDepth = options.maxDepth || 3; // 最大爬取深度
    this.maxPages = options.maxPages || 50; // 最大页面数
    this.timeout = options.timeout || 30000; // 请求超时
    this.visitedUrls = new Set();
    this.pages = [];
    this.baseUrl = null;
    this.isLocal = false;
    this.usePlaywright = options.usePlaywright !== false; // 默认使用 Playwright
    this.browser = null;
    this.browserContext = null;
  }

  /**
   * 初始化 Playwright 浏览器
   */
  async initBrowser() {
    if (!this.usePlaywright || this.browser) {
      return;
    }

    console.log('  🌐 启动浏览器...');
    this.browser = await playwright.chromium.launch({
      headless: true,
    });
    this.browserContext = await this.browser.newContext({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      viewport: { width: 1920, height: 1080 },
    });
  }

  /**
   * 关闭 Playwright 浏览器
   */
  async closeBrowser() {
    if (this.browserContext) {
      await this.browserContext.close();
      this.browserContext = null;
    }
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * 解析项目（URL 或本地路径）
   */
  async analyze(input) {
    console.log(`\n📊 开始解析项目: ${input}`);

    try {
      // 判断是 URL 还是本地路径
      if (this.isUrl(input)) {
        this.isLocal = false;
        this.baseUrl = this.normalizeUrl(input);

        // 初始化浏览器（如果使用 Playwright）
        await this.initBrowser();

        await this.analyzeWebProject(this.baseUrl);
      } else {
        this.isLocal = true;
        await this.analyzeLocalProject(input);
      }

      console.log(`✅ 解析完成！发现 ${this.pages.length} 个页面`);
      return {
        baseUrl: this.baseUrl,
        isLocal: this.isLocal,
        pages: this.pages,
        summary: this.generateSummary(),
      };
    } finally {
      // 确保关闭浏览器
      await this.closeBrowser();
    }
  }

  /**
   * 解析在线 Web 项目
   */
  async analyzeWebProject(url, depth = 0) {
    if (depth > this.maxDepth || this.pages.length >= this.maxPages) {
      return;
    }

    if (this.visitedUrls.has(url)) {
      return;
    }

    this.visitedUrls.add(url);
    console.log(`  [${'▶'.repeat(depth + 1)}] 解析页面: ${url}`);

    try {
      let html;

      // 使用 Playwright 渲染页面（支持 JavaScript）
      if (this.usePlaywright && this.browserContext) {
        const page = await this.browserContext.newPage();
        try {
          await page.goto(url, {
            waitUntil: 'networkidle',
            timeout: this.timeout,
          });

          // 等待页面渲染完成（增加等待时间以支持 SPA）
          await page.waitForTimeout(3000);

          // 等待常见的 SPA 应用元素加载（尝试多种选择器）
          const selectors = [
            'form',           // 表单
            'input',          // 输入框
            'button',         // 按钮
            '[id*="app"]',    // Vue/React 应用容器
            '[id*="root"]',   // React root
            '[class*="container"]', // 常见容器
            'main',           // 主内容区
            '.login-form',    // 登录表单
            '#login',         // 登录页面
          ];

          // 尝试等待任一元素出现（最多等待 8 秒）
          let elementFound = false;
          for (const selector of selectors) {
            try {
              await page.waitForSelector(selector, { timeout: 8000 });
              console.log(`    ✓ 检测到元素: ${selector}`);
              elementFound = true;
              break;
            } catch (e) {
              // 继续尝试下一个选择器
            }
          }

          if (!elementFound) {
            console.log(`    ⚠️  未检测到常见页面元素，可能是空白页面`);
          }

          // 再等待一段时间确保动态内容渲染完成
          await page.waitForTimeout(2000);

          // 获取渲染后的 HTML
          html = await page.content();
        } finally {
          await page.close();
        }
      } else {
        // 降级：使用 axios 获取静态 HTML
        const response = await axios.get(url, {
          timeout: this.timeout,
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          },
        });
        html = response.data;
      }

      const pageData = this.parsePage(url, html);
      this.pages.push(pageData);

      // 发现并爬取链接
      const links = this.extractLinks(url, html);
      for (const link of links.slice(0, 10)) {
        // 限制每页最多爬取 10 个链接
        await this.analyzeWebProject(link, depth + 1);
      }
    } catch (error) {
      console.log(`  ⚠️  页面访问失败: ${url} - ${error.message}`);
    }
  }

  /**
   * 解析本地项目
   */
  async analyzeLocalProject(projectPath) {
    console.log(`  📂 扫描本地项目: ${projectPath}`);

    const htmlFiles = await this.findHtmlFiles(projectPath);
    console.log(`  找到 ${htmlFiles.length} 个 HTML 文件`);

    for (const filePath of htmlFiles.slice(0, this.maxPages)) {
      try {
        const html = await fs.readFile(filePath, 'utf-8');
        const relativePath = path.relative(projectPath, filePath);
        const url = `file:///${filePath}`;

        const pageData = this.parsePage(url, html, {
          localPath: filePath,
          relativePath,
        });

        this.pages.push(pageData);
        console.log(`  ✓ 解析文件: ${relativePath}`);
      } catch (error) {
        console.log(`  ⚠️  文件读取失败: ${filePath}`);
      }
    }

    // 设置本地项目的 baseUrl
    this.baseUrl = `file:///${projectPath}`;
  }

  /**
   * 解析单个页面
   */
  parsePage(url, html, extra = {}) {
    const $ = cheerio.load(html);

    const pageData = {
      url,
      title: $('title').text() || '未命名页面',
      ...extra,
      elements: {
        forms: this.analyzeForms($),
        buttons: this.analyzeButtons($),
        links: this.analyzeLinks($),
        inputs: this.analyzeInputs($),
        interactive: this.analyzeInteractiveElements($),
      },
      metadata: {
        hasNavigation: $('nav').length > 0,
        hasFooter: $('footer').length > 0,
        hasHeader: $('header').length > 0,
        scriptsCount: $('script').length,
        imagesCount: $('img').length,
      },
    };

    return pageData;
  }

  /**
   * 分析表单
   */
  analyzeForms($) {
    const forms = [];
    $('form').each((i, elem) => {
      const $form = $(elem);
      forms.push({
        id: $form.attr('id'),
        action: $form.attr('action'),
        method: $form.attr('method') || 'GET',
        fields: this.getFormFields($, $form),
      });
    });
    return forms;
  }

  /**
   * 获取表单字段
   */
  getFormFields($, $form) {
    const fields = [];
    $form.find('input, textarea, select').each((i, elem) => {
      const $field = $(elem);
      fields.push({
        type: $field.attr('type') || 'text',
        name: $field.attr('name'),
        id: $field.attr('id'),
        required: $field.attr('required') !== undefined,
        placeholder: $field.attr('placeholder'),
      });
    });
    return fields;
  }

  /**
   * 分析按钮
   */
  analyzeButtons($) {
    const buttons = [];
    $('button, input[type="button"], input[type="submit"]').each((i, elem) => {
      const $btn = $(elem);
      buttons.push({
        text: $btn.text() || $btn.attr('value'),
        id: $btn.attr('id'),
        type: $btn.attr('type'),
        class: $btn.attr('class'),
      });
    });
    return buttons;
  }

  /**
   * 分析链接
   */
  analyzeLinks($) {
    const links = [];
    $('a[href]').each((i, elem) => {
      const $link = $(elem);
      links.push({
        text: $link.text().trim(),
        href: $link.attr('href'),
        id: $link.attr('id'),
      });
    });
    return links;
  }

  /**
   * 分析输入框
   */
  analyzeInputs($) {
    const inputs = [];
    $('input').each((i, elem) => {
      const $input = $(elem);
      inputs.push({
        type: $input.attr('type') || 'text',
        name: $input.attr('name'),
        id: $input.attr('id'),
        placeholder: $input.attr('placeholder'),
      });
    });
    return inputs;
  }

  /**
   * 分析可交互元素
   */
  analyzeInteractiveElements($) {
    const interactive = [];
    // 移除有问题的 [@click] 选择器，使用单独的查找
    $('[onclick], [ng-click], [v-on\\:click]').each((i, elem) => {
      const $elem = $(elem);
      interactive.push({
        tag: elem.name,
        text: $elem.text().trim().substring(0, 50),
        id: $elem.attr('id'),
        class: $elem.attr('class'),
      });
    });
    return interactive;
  }

  /**
   * 提取页面链接
   */
  extractLinks(currentUrl, html) {
    const $ = cheerio.load(html);
    const links = new Set();

    $('a[href]').each((i, elem) => {
      const href = $(elem).attr('href');
      const absoluteUrl = this.resolveUrl(currentUrl, href);

      // 只爬取同域名的链接
      if (absoluteUrl && this.isSameDomain(absoluteUrl, this.baseUrl)) {
        links.add(absoluteUrl);
      }
    });

    return Array.from(links);
  }

  /**
   * 查找本地 HTML 文件
   */
  async findHtmlFiles(dir, files = []) {
    const entries = await fs.readdir(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      // 忽略 node_modules 等目录
      if (entry.isDirectory() && !this.shouldIgnoreDir(entry.name)) {
        await this.findHtmlFiles(fullPath, files);
      } else if (entry.isFile() && entry.name.endsWith('.html')) {
        files.push(fullPath);
      }
    }

    return files;
  }

  /**
   * 判断是否应该忽略目录
   */
  shouldIgnoreDir(dirName) {
    const ignoreDirs = ['node_modules', '.git', 'dist', 'build', '.vscode'];
    return ignoreDirs.includes(dirName);
  }

  /**
   * 生成分析摘要
   */
  generateSummary() {
    const totalForms = this.pages.reduce(
      (sum, page) => sum + page.elements.forms.length,
      0
    );
    const totalButtons = this.pages.reduce(
      (sum, page) => sum + page.elements.buttons.length,
      0
    );
    const totalLinks = this.pages.reduce(
      (sum, page) => sum + page.elements.links.length,
      0
    );
    const totalInputs = this.pages.reduce(
      (sum, page) => sum + page.elements.inputs.length,
      0
    );

    return {
      totalPages: this.pages.length,
      totalForms,
      totalButtons,
      totalLinks,
      totalInputs,
      pagesWithForms: this.pages.filter((p) => p.elements.forms.length > 0)
        .length,
    };
  }

  /**
   * 判断是否为 URL
   */
  isUrl(str) {
    return str.startsWith('http://') || str.startsWith('https://');
  }

  /**
   * 标准化 URL
   */
  normalizeUrl(url) {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  }

  /**
   * 解析相对 URL
   */
  resolveUrl(base, relative) {
    try {
      const baseUrl = new URL(base);
      const resolved = new URL(relative, baseUrl.toString());
      return resolved.toString();
    } catch (error) {
      return null;
    }
  }

  /**
   * 判断是否同域名
   */
  isSameDomain(url1, url2) {
    try {
      const parsed1 = new URL(url1);
      const parsed2 = new URL(url2);
      return parsed1.host === parsed2.host;
    } catch (error) {
      return false;
    }
  }
}

module.exports = WebProjectAnalyzer;
