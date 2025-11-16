#!/bin/bash

echo "═══════════════════════════════════════════════"
echo "🚀 AI 自动化测试平台 - 一键启动脚本"
echo "═══════════════════════════════════════════════"
echo ""

# 检查 Node.js 是否安装
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未检测到 Node.js"
    echo "   请先安装 Node.js: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js 版本:"
node --version
echo ""

# 检查是否在正确的目录
if [ ! -f "package.json" ]; then
    echo "❌ 错误: 当前目录不是项目根目录"
    echo "   请在项目根目录运行此脚本"
    exit 1
fi

echo "📦 检查依赖..."
if [ ! -d "node_modules" ]; then
    echo "   未找到 node_modules，开始安装依赖..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ 依赖安装失败"
        exit 1
    fi
else
    echo "   ✅ 依赖已安装"
fi
echo ""

echo "🌐 检查 Playwright 浏览器..."
if [ ! -d "$HOME/.cache/ms-playwright/chromium-"* ]; then
    echo "   未找到 Chromium，开始安装..."
    npx playwright install chromium
    if [ $? -ne 0 ]; then
        echo "❌ Playwright 浏览器安装失败"
        exit 1
    fi
else
    echo "   ✅ Chromium 已安装"
fi
echo ""

echo "🔧 检查端口占用..."
# 只停止占用 3000 端口的进程
if command -v lsof &> /dev/null; then
    PORT_PID=$(lsof -ti:3000 2>/dev/null)
    if [ ! -z "$PORT_PID" ]; then
        echo "   检测到端口 3000 被占用，停止进程 PID: $PORT_PID"
        kill -9 $PORT_PID 2>/dev/null || true
    fi
fi
sleep 1
echo ""

echo "═══════════════════════════════════════════════"
echo "✨ 启动平台..."
echo "═══════════════════════════════════════════════"
echo ""
echo "💡 提示:"
echo "   - Web 界面: http://localhost:3000"
echo "   - 按 Ctrl+C 停止服务器"
echo "   - 浏览器将以可视化模式运行（可以看到操作过程）"
echo ""
echo "═══════════════════════════════════════════════"
echo ""

# 启动服务器
npm start

# 如果启动失败
if [ $? -ne 0 ]; then
    echo ""
    echo "❌ 启动失败，请检查错误信息"
    exit 1
fi
