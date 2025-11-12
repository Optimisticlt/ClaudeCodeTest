#!/usr/bin/env node

/**
 * AI 测试平台 CLI
 */

const { program } = require('commander');
const { main, loadConfig } = require('../src/index');
const AITestPlatform = require('../src/core/platform');

program
  .name('ai-test-platform')
  .description('Claude Code 驱动的 AI 自动化测试平台')
  .version('1.0.0');

// 启动平台
program
  .command('start')
  .description('启动测试平台')
  .option('-p, --port <port>', '指定 UI 服务器端口', '3000')
  .action(async (options) => {
    await main();
  });

// 生成测试
program
  .command('generate')
  .description('生成测试用例')
  .option('-f, --file <file>', '源代码文件路径')
  .option('-t, --type <type>', '测试类型 (unit/integration/e2e)', 'unit')
  .action(async (options) => {
    try {
      const config = await loadConfig();
      const platform = new AITestPlatform(config);
      await platform.initialize();

      console.log('生成测试用例...');
      // 实现生成逻辑
      console.log('完成！');

      await platform.shutdown();
    } catch (error) {
      console.error('错误:', error.message);
      process.exit(1);
    }
  });

// 运行测试
program
  .command('test')
  .description('运行测试')
  .option('-p, --pattern <pattern>', '测试文件模式')
  .action(async (options) => {
    try {
      const config = await loadConfig();
      const platform = new AITestPlatform(config);
      await platform.initialize();

      console.log('运行测试...');
      // 实现测试逻辑
      console.log('完成！');

      await platform.shutdown();
    } catch (error) {
      console.error('错误:', error.message);
      process.exit(1);
    }
  });

// 生成报告
program
  .command('report')
  .description('生成测试报告')
  .option('-i, --input <file>', '测试结果文件')
  .option('-o, --output <dir>', '输出目录', 'data/reports')
  .option('-f, --format <format>', '报告格式 (html/json/markdown)', 'html')
  .action(async (options) => {
    try {
      console.log('生成报告...');
      // 实现报告生成逻辑
      console.log('完成！');
    } catch (error) {
      console.error('错误:', error.message);
      process.exit(1);
    }
  });

// 状态查询
program
  .command('status')
  .description('查看平台状态')
  .action(async () => {
    try {
      const config = await loadConfig();
      const platform = new AITestPlatform(config);
      await platform.initialize();

      const status = platform.getStatus();
      console.log('平台状态:', JSON.stringify(status, null, 2));

      await platform.shutdown();
    } catch (error) {
      console.error('错误:', error.message);
      process.exit(1);
    }
  });

program.parse();
