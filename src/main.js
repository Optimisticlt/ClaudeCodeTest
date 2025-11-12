/**
 * AI 自动化测试平台主入口
 */

const fs = require('fs').promises;
const path = require('path');
const AITestPlatform = require('./core/platform');
const UIServer = require('../ui/server');
const ConfigValidator = require('./utils/config-validator');

// 加载配置
async function loadConfig() {
  try {
    const configPath = path.join(__dirname, '..', 'config', 'platform.config.json');
    const configData = await fs.readFile(configPath, 'utf-8');
    const config = JSON.parse(configData);

    // 验证配置
    ConfigValidator.validatePlatformConfig(config);

    return config;
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`配置文件不存在: ${error.path}`);
    }
    if (error instanceof SyntaxError) {
      throw new Error(`配置文件 JSON 格式错误: ${error.message}`);
    }
    throw error;
  }
}

// 主函数
async function main() {
  try {
    console.log('═══════════════════════════════════════════════');
    console.log('🤖 AI 自动化测试平台');
    console.log('    Claude Code 驱动的智能测试系统');
    console.log('═══════════════════════════════════════════════\n');

    // 验证环境
    console.log('🔍 验证运行环境...');
    ConfigValidator.validateEnvironment();
    console.log('   ✅ 环境检查通过\n');

    // 加载配置
    console.log('📋 加载平台配置...');
    const config = await loadConfig();
    console.log('   ✅ 配置加载成功\n');

    // 初始化平台
    console.log('🚀 初始化 AI 测试平台...\n');
    const platform = new AITestPlatform(config);

    // 监听平台事件
    platform.on('status', (message) => {
      console.log(`   ${message}`);
    });

    platform.on('error', (error) => {
      console.error(`❌ 错误: ${error}`);
    });

    // 初始化平台
    await platform.initialize();

    console.log('\n✅ 平台初始化完成！\n');

    // 显示平台状态
    const status = platform.getStatus();
    console.log('📊 平台状态:');
    console.log(`   状态: ${status.status}`);
    console.log('   组件状态:');
    Object.entries(status.components).forEach(([name, state]) => {
      console.log(`   - ${name}: ${state}`);
    });

    // 启动 UI 服务器
    console.log('\n🌐 启动 UI 服务器...');
    const uiServer = new UIServer(config);
    await uiServer.start();

    console.log('\n═══════════════════════════════════════════════');
    console.log('✨ 平台已就绪！');
    console.log('   Web 界面: http://localhost:3000');
    console.log('   按 Ctrl+C 停止平台');
    console.log('═══════════════════════════════════════════════\n');

    // 演示功能
    await demonstratePlatform(platform);

    // 处理退出
    process.on('SIGINT', async () => {
      console.log('\n\n🛑 正在关闭平台...');
      await platform.shutdown();
      uiServer.stop();
      console.log('✅ 平台已关闭');
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ 平台启动失败:', error);
    process.exit(1);
  }
}

// 演示平台功能
async function demonstratePlatform(platform) {
  console.log('\n🎯 开始演示平台功能...\n');

  try {
    // 1. 生成测试用例
    console.log('1️⃣ 生成测试用例...');
    const sourceCode = `
      function greet(name) {
        return '你好，' + name + '！';
      }
    `;

    const testCases = await platform.generateTestCases({
      sourceCode,
      type: 'unit',
    });

    console.log(`   ✅ 生成了 ${testCases.testCases.length} 个测试用例\n`);

    // 2. 执行测试
    console.log('2️⃣ 执行测试...');
    const testResults = await platform.executeTests(testCases.testCases);

    console.log(`   ✅ 测试执行完成`);
    console.log(`   总计: ${testResults.summary.total}`);
    console.log(`   通过: ${testResults.summary.passed}`);
    console.log(`   失败: ${testResults.summary.failed}`);
    console.log(`   通过率: ${testResults.summary.passRate}\n`);

    // 3. 生成报告
    console.log('3️⃣ 生成测试报告...');
    const reports = await platform.generateReport(testResults);

    console.log(`   ✅ 报告已生成:`);
    console.log(`   - HTML: ${reports.reports.html.path}`);
    console.log(`   - JSON: ${reports.reports.json.path}`);
    console.log(`   - Markdown: ${reports.reports.markdown.path}\n`);

    // 4. 分析结果
    console.log('4️⃣ 分析测试结果...');
    const analysis = await platform.analyzeResults(testResults);

    console.log(`   ✅ 分析完成`);
    console.log(`   健康度: ${analysis.analysis.summary.health}`);
    console.log(`   建议数: ${analysis.analysis.recommendations.length}`);

    if (analysis.analysis.recommendations.length > 0) {
      console.log('\n   📋 建议:');
      analysis.analysis.recommendations.forEach((rec, i) => {
        console.log(`   ${i + 1}. [${rec.priority}] ${rec.message}`);
      });
    }

    console.log('\n✨ 演示完成！\n');

  } catch (error) {
    console.error('❌ 演示过程中发生错误:', error);
  }
}

// 启动平台
if (require.main === module) {
  main();
}

module.exports = { main, loadConfig };
