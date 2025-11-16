# 🚀 启动指南

本文档详细说明如何启动 AI 自动化测试平台。

## 📋 目录

- [快速启动](#快速启动)
- [启动脚本说明](#启动脚本说明)
- [手动启动](#手动启动)
- [常见问题](#常见问题)
- [配置说明](#配置说明)

---

## 🎯 快速启动

### Windows 用户

#### 选项 1: 完整启动（推荐新用户）

双击运行 `start.bat` 文件，脚本会：
1. 检查 Node.js 是否已安装
2. 检查并安装项目依赖
3. 检查并安装 Playwright 浏览器
4. 停止已运行的实例
5. 启动平台

#### 选项 2: 快速启动（推荐熟练用户）

双击运行 `快速启动.bat` 文件，跳过环境检查直接启动。

**适用场景**：已完成首次安装，只是重启平台

### Linux/Mac 用户

```bash
# 首次使用：添加执行权限
chmod +x start.sh

# 启动平台
./start.sh
```

---

## 📜 启动脚本说明

### start.bat / start.sh（完整启动）

**功能**：
- ✅ 环境检查（Node.js 版本）
- ✅ 依赖检查和安装
- ✅ Playwright 浏览器检查和安装
- ✅ 停止已运行的实例
- ✅ 启动平台

**输出示例**：
```
═══════════════════════════════════════════════
🚀 AI 自动化测试平台 - 一键启动脚本
═══════════════════════════════════════════════

✅ Node.js 版本:
v16.14.0

📦 检查依赖...
   ✅ 依赖已安装

🌐 检查 Playwright 浏览器...
   ✅ Chromium 已安装

🔧 停止已运行的实例...

═══════════════════════════════════════════════
✨ 启动平台...
═══════════════════════════════════════════════

💡 提示:
   - Web 界面: http://localhost:3000
   - 按 Ctrl+C 停止服务器
   - 浏览器将以可视化模式运行（可以看到操作过程）

═══════════════════════════════════════════════
```

### 快速启动.bat（快速启动）

**功能**：
- 停止已运行的实例
- 直接启动平台（跳过所有检查）

**适用场景**：
- 环境已配置完成
- 只是重启服务器
- 需要快速启动

---

## 🔧 手动启动

如果您喜欢手动控制启动过程：

### 1. 基础启动

```bash
# 启动完整平台（包含演示）
npm start
```

### 2. 仅启动 UI 服务器

```bash
# 不运行自动演示
npm run start:ui
```

### 3. 开发模式

```bash
# 文件监听模式
npm run dev
```

### 4. 后台运行

**Windows (PowerShell):**
```powershell
Start-Process -NoNewWindow npm "start"
```

**Linux/Mac:**
```bash
nohup npm start > output.log 2>&1 &
```

---

## ❓ 常见问题

### 1. 提示 "Node.js 未安装"

**解决方案**：
1. 访问 https://nodejs.org/
2. 下载并安装 LTS 版本（推荐 v16+）
3. 安装后重新运行启动脚本

**验证安装**：
```bash
node --version
npm --version
```

### 2. 端口 3000 被占用

**错误信息**：
```
Error: listen EADDRINUSE: address already in use :::3000
```

**解决方案 1 - 停止占用进程**：

**Windows:**
```bash
# 查找占用端口的进程
netstat -ano | findstr :3000

# 停止进程（PID 替换为实际值）
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
# 查找并停止占用端口的进程
lsof -ti:3000 | xargs kill -9
```

**解决方案 2 - 修改端口**：

编辑 `ui/server.js`，修改端口号：
```javascript
const PORT = 3001; // 改为其他端口
```

### 3. Playwright 浏览器安装失败

**症状**：
- 测试执行时卡住
- 提示 "Executable doesn't exist"

**解决方案**：

```bash
# 重新安装 Chromium
npx playwright install chromium

# 或安装所有浏览器
npx playwright install
```

**如果网络问题**，设置国内镜像：
```bash
# Windows (PowerShell)
$env:PLAYWRIGHT_DOWNLOAD_HOST="https://npmmirror.com/mirrors/playwright"
npx playwright install chromium

# Linux/Mac (bash/zsh)
export PLAYWRIGHT_DOWNLOAD_HOST="https://npmmirror.com/mirrors/playwright"
npx playwright install chromium
```

### 4. 依赖安装失败

**解决方案**：

```bash
# 清理 node_modules 和缓存
rm -rf node_modules package-lock.json
npm cache clean --force

# 重新安装
npm install
```

**使用国内镜像**（可选）：
```bash
npm config set registry https://registry.npmmirror.com
npm install
```

### 5. 浏览器不显示（无头模式）

如果您想看到浏览器自动操作：

编辑 `ui/server.js` 第 172-176 行：
```javascript
const executor = new BrowserTestExecutor({
  headless: false,      // 显示浏览器窗口
  slowMo: 500,          // 每个操作延迟 500ms
  channel: 'chrome',    // 使用系统 Chrome
});
```

重启服务器后，执行测试时会显示浏览器窗口。

### 6. 测试执行卡住

**可能原因**：
- Playwright 浏览器未安装
- 系统资源不足
- 网络问题

**调试步骤**：
1. 检查服务器控制台输出
2. 按 F12 打开浏览器开发者工具，查看控制台错误
3. 确认 Chromium 已安装：
   ```bash
   npx playwright list-files chromium
   ```

---

## ⚙️ 配置说明

### 浏览器配置

修改 `ui/server.js` 中的浏览器配置：

```javascript
const executor = new BrowserTestExecutor({
  headless: false,           // true=无头模式, false=显示浏览器
  slowMo: 500,               // 操作延迟（毫秒），0=全速
  channel: 'chrome',         // 'chrome', 'msedge', null=Chromium
  browserType: 'chromium',   // 'chromium', 'firefox', 'webkit'
  screenshotDir: 'data/screenshots',
  videoDir: 'data/videos',
});
```

### Web 项目解析配置

修改测试生成器配置（在 Web UI 的"设置"标签页）：

- **最大爬取深度**：控制爬取网站的层级（默认 3）
- **最大页面数**：限制爬取的页面总数（默认 50）
- **请求超时**：单个页面的加载超时时间（默认 30000ms）
- **浏览器类型**：选择使用的浏览器（Chromium/Firefox/WebKit）

### 端口配置

修改 `ui/server.js` 第 223 行：
```javascript
const PORT = process.env.PORT || 3000;
```

或通过环境变量：
```bash
PORT=8080 npm start
```

---

## 🎉 成功启动后

访问 **http://localhost:3000** 查看 Web 界面。

### 使用流程：

1. **切换到"测试管理"标签页**
2. **输入测试 URL**（如 `https://www.baidu.com`）
3. **点击"🔍 解析项目"**
4. **点击"📝 生成测试用例"**
5. **切换到"测试用例"标签页**查看生成的测试用例
6. **回到"测试管理"标签页，点击"▶️ 运行测试"**
7. **查看实时进度条**
8. **切换到"测试报告"标签页**查看测试结果

---

## 📚 更多文档

- [项目架构说明](docs/PROJECT_ARCHITECTURE.md)
- [Web 测试使用指南](WEB_TEST_GUIDE.md)
- [自定义测试用例指南](docs/CUSTOM_TEST_CASES_GUIDE.md)
- [开发者指南](docs/DEVELOPER_GUIDE.md)

---

## 💬 获取帮助

如果遇到问题：

1. 查看本文档的"常见问题"部分
2. 查看服务器控制台输出
3. 查看浏览器开发者工具（F12）控制台
4. 检查 `data/reports/` 目录下的测试报告

---

**祝您使用愉快！** 🎊
