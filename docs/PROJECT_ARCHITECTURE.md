# Web 黑盒自动化测试平台 - 项目架构

## 📁 项目结构

```
claudecodetest2/
├── 📂 src/                    # 源代码目录
│   ├── 📂 core/               # 核心模块
│   │   ├── 📂 analyzer/       # Web项目解析器
│   │   │   └── web-project-analyzer.js
│   │   ├── 📂 mcp/            # MCP (Model Context Protocol)
│   │   │   ├── filesystem-client.js
│   │   │   └── database-client.js
│   │   ├── 📂 skills/         # Skills 注册表
│   │   │   └── registry.js
│   │   ├── 📂 subagents/      # Subagents 系统
│   │   │   ├── 📂 agents/
│   │   │   │   ├── browser-test-executor.js    # 浏览器测试执行器
│   │   │   │   ├── report-generator.js         # 报告生成器
│   │   │   │   └── result-analyzer.js          # 结果分析器
│   │   │   └── manager.js
│   │   ├── 📂 memory/         # Memory 系统
│   │   │   └── storage.js
│   │   ├── 📂 workspace/      # Workspace Context
│   │   │   └── context.js
│   │   ├── 📂 runtime/        # Runtime 调度器
│   │   │   └── scheduler.js
│   │   ├── 📂 language/       # 语言执行器
│   │   │   ├── executor.js
│   │   │   └── javascript-executor.js
│   │   ├── test-case-manager.js      # 🆕 测试用例管理器
│   │   ├── test-case-templates.js    # 🆕 测试用例模板库
│   │   └── platform.js        # 平台主类
│   ├── 📂 utils/              # 工具函数
│   └── main.js                # 主入口
│
├── 📂 skills/                 # Skills 定义
│   ├── web-test-case-generator.js    # Web测试用例生成器
│   ├── test-data-generator.js        # 测试数据生成器
│   ├── assertion-builder.js          # 断言构建器
│   └── registry.json          # Skills 注册表
│
├── 📂 ui/                     # Web UI
│   ├── index.html             # 主页面
│   ├── app.js                 # 应用逻辑
│   ├── test-case-manager-ui.js       # 🆕 测试用例管理UI
│   ├── styles.css             # 样式
│   └── server.js              # UI服务器
│
├── 📂 config/                 # 配置文件
│   ├── platform.json          # 平台配置
│   ├── mcp.json               # MCP配置
│   ├── memory.json            # Memory配置
│   └── runtime.json           # Runtime配置
│
├── 📂 data/                   # 数据目录
│   ├── 📂 memory/             # Memory 数据
│   ├── 📂 reports/            # 测试报告
│   ├── 📂 screenshots/        # 测试截图
│   ├── 📂 videos/             # 测试视频
│   └── custom-test-cases.json # 🆕 自定义测试用例
│
├── 📂 demo/                   # 演示示例
│   └── 📂 sample-website/     # 示例网站
│       ├── index.html
│       ├── about.html
│       └── contact.html
│
├── 📂 docs/                   # 文档
│   ├── CUSTOM_TEST_CASES_GUIDE.md    # 🆕 自定义测试用例指南
│   ├── TEST_CASE_EXAMPLES.md         # 测试用例示例
│   ├── TEST_COVERAGE_ANALYSIS.md     # 测试覆盖率分析
│   └── PROJECT_ARCHITECTURE.md       # 🆕 本文档
│
├── 📂 tests/                  # 单元测试
├── 📂 scripts/                # 脚本
├── 📂 bin/                    # CLI工具
├── 📂 .claude/                # Claude Code 配置
│   ├── 📂 commands/           # 自定义命令
│   └── 📂 prompts/            # 提示词
│
├── package.json               # 项目配置
├── CLAUDE.md                  # Claude Code 指南
├── WEB_TEST_GUIDE.md          # Web测试使用指南
├── FRONTEND_FRAMEWORK_TESTING.md  # 前端框架测试指南
└── README.md                  # 项目说明

🆕 = 新增文件/功能
```

## 🏗️ 架构分层

### 1. 核心层 (Core Layer)

#### 平台核心 (Platform Core)
- **platform.js**: 平台主类，协调所有组件
- **main.js**: 应用入口，初始化平台

#### Web 项目解析 (Web Project Analysis)
```
analyzer/web-project-analyzer.js
  ├─ URL 解析
  ├─ 本地路径解析
  ├─ 页面爬取
  ├─ 元素识别 (表单、按钮、链接、导航)
  └─ 项目结构分析
```

#### 测试用例管理 (Test Case Management) 🆕
```
test-case-manager.js
  ├─ 自动生成测试用例管理
  ├─ 自定义测试用例管理
  ├─ 智能合并策略
  ├─ 导入/导出
  └─ 持久化存储

test-case-templates.js
  ├─ 安全测试模板
  ├─ 业务流程模板
  ├─ 性能测试模板
  ├─ 异常测试模板
  └─ 模板实例化
```

#### 测试执行 (Test Execution)
```
subagents/agents/browser-test-executor.js
  ├─ Playwright 集成
  ├─ 浏览器控制 (Chromium/Firefox/WebKit)
  ├─ 测试步骤执行
  ├─ 断言验证
  ├─ 截图/录像
  └─ 结果收集
```

#### 报告生成 (Report Generation)
```
subagents/agents/report-generator.js
  ├─ HTML 报告
  ├─ JSON 报告
  └─ Markdown 报告
```

#### 结果分析 (Result Analysis)
```
subagents/agents/result-analyzer.js
  ├─ 统计分析
  ├─ 健康度评估
  └─ 改进建议
```

### 2. Skills 层 (Skills Layer)

#### Web 测试用例生成器
```javascript
web-test-case-generator.js
  ├─ 表单测试生成
  │   ├─ 正常提交
  │   ├─ 空值验证
  │   ├─ 格式验证 (邮箱、数字)
  │   └─ 边界值测试
  ├─ 按钮测试生成
  ├─ 链接测试生成
  ├─ 导航测试生成
  ├─ 响应式测试生成
  └─ 可访问性测试生成
```

#### 测试数据生成器
- 各种类型的测试数据生成
- 边界值、正常值、异常值

#### 断言构建器
- 智能构建测试断言
- 多种断言类型支持

### 3. UI 层 (UI Layer)

#### 前端界面
```
ui/
  ├─ index.html          # 单页应用
  ├─ app.js              # 核心逻辑
  ├─ test-case-manager-ui.js  # 🆕 测试用例管理
  ├─ styles.css          # 样式
  └─ server.js           # 后端服务器
```

#### 功能模块
1. **仪表板** - 统计数据展示
2. **测试管理** 🆕 - 自定义测试用例管理
3. **测试报告** - 历史报告查看
4. **设置** - 平台配置

### 4. 数据层 (Data Layer)

#### 持久化存储
```
data/
  ├─ custom-test-cases.json   # 自定义测试用例
  ├─ reports/                 # 测试报告
  ├─ screenshots/             # 截图
  ├─ videos/                  # 视频
  └─ memory/                  # Memory 数据
```

## 🔄 数据流

### 完整测试流程

```
1. 项目输入
   ├─ URL 输入
   └─ 本地路径输入
        ↓
2. 项目解析
   ├─ WebProjectAnalyzer
   └─ 页面结构分析
        ↓
3. 测试用例生成
   ├─ WebTestCaseGenerator (自动生成)
   └─ TestCaseTemplates (模板生成)
        ↓
4. 测试用例管理
   ├─ TestCaseManager
   ├─ 添加自定义测试用例
   └─ 智能合并 (自定义 + 自动)
        ↓
5. 测试执行
   ├─ BrowserTestExecutor
   ├─ Playwright 驱动浏览器
   └─ 执行测试步骤
        ↓
6. 结果收集
   ├─ 测试结果
   ├─ 截图/视频
   └─ 错误日志
        ↓
7. 报告生成
   ├─ ReportGenerator
   ├─ HTML/JSON/Markdown
   └─ 保存到 data/reports/
        ↓
8. 结果分析
   ├─ ResultAnalyzer
   ├─ 统计分析
   └─ 改进建议
```

### 自定义测试用例流程 🆕

```
UI层                  API层                 数据层
  │                     │                     │
  │  创建测试用例         │                     │
  ├──────────────────→ POST /api/test-cases  │
  │                     │                     │
  │                     ├─ validateTestCase() │
  │                     ├─ generateId()       │
  │                     └─ addCustomTestCase()│
  │                     │                     │
  │                     └──────────────────→ save to JSON
  │                     │                     │
  │  ←─── 返回结果 ─────┤                     │
  │                     │                     │
  │  获取测试用例         │                     │
  ├──────────────────→ GET /api/test-cases   │
  │                     │                     │
  │                     ├─ loadCustomCases()  │
  │                     ├─ mergeTestCases()   │
  │                     │   (auto + custom)   │
  │                     │                     │
  │  ←─── 合并结果 ─────┤                     │
```

## 🎯 核心特性

### 1. 自动化测试生成
- ✅ 基于页面结构自动生成测试用例
- ✅ 覆盖多种测试场景
- ✅ 智能识别可测试元素

### 2. 自定义测试用例 🆕
- ✅ 手动创建测试用例
- ✅ 从模板快速创建
- ✅ 导入/导出 JSON 格式
- ✅ 智能合并策略

### 3. 浏览器自动化
- ✅ Playwright 驱动
- ✅ 支持多种浏览器
- ✅ 真实用户操作模拟
- ✅ 自动截图和录像

### 4. 报告生成
- ✅ 多格式报告 (HTML/JSON/Markdown)
- ✅ 详细的测试结果
- ✅ 统计分析
- ✅ 改进建议

## 🔧 技术栈

### 后端
- **Node.js** - 运行时环境
- **Express** - Web 服务器
- **Playwright** - 浏览器自动化
- **Axios** - HTTP 客户端
- **Cheerio** - HTML 解析
- **SQLite3** - 数据库
- **Multer** - 文件上传

### 前端
- **原生 JavaScript** - 无框架依赖
- **CSS3** - 现代化样式
- **CommonMark** - Markdown 渲染

### 工具
- **Jest** - 单元测试
- **ESLint** - 代码检查
- **Prettier** - 代码格式化

## 📊 项目指标

### 代码统计
- **总文件数**: 50+
- **核心代码**: ~5000 行
- **测试覆盖率**: 目标 80%+
- **文档**: 10+ 文档文件

### 功能统计
- **测试用例类型**: 7 种
- **测试模板**: 10+ 个
- **支持的操作**: 15+ 种
- **支持的断言**: 12+ 种

## 🚀 扩展性

### 插件化设计
- **Skills**: 可添加新的测试技能
- **Subagents**: 可添加新的执行代理
- **Templates**: 可扩展模板库

### 配置化
- **平台配置**: `config/platform.json`
- **MCP 配置**: `config/mcp.json`
- **Memory 配置**: `config/memory.json`
- **Runtime 配置**: `config/runtime.json`

## 📝 开发规范

### 代码风格
- 使用 2 空格缩进
- 使用单引号
- 语句末尾使用分号
- 遵循 ESLint 规则

### Git 提交规范
- `feat:` 新功能
- `fix:` 修复问题
- `docs:` 文档更新
- `style:` 代码格式调整
- `refactor:` 重构
- `test:` 测试相关
- `chore:` 构建/工具相关

### 文档要求
- 所有新功能必须有对应文档
- 代码注释使用中文
- API 接口需要文档说明

## 🔐 安全性

### 输入验证
- ✅ 测试用例格式验证
- ✅ JSON 格式验证
- ✅ URL 验证
- ✅ 路径验证

### 文件安全
- ✅ 限制文件上传类型
- ✅ 文件大小限制
- ✅ 路径遍历防护

## 🎓 学习资源

### 文档
- [自定义测试用例指南](CUSTOM_TEST_CASES_GUIDE.md)
- [测试用例示例](TEST_CASE_EXAMPLES.md)
- [Web测试指南](../WEB_TEST_GUIDE.md)
- [前端框架测试指南](../FRONTEND_FRAMEWORK_TESTING.md)

### 代码示例
- [demo/sample-website/](../demo/sample-website/) - 示例网站
- [skills/](../skills/) - Skills 实现示例
- [src/core/subagents/agents/](../src/core/subagents/agents/) - Agents 实现示例

## 📞 支持

- 查看 [CLAUDE.md](../CLAUDE.md) 了解 Claude Code 使用方法
- 查看 [README.md](../README.md) 了解项目概述
- 提交 Issue 报告问题或建议

---

**最后更新**: 2025-11-16
**版本**: 1.0.0
