@echo off
chcp 65001 >nul
title AI 自动化测试平台
color 0A

echo.
echo    ╔═══════════════════════════════════════════╗
echo    ║   🤖 AI 自动化测试平台 - 快速启动        ║
echo    ╚═══════════════════════════════════════════╝
echo.

REM 只停止占用 3000 端口的进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
    taskkill /F /PID %%a >nul 2>nul
)
timeout /t 1 /nobreak >nul

REM 启动平台
npm start

pause
