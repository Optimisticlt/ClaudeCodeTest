# 🔧 配置指南

本文档说明如何配置 AI 自动化测试平台，包括登录认证、浏览器设置等。

## 📋 目录

- [快速开始](#快速开始)
- [配置项说明](#配置项说明)
- [登录认证配置](#登录认证配置)
- [配置示例](#配置示例)

---

## 🚀 快速开始

### 1. 创建配置文件

复制示例配置文件：

```bash
# Windows
copy config.example.json config.json

# Linux/Mac
cp config.example.json config.json
```

### 2. 编辑配置

使用文本编辑器打开 `config.json`，根据需要修改配置项。

### 3. 重启平台

修改配置后，重启平台使配置生效：

```bash
# 停止平台
stop.bat  # Windows
./stop.sh # Linux/Mac

# 启动平台
start.bat  # Windows
./start.sh # Linux/Mac
```

---

## ⚙️ 配置项说明

### 服务器配置 (server)

```json
{
  "server": {
    "port": 3000,        // Web 服务器端口
    "host": "localhost"  // 监听地址
  }
}
```

### 浏览器配置 (browser)

```json
{
  "browser": {
    "type": "chromium",     // 浏览器类型: chromium | firefox | webkit
    "headless": false,      // 是否无头模式（true=不显示浏览器）
    "slowMo": 500,          // 操作延迟（毫秒），方便观察
    "channel": null,        // 使用系统浏览器: chrome | msedge | null
    "viewport": {
      "width": 1280,        // 浏览器窗口宽度
      "height": 720         // 浏览器窗口高度
    }
  }
}
```

**浏览器类型说明：**
- `chromium`：Playwright 自带的 Chromium（推荐）
- `firefox`：Firefox 浏览器
- `webkit`：WebKit（Safari 引擎）

**Channel 说明：**
- `null`：使用 Playwright 的浏览器
- `"chrome"`：使用系统安装的 Chrome
- `"msedge"`：使用系统安装的 Edge

### 爬虫配置 (crawler)

```json
{
  "crawler": {
    "maxDepth": 3,              // 最大爬取深度
    "maxPages": 50,             // 最大页面数
    "timeout": 30000,           // 请求超时时间（毫秒）
    "followExternalLinks": false // 是否跟踪外部链接
  }
}
```

### 测试执行配置 (testExecution)

```json
{
  "testExecution": {
    "retryOnFailure": false,    // 失败后是否重试
    "maxRetries": 1,            // 最大重试次数
    "delayBetweenTests": 0,     // 测试之间的延迟（毫秒）
    "screenshotOnFailure": true, // 失败时截图
    "videoRecording": true      // 是否录制视频
  }
}
```

### 报告配置 (reporting)

```json
{
  "reporting": {
    "formats": ["html", "json", "markdown"], // 报告格式
    "outputDir": "data/reports",             // 报告输出目录
    "screenshotDir": "data/screenshots",     // 截图目录
    "videoDir": "data/videos"                // 视频目录
  }
}
```

---

## 🔐 登录认证配置

### 基本配置

```json
{
  "auth": {
    "enabled": true,                          // 启用认证
    "username": "your_username",              // 用户名
    "password": "your_password",              // 密码
    "loginUrl": "https://example.com/login",  // 登录页面 URL
    "usernameSelector": "#username",          // 用户名输入框选择器
    "passwordSelector": "#password",          // 密码输入框选择器
    "submitSelector": "button[type='submit']", // 提交按钮选择器
    "successIndicator": {
      "type": "url",                          // 成功标识类型
      "value": "/dashboard"                   // 成功标识值
    }
  }
}
```

### 选择器说明

**选择器类型**：
- ID 选择器：`#username`
- Class 选择器：`.login-input`
- 属性选择器：`input[name="username"]`
- CSS 选择器：`form > input:nth-child(1)`

**如何获取选择器**：
1. 打开浏览器开发者工具（F12）
2. 点击"选择元素"按钮（或按 Ctrl+Shift+C）
3. 点击目标元素
4. 在"Elements"标签中右键 → Copy → Copy selector

### 成功标识配置

#### 类型 1: URL 匹配 (推荐)

```json
{
  "successIndicator": {
    "type": "url",
    "value": "/dashboard"  // 登录成功后 URL 包含此字符串
  }
}
```

**适用场景**：登录成功后会跳转到特定页面

#### 类型 2: 元素匹配

```json
{
  "successIndicator": {
    "type": "element",
    "value": ".user-profile"  // 登录成功后出现的元素选择器
  }
}
```

**适用场景**：登录成功后页面出现特定元素（如用户头像、用户名）

#### 类型 3: 文本匹配

```json
{
  "successIndicator": {
    "type": "text",
    "value": "Welcome"  // 登录成功后页面包含此文本
  }
}
```

**适用场景**：登录成功后页面显示特定文本

---

## 📚 配置示例

### 示例 1: 测试需要登录的网站

```json
{
  "server": {
    "port": 3000,
    "host": "localhost"
  },
  "browser": {
    "type": "chromium",
    "headless": false,
    "slowMo": 500
  },
  "auth": {
    "enabled": true,
    "username": "testuser@example.com",
    "password": "Test123456",
    "loginUrl": "https://app.example.com/login",
    "usernameSelector": "input[name='email']",
    "passwordSelector": "input[name='password']",
    "submitSelector": "button.login-btn",
    "successIndicator": {
      "type": "element",
      "value": ".dashboard-header"
    }
  }
}
```

### 示例 2: 无头模式快速测试

```json
{
  "browser": {
    "type": "chromium",
    "headless": true,      // 无头模式，不显示浏览器
    "slowMo": 0            // 全速执行
  },
  "auth": {
    "enabled": false       // 不需要登录
  },
  "testExecution": {
    "retryOnFailure": true,
    "maxRetries": 2,
    "screenshotOnFailure": true,
    "videoRecording": false  // 不录制视频（节省时间）
  }
}
```

### 示例 3: GitHub 登录示例

```json
{
  "auth": {
    "enabled": true,
    "username": "your_github_username",
    "password": "your_github_password",
    "loginUrl": "https://github.com/login",
    "usernameSelector": "#login_field",
    "passwordSelector": "#password",
    "submitSelector": "input[type='submit']",
    "successIndicator": {
      "type": "url",
      "value": "github.com"  // 登录成功后 URL 变化
    }
  }
}
```

### 示例 4: 自定义表单登录

```json
{
  "auth": {
    "enabled": true,
    "username": "admin",
    "password": "admin123",
    "loginUrl": "http://localhost:8080/admin/login",
    "usernameSelector": "input[placeholder='请输入用户名']",
    "passwordSelector": "input[placeholder='请输入密码']",
    "submitSelector": "button.submit-btn",
    "successIndicator": {
      "type": "text",
      "value": "欢迎回来"  // 登录成功显示此文本
    }
  }
}
```

---

## ⚠️ 安全提示

1. **不要提交 config.json 到 Git**
   - `config.json` 已在 `.gitignore` 中，不会被提交
   - 只提交 `config.example.json` 示例文件

2. **保护敏感信息**
   - 不要在配置文件中使用生产环境的真实密码
   - 建议使用测试账号
   - 定期更换测试账号密码

3. **环境变量支持（计划中）**
   ```json
   {
     "auth": {
       "username": "${TEST_USERNAME}",  // 从环境变量读取
       "password": "${TEST_PASSWORD}"
     }
   }
   ```

---

## 🔍 调试技巧

### 查看登录过程

设置浏览器为可视化模式并减慢速度：

```json
{
  "browser": {
    "headless": false,
    "slowMo": 1000  // 每步操作延迟 1 秒
  }
}
```

### 检查选择器是否正确

1. 在浏览器控制台测试选择器：
   ```javascript
   document.querySelector('#username')  // 应该返回目标元素
   ```

2. 如果选择器无效，尝试其他方式：
   ```json
   // 方式 1: ID
   "#username"

   // 方式 2: Name 属性
   "input[name='username']"

   // 方式 3: Placeholder
   "input[placeholder='用户名']"

   // 方式 4: CSS 路径
   "form > div:nth-child(1) > input"
   ```

---

## 📞 获取帮助

如果配置遇到问题：

1. 查看服务器控制台输出
2. 检查登录步骤的截图（`data/screenshots/`）
3. 查看详细错误信息
4. 参考 [START_GUIDE.md](START_GUIDE.md) 启动指南

---

**祝您测试顺利！** 🎉
