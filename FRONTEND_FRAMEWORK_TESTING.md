# 前端框架项目测试指南

## 🎯 支持的前端框架

本测试平台支持所有主流前端框架：

- ✅ React (CRA, Vite, Next.js)
- ✅ Vue (Vue CLI, Vite, Nuxt.js)
- ✅ Angular
- ✅ Svelte (SvelteKit)
- ✅ Solid.js
- ✅ 其他任何前端框架

## 📝 测试方法

### 方法 1：测试开发服务器（最简单）

**推荐用于开发和调试**

```bash
# 启动你的开发服务器
npm run dev
# 或
npm start

# 在测试平台输入开发服务器地址
http://localhost:3000
http://localhost:5173
http://localhost:8080
# （根据你的实际端口）
```

#### 各框架的默认端口

| 框架 | 命令 | 默认端口 |
|------|------|---------|
| Create React App | `npm start` | 3000 |
| Vite (React/Vue) | `npm run dev` | 5173 |
| Next.js | `npm run dev` | 3000 |
| Vue CLI | `npm run serve` | 8080 |
| Angular | `ng serve` | 4200 |
| Nuxt.js | `npm run dev` | 3000 |
| SvelteKit | `npm run dev` | 5173 |

### 方法 2：测试构建产物

**推荐用于生产环境测试**

```bash
# 1. 构建项目
npm run build

# 2. 找到构建输出目录并在测试平台输入路径
```

#### 各框架的构建输出目录

| 框架/工具 | 构建命令 | 输出目录 |
|----------|---------|---------|
| Create React App | `npm run build` | `build/` |
| Vite | `npm run build` | `dist/` |
| Next.js (静态导出) | `npm run build && npm run export` | `out/` |
| Vue CLI | `npm run build` | `dist/` |
| Angular | `ng build` | `dist/项目名/` |
| Nuxt.js (静态) | `npm run generate` | `dist/` |
| SvelteKit (静态) | `npm run build` | `build/` |

## 🔧 SPA (单页应用) 特殊配置

### 什么是 SPA？

大多数前端框架构建的是 SPA（Single Page Application）：
- 只有一个 `index.html`
- 路由由前端 JavaScript 控制
- 内容通过 AJAX/Fetch 动态加载

### SPA 测试注意事项

#### 1. 需要等待 JavaScript 加载

SPA 的内容是动态渲染的，需要增加等待时间：

**在 web-project-analyzer.js 中调整**：

```javascript
// 如果是本地文件测试 SPA，可能需要启动本地服务器
// 因为 file:// 协议可能无法正确加载 JavaScript
```

**最佳实践：使用开发服务器而非本地文件**

❌ 不推荐：
```
输入: E:\my-react-app\build
问题: file:// 协议可能导致跨域问题，JavaScript 无法正确加载
```

✅ 推荐：
```bash
# 使用 serve 启动静态服务器
npx serve build -p 3000

# 然后在测试平台输入：
http://localhost:3000
```

#### 2. 动态路由测试

SPA 的路由是前端控制的，平台可能无法自动发现所有路由。

**解决方案**：

你可以手动为每个路由创建测试：

```javascript
// 在测试平台中，可以输入具体的路由
http://localhost:3000/about
http://localhost:3000/products
http://localhost:3000/contact
```

## 📚 实战示例

### 示例 1：测试 React (Vite) 项目

```bash
# 项目结构
my-react-app/
├── src/
│   ├── App.jsx
│   ├── components/
│   └── pages/
├── public/
├── package.json
└── vite.config.js

# 步骤 1: 启动开发服务器
cd my-react-app
npm run dev

# 控制台输出：
#   ➜  Local:   http://localhost:5173/

# 步骤 2: 在测试平台输入
http://localhost:5173

# 步骤 3: 点击"解析项目" → "生成测试用例" → "运行测试"
```

### 示例 2：测试 Vue 3 项目

```bash
# 项目结构
my-vue-app/
├── src/
│   ├── App.vue
│   ├── components/
│   ├── views/
│   └── router/
├── public/
└── package.json

# 方式 1: 测试开发服务器
npm run dev
# 输入: http://localhost:5173

# 方式 2: 测试构建产物
npm run build
# 输入: E:\my-vue-app\dist
# 注意：建议使用 npx serve dist 启动服务器后测试
```

### 示例 3：测试 Next.js 项目

```bash
# Next.js 是 SSR/SSG 框架，完美支持

# 开发模式
npm run dev
# 输入: http://localhost:3000

# 或生产模式
npm run build
npm run start
# 输入: http://localhost:3000

# 或静态导出
npm run build
npm run export
# 使用 npx serve out
# 输入: http://localhost:3000
```

### 示例 4：测试 Angular 项目

```bash
# 开发模式
ng serve
# 输入: http://localhost:4200

# 或构建后测试
ng build
# 使用 npx serve dist/项目名
# 输入: http://localhost:3000
```

## ⚙️ 常见问题和解决方案

### 问题 1：本地文件路径测试 SPA 失败

**原因**：浏览器的同源策略限制了 `file://` 协议加载 JavaScript。

**解决方案**：

```bash
# 不要直接测试构建目录
❌ E:\my-app\dist

# 而是启动本地服务器
✅ npx serve dist -p 3000
# 然后输入: http://localhost:3000
```

### 问题 2：动态内容未加载完成

**原因**：SPA 需要时间加载和渲染。

**解决方案**：

在平台"设置"中增加等待时间（未来功能），或手动修改代码：

```javascript
// 在 browser-test-executor.js 中
async executeStep(step, testCase) {
  // ...
  case 'navigate':
    await this.page.goto(step.url, {
      waitUntil: 'networkidle'  // 等待网络空闲
    });
    // 额外等待 SPA 渲染
    await this.page.waitForTimeout(2000);
    break;
}
```

### 问题 3：测试平台只发现一个页面（index.html）

**原因**：SPA 只有一个 HTML 文件，路由是前端控制的。

**解决方案**：

方式 1：测试开发服务器，平台会尝试发现链接

方式 2：手动测试每个路由

```javascript
// 在平台中多次测试不同路由
http://localhost:3000/
http://localhost:3000/about
http://localhost:3000/products
http://localhost:3000/contact
```

### 问题 4：API 数据未加载

**原因**：SPA 通过 API 获取数据，本地测试时 API 可能不可用。

**解决方案**：

1. 确保 API 服务器在运行
2. 配置代理（在框架配置中）
3. 使用 Mock 数据

```javascript
// vite.config.js
export default {
  server: {
    proxy: {
      '/api': 'http://localhost:8080'
    }
  }
}
```

## 🎨 优化建议

### 1. 使用开发服务器（最佳实践）

```bash
# React/Vue/Svelte (Vite)
npm run dev

# Next.js/Nuxt.js
npm run dev

# Angular
ng serve

# 然后测试 localhost 地址
```

### 2. 测试构建产物时使用 serve

```bash
# 安装 serve (全局或临时)
npm install -g serve
# 或
npx serve

# 启动服务器
serve dist -p 3000
# 或
npx serve build -p 3000

# 然后测试
http://localhost:3000
```

### 3. 配置等待和重试

对于 SPA，建议在"设置"中：
- 增加"请求超时"时间
- 使用"慢速模式"观察渲染过程（调试时）

### 4. 测试静态导出版本

对于支持静态导出的框架（Next.js, Nuxt.js）：

```bash
# Next.js
next build
next export

# Nuxt.js
nuxt generate

# 生成的静态文件可以直接测试
```

## 🚀 快速检查清单

测试前端框架项目前，确认：

- [ ] 开发服务器是否正常运行？
- [ ] 能在浏览器中正常访问吗？
- [ ] 页面内容是否完整加载？
- [ ] 是否有需要登录的页面？（需要先登录）
- [ ] API 接口是否正常？（如果有）
- [ ] 如果测试构建产物，是否使用了静态服务器而非 file:// ？

## 💡 推荐工作流

### 开发阶段

```bash
npm run dev
# 使用 http://localhost:xxxx 进行测试
# 优点：热更新、快速迭代
```

### 生产验证

```bash
npm run build
npx serve dist -p 3000
# 使用 http://localhost:3000 进行测试
# 优点：接近生产环境
```

## 📞 需要帮助？

如果你的前端项目测试遇到问题，提供以下信息：

1. 使用的框架和版本（如 React 18, Vue 3）
2. 使用的构建工具（Vite, Webpack, etc.）
3. 测试方式（开发服务器 or 构建产物）
4. 遇到的具体错误

---

**总结**：前端框架项目完全可以测试！推荐使用开发服务器方式，最简单高效。
