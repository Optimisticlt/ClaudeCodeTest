#!/bin/bash

# AI 自动化测试平台 - 快速设置脚本

set -e

echo "======================================"
echo "AI 自动化测试平台 - 快速设置"
echo "======================================"
echo ""

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# 检查 Node.js 版本
echo -e "${YELLOW}检查 Node.js 版本...${NC}"
NODE_VERSION=$(node -v 2>/dev/null || echo "not installed")

if [ "$NODE_VERSION" == "not installed" ]; then
    echo -e "${RED}错误: 未安装 Node.js${NC}"
    echo "请访问 https://nodejs.org 下载并安装 Node.js (>= 14.0.0)"
    exit 1
fi

echo -e "${GREEN}✓ Node.js 版本: $NODE_VERSION${NC}"

# 检查 npm
echo -e "${YELLOW}检查 npm...${NC}"
NPM_VERSION=$(npm -v 2>/dev/null || echo "not installed")

if [ "$NPM_VERSION" == "not installed" ]; then
    echo -e "${RED}错误: 未安装 npm${NC}"
    exit 1
fi

echo -e "${GREEN}✓ npm 版本: $NPM_VERSION${NC}"

# 安装依赖
echo -e "${YELLOW}安装依赖...${NC}"
npm install

echo -e "${GREEN}✓ 依赖安装完成${NC}"

# 创建 .env 文件
if [ ! -f .env ]; then
    echo -e "${YELLOW}创建 .env 文件...${NC}"
    cp .env.example .env
    echo -e "${GREEN}✓ .env 文件已创建${NC}"
    echo -e "${YELLOW}  请根据需要编辑 .env 文件${NC}"
else
    echo -e "${GREEN}✓ .env 文件已存在${NC}"
fi

# 创建必要的目录
echo -e "${YELLOW}创建数据目录...${NC}"
mkdir -p data/test-cases
mkdir -p data/test-results
mkdir -p data/reports
mkdir -p data/memory
mkdir -p logs

echo -e "${GREEN}✓ 目录结构创建完成${NC}"

# 运行测试
echo -e "${YELLOW}运行测试...${NC}"
npm test || echo -e "${YELLOW}  警告: 部分测试失败，请检查${NC}"

echo ""
echo -e "${GREEN}======================================"
echo "设置完成！"
echo "======================================${NC}"
echo ""
echo "下一步："
echo "  1. 编辑 .env 文件配置环境变量"
echo "  2. 运行 'npm start' 启动平台"
echo "  3. 访问 http://localhost:3000 查看 UI"
echo ""
echo "更多信息请查看 README.md"
echo ""
