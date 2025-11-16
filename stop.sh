#!/bin/bash

echo "═══════════════════════════════════════════════"
echo "🛑 停止 AI 自动化测试平台"
echo "═══════════════════════════════════════════════"
echo ""

# 查找占用 3000 端口的进程
if command -v lsof &> /dev/null; then
    PORT_PID=$(lsof -ti:3000 2>/dev/null)
    if [ ! -z "$PORT_PID" ]; then
        echo "找到占用端口 3000 的进程 PID: $PORT_PID"
        kill -9 $PORT_PID 2>/dev/null
        if [ $? -eq 0 ]; then
            echo "✅ 进程已停止"
        else
            echo "❌ 停止进程失败"
        fi
    else
        echo "ℹ️  没有进程占用端口 3000"
    fi
else
    echo "⚠️  lsof 命令不可用，尝试使用其他方法..."
    # 备选方案：使用 netstat 或 ss
    if command -v netstat &> /dev/null; then
        PORT_PID=$(netstat -tlnp 2>/dev/null | grep :3000 | awk '{print $7}' | cut -d'/' -f1)
        if [ ! -z "$PORT_PID" ]; then
            echo "找到占用端口 3000 的进程 PID: $PORT_PID"
            kill -9 $PORT_PID 2>/dev/null
        fi
    fi
fi

# 检查是否还有进程在运行
sleep 1
if command -v lsof &> /dev/null; then
    if lsof -ti:3000 &> /dev/null; then
        echo ""
        echo "⚠️  端口 3000 仍被占用，可能需要手动停止"
    else
        echo ""
        echo "✅ 平台已完全停止"
    fi
fi

echo ""
