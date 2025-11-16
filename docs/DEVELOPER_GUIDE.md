# 开发者指南

## 🎯 目标读者

本指南面向希望为 **Web 黑盒自动化测试平台** 贡献代码或进行二次开发的开发者。

## 🚀 快速开始

### 1. 环境要求

- **Node.js**: >= 14.0.0 (推荐 v16+)
- **npm**: >= 6.0.0
- **Git**: 最新版本
- **操作系统**: Windows/Linux/macOS

### 2. 克隆项目

```bash
git clone <repository-url>
cd claudecodetest2
```

### 3. 安装依赖

```bash
npm install
```

### 4. 安装 Playwright 浏览器

```bash
npx playwright install
# 或只安装 Chromium
npx playwright install chromium
```

### 5. 启动开发环境

```bash
# 开发模式 (文件监听)
npm run dev

# 或普通启动
npm start
```

### 6. 访问 Web 界面

打开浏览器访问: http://localhost:3000

## 📁 项目结构详解

### 核心目录

#### `src/core/` - 核心模块

```
src/core/
├── analyzer/              # Web 项目解析器
│   └── web-project-analyzer.js
│       - 解析 URL 或本地路径
│       - 爬取网站页面
│       - 识别可测试元素
│
├── test-case-manager.js   # 测试用例管理器
│   - 管理自动生成和自定义测试用例
│   - 智能合并策略
│   - 导入/导出功能
│
├── test-case-templates.js # 测试用例模板库
│   - 预置模板
│   - 模板实例化
│   - 变量替换
│
├── subagents/agents/      # 执行代理
│   ├── browser-test-executor.js    # 浏览器测试执行
│   ├── report-generator.js         # 报告生成
│   └── result-analyzer.js          # 结果分析
│
└── platform.js            # 平台主类
    - 协调所有组件
    - 生命周期管理
```

#### `skills/` - Skills 定义

```
skills/
├── web-test-case-generator.js    # Web 测试用例生成器
│   - 表单测试生成
│   - 按钮测试生成
│   - 链接测试生成
│   - 响应式测试生成
│
├── test-data-generator.js        # 测试数据生成器
└── assertion-builder.js          # 断言构建器
```

#### `ui/` - Web UI

```
ui/
├── index.html                    # 主页面
├── app.js                        # 核心逻辑
├── test-case-manager-ui.js       # 测试用例管理 UI
├── styles.css                    # 样式
└── server.js                     # 后端服务器
    - Express 服务器
    - API 路由
    - 静态文件服务
```

## 🔨 开发工作流

### 1. 创建新功能分支

```bash
git checkout -b feature/new-feature-name
```

### 2. 开发流程

#### A. 添加新的测试用例模板

**文件**: `src/core/test-case-templates.js`

```javascript
static getYourCategoryTemplates() {
  return [
    {
      id: 'template-category-name',
      name: '模板名称',
      type: 'category',
      priority: 'high',
      category: 'functional',
      description: '模板描述',
      steps: [
        {
          action: 'navigate',
          url: '{{baseUrl}}',
          description: '导航到页面'
        },
        // 更多步骤...
      ],
      assertions: [
        {
          type: 'no-errors',
          description: '不应该有错误'
        }
      ],
      variables: {
        baseUrl: {
          type: 'string',
          description: '网站基础 URL'
        }
      }
    }
  ];
}

// 在 getAllTemplates() 中注册
static getAllTemplates() {
  return {
    security: this.getSecurityTemplates(),
    workflow: this.getWorkflowTemplates(),
    yourCategory: this.getYourCategoryTemplates(), // 添加这里
    // ...
  };
}
```

#### B. 添加新的 API 接口

**文件**: `ui/server.js`

```javascript
// 在 initialize() 方法中添加
this.app.post('/api/your-endpoint', async (req, res) => {
  try {
    const { param1, param2 } = req.body;

    // 处理逻辑
    const result = await yourFunction(param1, param2);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});
```

#### C. 添加新的测试步骤操作

**文件**: `src/core/subagents/agents/browser-test-executor.js`

```javascript
async executeStep(step, testCase) {
  switch (step.action) {
    // 现有操作...

    case 'your-new-action':
      // 实现新操作
      await this.page.yourMethod();
      return {
        status: 'passed',
        action: step.action,
        message: '操作成功'
      };

    default:
      throw new Error(`未知操作类型: ${step.action}`);
  }
}
```

#### D. 添加新的断言类型

**文件**: `src/core/subagents/agents/browser-test-executor.js`

```javascript
async executeAssertion(assertion) {
  switch (assertion.type) {
    // 现有断言...

    case 'your-new-assertion':
      // 实现新断言
      const condition = await this.checkCondition();
      return {
        type: assertion.type,
        status: condition ? 'passed' : 'failed',
        message: assertion.description
      };

    default:
      return {
        type: assertion.type,
        status: 'skipped',
        message: `未知断言类型: ${assertion.type}`
      };
  }
}
```

### 3. 运行测试

```bash
# 运行所有测试
npm test

# 运行测试并观察
npm run test:watch

# 生成覆盖率报告
npm run test:coverage
```

### 4. 代码检查

```bash
# 运行 ESLint
npm run lint

# 自动修复
npm run lint:fix

# 格式化代码
npm run format
```

### 5. 提交代码

```bash
git add .
git commit -m "feat: 添加新功能描述"
git push origin feature/new-feature-name
```

## 🧪 测试指南

### 单元测试

**文件位置**: `tests/`

**命名规范**: `*.test.js`

**示例**:

```javascript
// tests/test-case-manager.test.js
const TestCaseManager = require('../src/core/test-case-manager');

describe('TestCaseManager', () => {
  let manager;

  beforeEach(() => {
    manager = new TestCaseManager();
  });

  test('应该能够添加自定义测试用例', async () => {
    const testCase = {
      description: '测试用例',
      priority: 'high',
      category: 'functional',
      steps: [
        { action: 'navigate', url: 'https://example.com' }
      ],
      assertions: [
        { type: 'no-errors', description: '无错误' }
      ]
    };

    const result = await manager.addCustomTestCase(testCase);

    expect(result).toHaveProperty('id');
    expect(result.source).toBe('custom');
    expect(result.description).toBe('测试用例');
  });

  test('应该能够合并测试用例', () => {
    manager.addAutoGeneratedCases([
      { id: 'auto-1', description: 'Auto 1' }
    ]);

    manager.customCases = [
      { id: 'custom-1', description: 'Custom 1' }
    ];

    const merged = manager.mergeTestCases();

    expect(merged).toHaveLength(2);
  });
});
```

### 集成测试

测试完整的工作流程：

```javascript
// tests/integration/web-test-flow.test.js
const WebProjectAnalyzer = require('../src/core/analyzer/web-project-analyzer');
const WebTestCaseGenerator = require('../skills/web-test-case-generator');

describe('Web Test Flow', () => {
  test('完整的测试流程', async () => {
    // 1. 解析项目
    const analyzer = new WebProjectAnalyzer();
    const projectData = await analyzer.analyze('https://example.com');

    expect(projectData.pages).toBeDefined();

    // 2. 生成测试用例
    const generator = new WebTestCaseGenerator();
    const testCases = await generator.generate(projectData.pages[0]);

    expect(testCases.length).toBeGreaterThan(0);

    // 3. 验证测试用例
    testCases.forEach(tc => {
      expect(tc).toHaveProperty('id');
      expect(tc).toHaveProperty('steps');
      expect(tc).toHaveProperty('assertions');
    });
  });
});
```

## 🎨 UI 开发

### 添加新的 UI 功能

#### 1. HTML 结构

**文件**: `ui/index.html`

```html
<!-- 在适当的标签页中添加 -->
<div id="your-feature" class="tab-content">
  <h2>功能标题</h2>

  <div class="section">
    <div class="form-group">
      <label for="input-1">输入项:</label>
      <input id="input-1" type="text" placeholder="请输入...">
    </div>

    <button class="btn btn-primary" onclick="yourFunction()">
      执行操作
    </button>
  </div>

  <div id="result-container"></div>
</div>
```

#### 2. JavaScript 逻辑

**文件**: `ui/app.js` 或创建新的 JS 文件

```javascript
async function yourFunction() {
  try {
    const input = document.getElementById('input-1').value;

    showMessage('正在处理...', 'info');

    const response = await fetch('/api/your-endpoint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: input })
    });

    if (!response.ok) {
      throw new Error('处理失败');
    }

    const result = await response.json();

    // 显示结果
    displayResult(result);

    showMessage('操作成功！', 'success');
  } catch (error) {
    showMessage('错误: ' + error.message, 'error');
  }
}

function displayResult(result) {
  const container = document.getElementById('result-container');
  container.innerHTML = `
    <div class="result-card">
      <h3>结果</h3>
      <pre>${JSON.stringify(result, null, 2)}</pre>
    </div>
  `;
}
```

#### 3. 样式

**文件**: `ui/styles.css`

```css
.result-card {
  background: white;
  border: 2px solid #e9ecef;
  border-radius: 12px;
  padding: 20px;
  margin-top: 20px;
}

.result-card h3 {
  margin-bottom: 15px;
  color: #2d3748;
}

.result-card pre {
  background: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  overflow-x: auto;
  font-family: 'Courier New', monospace;
  font-size: 0.9em;
}
```

## 📦 发布流程

### 1. 版本更新

更新 `package.json` 中的版本号:

```json
{
  "version": "1.1.0"
}
```

### 2. 更新文档

- 更新 [CHANGELOG.md](更新日志)
- 更新相关文档

### 3. 创建标签

```bash
git tag -a v1.1.0 -m "Release version 1.1.0"
git push origin v1.1.0
```

## 🐛 调试技巧

### 1. 浏览器调试

在测试执行时查看浏览器界面：

```javascript
// 修改 browser-test-executor.js
const executor = new BrowserTestExecutor({
  headless: false,      // 显示浏览器
  slowMo: 1000,         // 减慢操作速度（毫秒）
});
```

### 2. 日志输出

```javascript
// 添加详细日志
console.log('🔍 Debug:', variableName);
console.log('📊 State:', JSON.stringify(state, null, 2));
```

### 3. 断点调试

使用 Node.js 调试器：

```bash
node --inspect-brk src/main.js
```

然后在 Chrome 中访问 `chrome://inspect`

### 4. 查看测试截图

测试失败时查看截图:

```
data/screenshots/
```

## 🔧 常见问题

### Q1: 端口 3000 被占用怎么办？

**解决方案**: 修改端口

```javascript
// config/platform.json
{
  "ui": {
    "port": 3001  // 改为其他端口
  }
}
```

### Q2: Playwright 浏览器下载失败？

**解决方案**: 使用镜像

```bash
# Windows
set PLAYWRIGHT_DOWNLOAD_HOST=https://npm.taobao.org/mirrors
npx playwright install

# Linux/macOS
export PLAYWRIGHT_DOWNLOAD_HOST=https://npm.taobao.org/mirrors
npx playwright install
```

### Q3: 测试用例持久化失败？

**检查**:
1. `data/` 目录权限
2. 磁盘空间
3. 查看控制台错误日志

### Q4: 如何添加新的浏览器支持？

**修改**: `src/core/subagents/agents/browser-test-executor.js`

```javascript
async initialize() {
  const browserType = this.config.browserType || 'chromium';

  // 添加新浏览器
  const browsers = {
    chromium: playwright.chromium,
    firefox: playwright.firefox,
    webkit: playwright.webkit,
    edge: playwright.chromium,  // Edge 使用 Chromium
  };

  this.browser = await browsers[browserType].launch({
    headless: this.config.headless,
    slowMo: this.config.slowMo || 0,
  });
}
```

## 📚 参考资源

### 官方文档
- [Playwright 文档](https://playwright.dev/)
- [Express 文档](https://expressjs.com/)
- [Jest 文档](https://jestjs.io/)

### 项目文档
- [项目架构](PROJECT_ARCHITECTURE.md)
- [自定义测试用例指南](CUSTOM_TEST_CASES_GUIDE.md)
- [测试用例示例](TEST_CASE_EXAMPLES.md)

## 🤝 贡献指南

### 代码规范

1. **命名规范**
   - 文件名: `kebab-case.js`
   - 类名: `PascalCase`
   - 函数名: `camelCase`
   - 常量: `UPPER_SNAKE_CASE`

2. **注释规范**
   ```javascript
   /**
    * 函数描述
    * @param {string} param1 - 参数说明
    * @param {object} options - 选项对象
    * @returns {Promise<object>} 返回值说明
    */
   async function exampleFunction(param1, options = {}) {
     // 实现代码
   }
   ```

3. **错误处理**
   ```javascript
   try {
     // 主逻辑
   } catch (error) {
     console.error('❌ 错误:', error.message);
     throw error;  // 或处理错误
   }
   ```

### 提交 Pull Request

1. Fork 项目
2. 创建功能分支
3. 编写测试
4. 通过所有测试和检查
5. 提交 PR 并描述改动

## 🎉 下一步

- 查看 [TODO.md](TODO.md) 了解待开发功能
- 加入社区讨论
- 贡献代码或文档

---

**需要帮助？** 查看 [FAQ](FAQ.md) 或提交 Issue

**最后更新**: 2025-11-16
