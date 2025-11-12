# 🤖 AI 自动化测试平台

> Claude Code 驱动的智能测试系统

一个完整的 AI 驱动的自动化测试平台，集成了 MCP、Skills、Subagents、Memory、Workspace Context、Runtime 和 UI Extension 等多个组件。

## ✨ 核心特性

- **🔌 MCP 集成** - 通过 MCP 访问外部文件系统和数据库
- **🎯 Skills 系统** - 封装测试用例生成、数据生成、断言构建等智能技能
- **🤖 Subagents** - 独立的智能代理执行测试、生成报告、分析结果
- **💾 Memory 系统** - 持久化存储测试上下文和历史结果
- **📁 Workspace Context** - 智能管理项目代码上下文
- **⚙️ Runtime 调度** - 任务队列和运行时调度控制
- **🎨 Web UI** - 直观的 Web 界面展示测试状态
- **🌍 多语言支持** - 支持 JavaScript、TypeScript、Python、Java、Go 等主流语言

## 📦 项目结构

```
ai-test-platform/
├── src/                          # 源代码目录
│   ├── core/                     # 核心组件
│   │   ├── platform.js           # 平台主类
│   │   ├── mcp/                  # MCP 组件
│   │   │   ├── manager.js        # MCP 管理器
│   │   │   ├── clients/          # MCP 客户端
│   │   │   │   ├── filesystem-client.js
│   │   │   │   └── database-client.js
│   │   ├── skills/               # Skills 系统
│   │   │   └── registry.js       # 技能注册表
│   │   ├── subagents/            # Subagents 系统
│   │   │   ├── manager.js        # 代理管理器
│   │   │   └── agents/           # 具体代理
│   │   │       ├── test-executor.js      # 测试执行代理
│   │   │       ├── report-generator.js   # 报告生成代理
│   │   │       └── result-analyzer.js    # 结果分析代理
│   │   ├── memory/               # Memory 系统
│   │   │   └── store.js          # 存储管理器
│   │   ├── workspace/            # Workspace Context
│   │   │   └── context.js        # 上下文管理器
│   │   ├── runtime/              # Runtime 系统
│   │   │   └── scheduler.js      # 任务调度器
│   │   └── language/             # 多语言支持
│   │       ├── detector.js       # 语言检测器
│   │       ├── executor-manager.js  # 执行器管理器
│   │       └── executors/        # 语言执行器
│   │           ├── base-executor.js
│   │           ├── python-executor.js
│   │           ├── java-executor.js
│   │           ├── typescript-executor.js
│   │           └── go-executor.js
│   ├── main.js                   # 主入口文件
│   └── index.js                  # 项目入口
├── skills/                       # 技能定义
│   ├── registry.json             # 技能注册表
│   ├── test-case-generator.js    # 测试用例生成器
│   ├── test-data-generator.js    # 测试数据生成器
│   └── assertion-builder.js      # 断言构建器
├── config/                       # 配置文件
│   ├── platform.config.json      # 平台配置
│   ├── mcp.json                  # MCP 配置
│   ├── memory.json               # Memory 配置
│   └── runtime.json              # Runtime 配置
├── ui/                           # Web UI
│   ├── index.html                # 主页面
│   ├── styles.css                # 样式
│   ├── app.js                    # 前端逻辑
│   └── server.js                 # UI 服务器
├── bin/                          # CLI 工具
│   └── cli.js                    # 命令行接口
├── data/                         # 数据目录
│   ├── test-cases/               # 测试用例
│   ├── test-results/             # 测试结果
│   ├── reports/                  # 测试报告
│   └── memory/                   # Memory 存储
├── .claude/                      # Claude Code 配置
│   ├── settings.json             # 设置
│   ├── commands/                 # 自定义命令
│   └── workspace-context.json    # 工作空间上下文
├── ai-test-platform.manifest.json # 平台清单
├── package.json                  # 项目配置
├── CLAUDE.md                     # Claude Code 指南
└── README.md                     # 项目说明
```

## 🚀 快速开始

### 环境要求

- Node.js >= 14.0.0
- npm 或 yarn

### 安装

```bash
# 克隆项目
git clone <repository-url>
cd ai-test-platform

# 安装依赖
npm install
```

### 运行

```bash
# 启动平台（包含演示）
npm start

# 仅启动 UI 服务器
npm run start:ui

# 开发模式（文件监听）
npm run dev
```

平台启动后，访问 http://localhost:3000 查看 Web 界面。

## 🌍 多语言支持

平台现已支持以下编程语言的自动测试：

| 语言 | 测试框架 | 构建工具 | 状态 |
|------|---------|---------|------|
| **JavaScript** | Jest, Mocha | npm, yarn | ✅ 完全支持 |
| **TypeScript** | Jest, Mocha | npm, yarn | ✅ 完全支持 |
| **Python** | pytest, unittest | pip, poetry | ✅ 完全支持 |
| **Java** | JUnit, TestNG | Maven, Gradle | ✅ 完全支持 |
| **Go** | go test | go modules | ✅ 完全支持 |

平台会自动检测项目语言并选择合适的测试执行器，无需手动配置！

详细文档请参考：[多语言支持文档](./docs/language-support.md)

## 📖 使用指南

### 命令行工具

```bash
# 启动平台
npm run cli start

# 生成测试用例
npm run cli generate -f ./src/utils/index.js -t unit

# 运行测试
npm run cli test

# 生成报告
npm run cli report -f html

# 查看状态
npm run cli status
```

### API 使用

```javascript
const AITestPlatform = require('./src/core/platform');

// 初始化平台
const platform = new AITestPlatform(config);
await platform.initialize();

// 生成测试用例
const testCases = await platform.generateTestCases({
  sourceCode: '...',
  type: 'unit'
});

// 执行测试
const results = await platform.executeTests(testCases.testCases);

// 生成报告
const reports = await platform.generateReport(results);

// 分析结果
const analysis = await platform.analyzeResults(results);
```

## 🎯 组件说明

### 1. MCP (Model Context Protocol)

提供对外部资源的访问能力：

- **文件系统 MCP** - 读写测试用例、结果和报告文件
- **数据库 MCP** - 存储测试历史和元数据

### 2. Skills

封装的测试技能：

- **test-case-generator** - 分析代码自动生成测试用例
- **test-data-generator** - 生成各种类型的测试数据
- **assertion-builder** - 智能构建测试断言

### 3. Subagents

独立的智能代理：

- **test-executor** - 执行测试用例
- **report-generator** - 生成多格式测试报告（HTML/JSON/Markdown）
- **result-analyzer** - 分析测试结果并提供建议

### 4. Memory

持久化存储系统：

- 存储测试上下文
- 保存测试历史
- 缓存机制
- 索引支持

### 5. Workspace Context

项目上下文管理：

- 分析项目结构
- 追踪代码变更
- 管理依赖关系

### 6. Runtime

运行时调度系统：

- 任务队列管理
- 并发控制
- 重试机制
- 性能监控

### 7. UI Extension

Web 界面：

- 仪表板展示
- 测试管理
- 报告查看
- 配置设置

## 📊 功能演示

平台启动后会自动运行演示流程：

1. ✅ 生成测试用例
2. ✅ 执行测试
3. ✅ 生成多格式报告
4. ✅ 智能分析并提供建议

## 🔧 配置说明

### 平台配置 (config/platform.config.json)

```json
{
  "execution": {
    "maxConcurrent": 5,
    "timeout": 300000,
    "retryAttempts": 3
  },
  "reporting": {
    "formats": ["html", "json", "markdown"],
    "autoGenerate": true
  }
}
```

### MCP 配置 (config/mcp.json)

定义 MCP 服务器配置和权限。

### Memory 配置 (config/memory.json)

配置存储策略、缓存和索引。

### Runtime 配置 (config/runtime.json)

配置调度器、任务队列和监控。

## 🛠️ 开发

```bash
# 代码检查
npm run lint

# 自动修复
npm run lint:fix

# 代码格式化
npm run format

# 运行测试
npm test

# 测试覆盖率
npm run test:coverage
```

## 📝 许可证

ISC

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

---

**注意**: 这是一个演示项目，展示了如何使用 Claude Code 的各个组件构建完整的 AI 驱动应用。
