# 多语言支持文档

## 概述

AI 自动化测试平台现在支持多种编程语言和测试框架，可以自动检测项目类型并使用相应的测试执行器。

## 支持的语言

### 1. JavaScript
- **测试框架**: Jest, Mocha
- **构建工具**: npm, yarn
- **默认框架**: Jest
- **文件扩展名**: `.js`

**示例配置文件**:
- `package.json` - 包含 Jest 或 Mocha 依赖
- `jest.config.js` - Jest 配置
- `.mocharc.json` - Mocha 配置

**运行测试**:
```bash
npm test
# 或
npx jest
npx mocha
```

---

### 2. TypeScript
- **测试框架**: Jest (with ts-jest), Mocha (with ts-node)
- **构建工具**: npm, yarn
- **默认框架**: Jest
- **文件扩展名**: `.ts`

**示例配置文件**:
- `package.json` - 包含 ts-jest 或 ts-node 依赖
- `tsconfig.json` - TypeScript 配置
- `jest.config.js` - Jest 配置

**运行测试**:
```bash
npx jest --preset=ts-jest
npx mocha --require ts-node/register
```

---

### 3. Python
- **测试框架**: pytest, unittest
- **构建工具**: pip, poetry
- **默认框架**: pytest
- **文件扩展名**: `.py`

**示例配置文件**:
- `requirements.txt` - pip 依赖
- `pyproject.toml` - Poetry 配置
- `pytest.ini` - pytest 配置
- `setup.py` - 包设置

**运行测试**:
```bash
pytest tests/ -v
python -m unittest discover -s tests -v
```

---

### 4. Java
- **测试框架**: JUnit, TestNG
- **构建工具**: Maven, Gradle
- **默认框架**: JUnit
- **文件扩展名**: `.java`

**示例配置文件**:
- `pom.xml` - Maven 配置
- `build.gradle` - Gradle 配置
- `testng.xml` - TestNG 配置

**运行测试**:
```bash
# Maven
mvn test

# Gradle
gradle test
```

---

### 5. Go
- **测试框架**: go test (内置)
- **构建工具**: go modules
- **默认框架**: go-test
- **文件扩展名**: `.go`

**示例配置文件**:
- `go.mod` - Go modules 配置
- `go.sum` - 依赖校验和

**运行测试**:
```bash
go test ./...
go test -v -cover
```

---

## 自动检测机制

平台会自动扫描项目目录，根据以下特征识别项目类型:

1. **配置文件检测**
   - 查找 `package.json`, `pom.xml`, `go.mod` 等
   - 识别依赖中的测试框架

2. **源代码统计**
   - 按文件扩展名统计代码文件数量
   - 确定主要编程语言

3. **测试框架识别**
   - 检测测试相关依赖
   - 识别测试配置文件

4. **构建工具判定**
   - 根据配置文件确定构建工具
   - 选择合适的命令执行器

## 使用方法

### 1. 自动检测和运行

```javascript
const ExecutorManager = require('./src/core/language/executor-manager');

const manager = new ExecutorManager({
  projectPath: '/path/to/project'
});

// 初始化并自动检测
await manager.initialize();

// 运行测试
const result = await manager.runTests('tests/');

console.log(result.parsed);
```

### 2. 手动指定语言

```javascript
const PythonExecutor = require('./src/core/language/executors/python-executor');

const executor = new PythonExecutor({
  framework: 'pytest'
});

const result = await executor.runTests('tests/');
```

### 3. 生成测试用例

```javascript
// 自动选择语言
const testCase = await manager.generateTestCase(sourceCode, {
  functionName: 'myFunction',
  testType: 'unit'
});

console.log(testCase.code);
```

## 测试结果格式

所有执行器返回统一的结果格式:

```javascript
{
  exitCode: 0,
  stdout: '...',
  stderr: '...',
  parsed: {
    total: 10,
    passed: 8,
    failed: 2,
    skipped: 0,
    errors: 0,
    duration: 1234,  // 毫秒
    passRate: '80.00%',
    tests: [
      {
        name: 'test_example',
        status: 'passed',
        duration: 123
      },
      // ...
    ]
  }
}
```

## 扩展新语言

要添加对新语言的支持，需要:

### 1. 创建执行器类

```javascript
// src/core/language/executors/new-language-executor.js
const BaseExecutor = require('./base-executor');

class NewLanguageExecutor extends BaseExecutor {
  constructor(config) {
    super(config);
    this.framework = config.framework || 'default';
  }

  async runTests(testPath) {
    const { command, args } = this.generateCommand({ testPath });
    const result = await this.execute(command, args);

    return {
      ...result,
      parsed: this.parseResults(result.stdout),
    };
  }

  generateCommand(options) {
    // 生成测试命令
    return {
      command: 'test-command',
      args: [/* ... */],
    };
  }

  parseResults(output) {
    // 解析测试输出
    return {
      total: 0,
      passed: 0,
      failed: 0,
      // ...
    };
  }

  async generateTestCase(code, options) {
    // 生成测试模板
    return {
      code: '// test code',
      framework: this.framework,
      language: 'new-language',
    };
  }
}

module.exports = NewLanguageExecutor;
```

### 2. 更新语言检测器

在 `src/core/language/detector.js` 中添加:

```javascript
async detectLanguages() {
  const languages = {};

  // 添加新语言检测
  const newLangFiles = await this.countFilesByExtension('.newext');
  if (newLangFiles > 0) {
    languages['new-language'] = newLangFiles;
  }

  return languages;
}
```

### 3. 更新执行器管理器

在 `src/core/language/executor-manager.js` 中添加:

```javascript
const NewLanguageExecutor = require('./executors/new-language-executor');

createExecutor(detection) {
  // ...

  case 'new-language':
    executor = new NewLanguageExecutor({
      framework: testFramework || 'default',
      language: 'new-language',
    });
    break;
}
```

### 4. 更新配置文件

在 `config/platform.config.json` 中添加:

```json
{
  "languages": {
    "supported": ["javascript", "typescript", "python", "java", "go", "new-language"],
    "frameworks": {
      "new-language": ["framework1", "framework2"]
    },
    "buildTools": {
      "new-language": ["tool1", "tool2"]
    },
    "defaultFrameworks": {
      "new-language": "framework1"
    }
  }
}
```

## 配置选项

### 全局配置

在 `config/platform.config.json` 中:

```json
{
  "languages": {
    "autoDetect": true,           // 自动检测项目语言
    "supported": [...],           // 支持的语言列表
    "frameworks": {...},          // 各语言的测试框架
    "buildTools": {...},          // 各语言的构建工具
    "defaultFrameworks": {...}    // 默认测试框架
  }
}
```

### 运行时配置

```javascript
const manager = new ExecutorManager({
  projectPath: '/path/to/project',  // 项目路径
  framework: 'pytest',              // 强制使用特定框架
  buildTool: 'poetry',              // 强制使用特定构建工具
});
```

## 常见问题

### 1. 检测到错误的语言

**问题**: 平台检测到的语言不正确。

**解决方案**: 手动指定语言和框架:

```javascript
const executor = new PythonExecutor({ framework: 'pytest' });
```

### 2. 测试命令失败

**问题**: 执行测试命令时失败。

**解决方案**:
- 确保安装了相应的测试框架
- 检查构建工具是否在 PATH 中
- 查看错误日志确定具体问题

### 3. 解析结果不正确

**问题**: 测试结果解析不准确。

**解决方案**:
- 检查测试框架输出格式
- 更新执行器的 `parseResults()` 方法
- 提交 Issue 报告问题

## 性能优化

### 1. 缓存检测结果

```javascript
// 检测结果会被缓存
const detection = await manager.initialize();
// 后续调用不会重新检测
```

### 2. 并行执行测试

```javascript
// 某些框架支持并行执行
const result = await executor.runTests('tests/', {
  parallel: true,
  maxWorkers: 4
});
```

### 3. 增量测试

```javascript
// 只运行修改过的测试
const result = await executor.runTests('tests/', {
  onlyChanged: true,
  since: 'HEAD~1'
});
```

## 最佳实践

1. **使用自动检测**: 让平台自动识别项目类型
2. **统一项目结构**: 遵循标准的项目布局
3. **配置测试框架**: 使用配置文件管理测试选项
4. **编写清晰的测试**: 使用描述性的测试名称
5. **定期更新依赖**: 保持测试框架和工具最新

## 技术支持

如遇到问题或需要帮助:
- 查看 [API 文档](./api.md)
- 提交 [Issue](https://github.com/your-repo/issues)
- 参考 [示例项目](../examples/)

---

**最后更新**: 2025-11-12
**版本**: 1.0.0
