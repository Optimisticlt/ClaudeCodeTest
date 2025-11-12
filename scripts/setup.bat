@echo off
REM AI 自动化测试平台 - Windows 快速设置脚本

echo ======================================
echo AI 自动化测试平台 - 快速设置
echo ======================================
echo.

REM 检查 Node.js
echo 检查 Node.js 版本...
node -v >nul 2>&1
if errorlevel 1 (
    echo 错误: 未安装 Node.js
    echo 请访问 https://nodejs.org 下载并安装 Node.js ^(^>= 14.0.0^)
    exit /b 1
)

for /f "tokens=*" %%i in ('node -v') do set NODE_VERSION=%%i
echo [√] Node.js 版本: %NODE_VERSION%

REM 检查 npm
echo 检查 npm...
npm -v >nul 2>&1
if errorlevel 1 (
    echo 错误: 未安装 npm
    exit /b 1
)

for /f "tokens=*" %%i in ('npm -v') do set NPM_VERSION=%%i
echo [√] npm 版本: %NPM_VERSION%

REM 安装依赖
echo 安装依赖...
call npm install
if errorlevel 1 (
    echo 错误: 依赖安装失败
    exit /b 1
)
echo [√] 依赖安装完成

REM 创建 .env 文件
if not exist .env (
    echo 创建 .env 文件...
    copy .env.example .env >nul
    echo [√] .env 文件已创建
    echo [!] 请根据需要编辑 .env 文件
) else (
    echo [√] .env 文件已存在
)

REM 创建必要的目录
echo 创建数据目录...
if not exist data\test-cases mkdir data\test-cases
if not exist data\test-results mkdir data\test-results
if not exist data\reports mkdir data\reports
if not exist data\memory mkdir data\memory
if not exist logs mkdir logs
echo [√] 目录结构创建完成

REM 运行测试
echo 运行测试...
call npm test
if errorlevel 1 (
    echo [!] 警告: 部分测试失败，请检查
)

echo.
echo ======================================
echo 设置完成！
echo ======================================
echo.
echo 下一步：
echo   1. 编辑 .env 文件配置环境变量
echo   2. 运行 'npm start' 启动平台
echo   3. 访问 http://localhost:3000 查看 UI
echo.
echo 更多信息请查看 README.md
echo.

pause
