# 快速开始指南

## 🎯 5分钟快速上手

本指南将帮助您在 5 分钟内开始使用 AI 自动化测试平台。

## 📋 前置要求

- Node.js >= 14.0.0
- npm 或 yarn
- 一个包含代码的项目

## 🚀 安装

```bash
# 1. 克隆项目
git clone <repository-url>
cd ai-test-platform

# 2. 安装依赖
npm install

# 3. 配置环境（可选）
cp .env.example .env
```

## 💡 快速演示

### 方式 1: 运行演示程序

最快的方式是运行我们准备好的演示：

```bash
# 启动完整平台演示
npm start

# 或者只看多语言支持演示
node examples/multi-language-demo.js
```

### 方式 2: 使用 Web UI

启动 Web 界面查看仪表板：

```bash
npm run start:ui
```

然后访问 http://localhost:3000

### 方式 3: API 编程使用

创建一个简单的脚本：

```javascript
// my-test.js
const ExecutorManager = require('./src/core/language/executor-manager');

async function runMyTests() {
  // 1. 创建管理器
  const manager = new ExecutorManager({
    projectPath: process.cwd()
  });

  // 2. 自动检测项目
  const detection = await manager.initialize();
  console.log('检测到:', detection.primary);

  // 3. 运行测试（如果需要）
  // const results = await manager.runTests('tests/');
  // console.log('结果:', results.parsed);
}

runMyTests();
```

## 📚 基本用法

### 1. 语言检测

平台会自动检测您的项目语言：

```javascript
const { detector } = require('./src/core/language/detector');

const detector = new LanguageDetector('/path/to/project');
const result = await detector.detect();

console.log(result);
// {
//   primary: 'javascript',
//   testFramework: 'jest',
//   buildTool: 'npm',
//   languages: { javascript: 25, python: 3 }
// }
```

### 2. 运行测试

```javascript
const manager = new ExecutorManager({ projectPath: './my-project' });
await manager.initialize();

// 运行测试
const results = await manager.runTests('tests/');

console.log(`通过: ${results.parsed.passed}`);
console.log(`失败: ${results.parsed.failed}`);
console.log(`通过率: ${results.parsed.passRate}`);
```

### 3. 生成测试模板

```javascript
const testCase = await manager.generateTestCase('', {
  functionName: 'myFunction',
  testType: 'unit'
});

console.log(testCase.code); // 生成的测试代码
```

## 🌍 支持的语言

| 语言 | 框架 | 状态 |
|------|------|------|
| JavaScript | Jest, Mocha | ✅ |
| TypeScript | Jest, Mocha | ✅ |
| Python | pytest, unittest | ✅ |
| Java | JUnit, TestNG | ✅ |
| Go | go test | ✅ |

## 📖 实际项目示例

### JavaScript 项目

```bash
cd my-javascript-project
npm install <ai-test-platform>

# 在项目根目录运行
node -e "
const manager = require('ai-test-platform').ExecutorManager;
const m = new manager({ projectPath: '.' });
m.initialize().then(r => console.log('检测到:', r));
"
```

### Python 项目

```bash
cd my-python-project

# 创建检测脚本
cat > detect.js << 'EOF'
const { ExecutorManager } = require('ai-test-platform');

async function main() {
  const manager = new ExecutorManager({ projectPath: '.' });
  const info = await manager.initialize();
  console.log('项目类型:', info.primary);
  console.log('测试框架:', info.testFramework);
}

main();
EOF

node detect.js
```

### Java 项目

对于 Java 项目，平台会自动检测 Maven 或 Gradle：

```javascript
const manager = new ExecutorManager({ projectPath: './my-java-app' });
await manager.initialize();

// 会自动选择 JavaExecutor 并配置 Maven/Gradle
const results = await manager.runTests('src/test/java');
```

## ⚙️ 配置

### 基本配置

编辑 `config/platform.config.json`:

```json
{
  "languages": {
    "autoDetect": true,
    "defaultFrameworks": {
      "javascript": "jest",
      "python": "pytest",
      "java": "junit"
    }
  }
}
```

### 环境变量

创建 `.env` 文件：

```bash
# 平台模式
NODE_ENV=development

# 日志级别
LOG_LEVEL=info

# UI 端口
UI_PORT=3000
```

## 🔧 常见问题

### Q: 检测失败怎么办？

A: 确保项目目录中有配置文件（如 package.json, pom.xml 等）

```javascript
// 手动指定语言
const manager = new ExecutorManager({
  projectPath: '.',
  framework: 'jest'  // 强制使用 jest
});
```

### Q: 如何运行特定的测试文件？

A: 指定测试路径：

```javascript
await manager.runTests('tests/specific-test.js');
```

### Q: 如何添加自定义执行器？

A: 扩展 BaseExecutor 类：

```javascript
const BaseExecutor = require('./src/core/language/executors/base-executor');

class MyExecutor extends BaseExecutor {
  generateCommand(options) {
    return {
      command: 'my-test-runner',
      args: [options.testPath]
    };
  }

  parseResults(output) {
    // 解析测试输出
    return {
      total: 10,
      passed: 8,
      failed: 2,
      // ...
    };
  }
}

// 注册自定义执行器
manager.addExecutor('my-language', new MyExecutor({}));
```

## 📊 查看测试结果

测试完成后，您可以：

1. **查看控制台输出**
   ```javascript
   const results = await manager.runTests('tests/');
   console.log(results.parsed);
   ```

2. **生成 HTML 报告**
   ```javascript
   const platform = require('./src/core/platform');
   await platform.generateReport(results);
   // 报告保存在 data/reports/
   ```

3. **访问 Web UI**
   ```bash
   npm run start:ui
   # 访问 http://localhost:3000
   ```

## 🎓 下一步

现在您已经掌握了基础用法，可以：

1. 📖 阅读 [多语言支持文档](./language-support.md)
2. 🧪 查看 [测试覆盖率报告](./test-coverage-report.md)
3. 💻 探索 [示例代码](../examples/)
4. 📝 查看 [API 文档](./api.md)

## 💬 获取帮助

- 📖 查看完整文档: `./docs/`
- 💡 运行示例: `node examples/multi-language-demo.js`
- 🐛 报告问题: [GitHub Issues](https://github.com/your-repo/issues)
- 💬 讨论交流: [Discussions](https://github.com/your-repo/discussions)

## 🎉 完成！

您已经成功开始使用 AI 自动化测试平台。开始探索吧！

---

**提示**: 如果遇到问题，首先查看 [常见问题](#-常见问题) 部分。
