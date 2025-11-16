# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个 Claude Code 驱动的 **Web 黑盒自动化测试平台**，专注于 Web 应用的端到端自动化测试。

### 核心特性
- 🌐 **项目解析**: 支持 URL 或本地路径输入，自动爬取和分析网站
- 🔍 **智能识别**: 自动发现页面、表单、按钮、链接等可测试元素
- 📝 **测试生成**: 基于页面结构生成全面的测试用例（功能、验证、边界、响应式、可访问性）
- 🤖 **自动执行**: 使用 Playwright 驱动浏览器（Chrome/Edge/Firefox）模拟真实用户操作
- 📊 **详细报告**: 生成 HTML/JSON/Markdown 格式的测试报告和截图

项目使用中文作为主要沟通语言。

## 常用命令

### 开发命令
```bash
npm start              # 启动 Web 测试平台（http://localhost:3000）
npm run start:ui       # 仅启动 UI 服务器
npm run dev            # 开发模式（文件监听）
npm test               # 运行测试
npm run test:watch     # 监听模式运行测试
npm run test:coverage  # 生成测试覆盖率报告
npm run cli            # 运行 CLI 工具
npx playwright install # 安装浏览器驱动（首次使用必须）
```

### 代码质量
```bash
npm run lint           # 代码检查
npm run lint:fix       # 自动修复代码问题
npm run format         # 格式化代码
npm run format:check   # 检查代码格式
```

### 环境设置
```bash
npm install            # 安装依赖
```

## 代码架构

### 目录结构
- **src/core/** - 核心组件
  - **analyzer/** - Web 项目解析器
    - **web-project-analyzer.js** - URL/本地路径解析，页面爬取和元素识别
  - **subagents/agents/** - 自动化执行器
    - **browser-test-executor.js** - Playwright 浏览器自动化执行器
  - **mcp/** - MCP 组件（文件系统和数据库访问）
  - **memory/** - Memory 存储系统
  - **workspace/** - Workspace Context 管理
  - **runtime/** - Runtime 调度器
- **skills/** - 测试用例生成器
  - **web-test-case-generator.js** - Web 黑盒测试用例生成器
- **ui/** - Web UI（前端界面、服务器）
  - **index.html** - 主界面（项目输入、测试执行、报告查看）
  - **server.js** - Express 服务器（API 端点）
  - **app.js** - 前端逻辑
- **demo/** - 演示示例
  - **sample-website/** - 示例网站（用于测试）
- **data/** - 数据目录
  - **screenshots/** - 测试截图
  - **videos/** - 测试录像
  - **reports/** - 测试报告

### 技术栈
- **核心**: Node.js, Express
- **爬虫**: Axios, Cheerio
- **自动化**: Playwright（支持 Chromium/Firefox/WebKit）
- **数据库**: SQLite3
- **测试**: Jest
- **代码质量**: ESLint, Prettier

## 开发规范

### 语言和沟通
- 所有回复和文档使用中文
- 代码注释使用中文

### 代码风格
- 使用 2 空格缩进
- 使用单引号
- 语句末尾使用分号
- 遵循 ESLint 规则

### 测试要求
- 新功能需要编写对应的单元测试
- 测试文件放在 `tests/` 目录下
- 测试文件命名格式: `*.test.js`

### Git 提交规范
- feat: 新功能
- fix: 修复问题
- docs: 文档更新
- style: 代码格式调整
- refactor: 重构
- test: 测试相关
- chore: 构建/工具相关

## 核心组件说明

### Web 项目解析器 (WebProjectAnalyzer)
**文件**: `src/core/analyzer/web-project-analyzer.js`

功能：
- 支持 URL 和本地路径输入
- 自动爬取网站页面（深度优先，同域名限制）
- 使用 Cheerio 解析 HTML 结构
- 识别表单、按钮、链接、输入框等可测试元素
- 生成页面分析报告（页面数、元素统计）

配置选项：
- `maxDepth`: 最大爬取深度（默认 3）
- `maxPages`: 最大页面数（默认 50）
- `timeout`: 请求超时时间（默认 30000ms）

### 测试用例生成器 (WebTestCaseGenerator)
**文件**: `skills/web-test-case-generator.js`

生成的测试类型：
- **表单测试**: 正常提交、空值验证、格式验证（邮箱、数字）、边界值测试
- **按钮测试**: 单击、双击（防重复提交）
- **链接测试**: 导航功能、404 检测
- **导航测试**: 菜单可用性、前进后退
- **响应式测试**: 移动端、平板、桌面三种视口
- **可访问性测试**: 键盘导航、图片 alt 属性

测试用例结构：
```javascript
{
  id: 'test-id',
  type: 'form|interaction|navigation|responsive|accessibility',
  priority: 'high|medium|low',
  category: 'functional|validation|boundary|ui|a11y',
  description: '测试描述',
  steps: [...], // 操作步骤
  assertions: [...] // 断言
}
```

### 浏览器自动化执行器 (BrowserTestExecutor)
**文件**: `src/core/subagents/agents/browser-test-executor.js`

功能：
- 使用 Playwright 驱动浏览器
- 支持 Chromium (Chrome/Edge)、Firefox、WebKit (Safari)
- 支持无头模式和慢速模式
- 自动截图和录像
- 真实用户行为模拟（点击、输入、滚动、按键等）
- 详细的步骤和断言记录

支持的操作：
- navigate, click, dblclick, fill, select, check, uncheck
- hover, wait, scroll, back, forward, reload
- set-viewport, keyboard, type, screenshot

支持的断言：
- url-change, no-errors, validation-errors
- element-visible, navigation-success, no-404
- layout-ok, no-overflow, images-have-alt

### Web UI
**文件**: `ui/index.html`, `ui/server.js`, `ui/app.js`

界面功能：
- 项目地址输入（URL 或本地路径）
- 项目解析结果展示
- 测试用例生成
- 浏览器自动化测试执行
- 实时统计数据展示
- 测试报告查看
- 配置设置（浏览器类型、爬取参数等）

API 端点：
- `POST /api/analyze` - 解析项目
- `POST /api/generate-tests` - 生成测试用例
- `POST /api/run-tests` - 运行测试
- `GET /api/reports` - 获取报告列表

## 平台工作流程

1. **项目解析**: 用户输入 URL 或本地路径 → 解析器爬取页面 → 识别可测试元素
2. **生成测试**: 基于页面结构 → 生成全面测试用例 → 覆盖多种测试场景
3. **执行测试**: 启动 Playwright → 打开浏览器 → 执行测试步骤 → 验证断言
4. **生成报告**: 收集测试结果 → 生成报告 → 保存截图和视频
5. **查看结果**: 展示统计数据 → 查看详细报告 → 分析失败原因

## 使用示例

### 1. 测试本地项目
```
输入: E:\vsCodeSave\claudecodetest2\demo\sample-website
解析 → 生成测试 → 运行测试
```

### 2. 测试在线网站
```
输入: https://example.com
解析 → 生成测试 → 运行测试
```

详细使用指南请参考 `WEB_TEST_GUIDE.md`

## Claude Code 自定义命令

本项目配置了以下 slash commands：

- `/setup` - 设置开发环境
- `/test` - 运行测试并修复失败的测试
- `/lint` - 运行代码检查并自动修复问题

## 重要提示

- 主入口文件: `src/main.js`
- UI 服务器默认端口: 3000
- 首次使用前必须运行: `npx playwright install`
- 演示示例位于: `demo/sample-website/`
- 详细使用指南: `WEB_TEST_GUIDE.md`
- 所有测试数据保存在 `data/` 目录
  - 截图: `data/screenshots/`
  - 视频: `data/videos/`
  - 报告: `data/reports/`

## 快速开始

1. 安装依赖和浏览器驱动
```bash
npm install
npx playwright install
```

2. 启动平台
```bash
npm start
```

3. 打开浏览器访问 http://localhost:3000

4. 输入测试项目地址（URL 或本地路径）

5. 点击 "解析项目" → "生成测试用例" → "运行测试"

6. 查看测试结果和报告
