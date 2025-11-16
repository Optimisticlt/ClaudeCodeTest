@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════
echo 🚀 AI 自动化测试平台 - 一键启动脚本
echo ═══════════════════════════════════════════════
echo.

REM 检查 Node.js 是否安装
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ❌ 错误: 未检测到 Node.js
    echo    请先安装 Node.js: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js 版本:
node --version
echo.

REM 检查是否在正确的目录
if not exist "package.json" (
    echo ❌ 错误: 当前目录不是项目根目录
    echo    请在项目根目录运行此脚本
    pause
    exit /b 1
)

echo 📦 检查依赖...
if not exist "node_modules" (
    echo    未找到 node_modules，开始安装依赖...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo ❌ 依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo    ✅ 依赖已安装
)
echo.

echo 🌐 检查 Playwright 浏览器...
if not exist "%USERPROFILE%\AppData\Local\ms-playwright\chromium-*" (
    echo    未找到 Chromium，开始安装...
    call npx playwright install chromium
    if %ERRORLEVEL% NEQ 0 (
        echo ❌ Playwright 浏览器安装失败
        pause
        exit /b 1
    )
) else (
    echo    ✅ Chromium 已安装
)
echo.

echo 🔧 检查端口占用...
REM 只停止占用 3000 端口的进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
    echo    检测到端口 3000 被占用，停止进程 PID: %%a
    taskkill /F /PID %%a >nul 2>nul
)
timeout /t 1 /nobreak >nul
echo.

echo ═══════════════════════════════════════════════
echo ✨ 启动平台...
echo ═══════════════════════════════════════════════
echo.
echo 💡 提示:
echo    - Web 界面: http://localhost:3000
echo    - 按 Ctrl+C 停止服务器
echo    - 浏览器将以可视化模式运行（可以看到操作过程）
echo.
echo ═══════════════════════════════════════════════
echo.

REM 启动服务器
call npm start

REM 如果启动失败
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ❌ 启动失败，请检查错误信息
    pause
    exit /b 1
)
