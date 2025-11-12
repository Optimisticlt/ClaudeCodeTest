# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个 Claude Code 驱动的 AI 自动化测试平台，集成了 MCP、Skills、Subagents、Memory、Workspace Context、Runtime 和 UI Extension 等多个组件。项目使用中文作为主要沟通语言。

## 常用命令

### 开发命令
```bash
npm start              # 启动完整平台（包含演示）
npm run start:ui       # 仅启动 UI 服务器
npm run dev            # 开发模式（文件监听）
npm test               # 运行测试
npm run test:watch     # 监听模式运行测试
npm run test:coverage  # 生成测试覆盖率报告
npm run cli            # 运行 CLI 工具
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
  - **platform.js** - 平台主类
  - **mcp/** - MCP 组件（文件系统和数据库访问）
  - **skills/** - Skills 注册表
  - **subagents/** - Subagents 系统（测试执行、报告生成、结果分析）
  - **memory/** - Memory 存储系统
  - **workspace/** - Workspace Context 管理
  - **runtime/** - Runtime 调度器
- **skills/** - 技能定义（测试用例生成、数据生成、断言构建）
- **config/** - 配置文件（平台、MCP、Memory、Runtime）
- **ui/** - Web UI（前端界面、服务器）
- **bin/** - CLI 工具
- **data/** - 数据目录（测试用例、结果、报告、Memory）

### 技术栈
- **核心**: Node.js, Express
- **数据库**: SQLite3
- **测试**: Jest
- **代码质量**: ESLint, Prettier
- **架构模式**: MCP, Skills, Subagents, Memory, Runtime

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

### MCP (Model Context Protocol)
- **文件系统客户端**: 读写测试文件和报告
- **数据库客户端**: 存储测试历史和元数据
- **配置**: `config/mcp.json`

### Skills
- **test-case-generator**: 基于代码分析生成测试用例
- **test-data-generator**: 生成各种类型的测试数据
- **assertion-builder**: 智能构建测试断言
- **注册表**: `skills/registry.json`

### Subagents
- **test-executor**: 执行测试用例（支持单个、批量执行）
- **report-generator**: 生成 HTML/JSON/Markdown 格式报告
- **result-analyzer**: 分析测试结果，提供智能建议

### Memory
- 存储测试上下文和历史结果
- 支持索引和缓存
- 配置: `config/memory.json`

### Workspace Context
- 分析项目结构和代码
- 追踪依赖关系
- 上下文文件: `.claude/workspace-context.json`

### Runtime
- 任务队列管理
- 并发控制（默认 5）
- 重试机制（最多 3 次）
- 配置: `config/runtime.json`

### UI Extension
- Web 界面: http://localhost:3000
- 仪表板、测试管理、报告查看、配置设置

## 平台工作流程

1. **初始化**: 加载所有组件（MCP, Skills, Subagents, Memory, Workspace, Runtime）
2. **生成测试用例**: 使用 Skills 分析代码
3. **执行测试**: Subagent 通过 Runtime 调度执行
4. **生成报告**: 自动生成多格式报告
5. **分析结果**: 提供智能建议和优化方向
6. **存储**: Memory 系统持久化所有数据

## Claude Code 自定义命令

本项目配置了以下 slash commands：

- `/setup` - 设置开发环境
- `/test` - 运行测试并修复失败的测试
- `/lint` - 运行代码检查并自动修复问题

## 重要提示

- 主入口文件: `src/main.js`
- 平台清单: `ai-test-platform.manifest.json`
- 所有配置文件位于 `config/` 目录
- 数据文件会自动创建在 `data/` 目录
- UI 服务器默认端口: 3000
