@echo off
chcp 65001 >nul
echo ═══════════════════════════════════════════════
echo 🛑 停止 AI 自动化测试平台
echo ═══════════════════════════════════════════════
echo.

REM 查找占用 3000 端口的进程
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
    echo 找到占用端口 3000 的进程 PID: %%a
    taskkill /F /PID %%a
    if %ERRORLEVEL% EQU 0 (
        echo ✅ 进程已停止
    ) else (
        echo ❌ 停止进程失败
    )
)

REM 检查是否还有进程在运行
netstat -ano | findstr :3000 | findstr LISTENING >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    echo.
    echo ⚠️  端口 3000 仍被占用，可能需要手动停止
) else (
    echo.
    echo ✅ 平台已完全停止
)

echo.
pause
