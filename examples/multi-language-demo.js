/**
 * 多语言支持功能演示
 * 展示如何使用平台的语言检测和测试执行功能
 */

const ExecutorManager = require('../src/core/language/executor-manager');
const path = require('path');

async function demo() {
  console.log('🚀 AI 自动化测试平台 - 多语言支持演示\n');

  // 1. 创建执行器管理器
  console.log('📦 步骤 1: 初始化执行器管理器');
  const manager = new ExecutorManager({
    projectPath: process.cwd()
  });

  try {
    // 2. 自动检测项目语言
    console.log('\n🔍 步骤 2: 自动检测项目语言和框架');
    const detection = await manager.initialize();

    console.log('\n检测结果:');
    console.log(`  • 主要语言: ${detection.primary}`);
    console.log(`  • 测试框架: ${detection.testFramework || '未检测到'}`);
    console.log(`  • 构建工具: ${detection.buildTool || '未检测到'}`);
    console.log(`  • 项目类型: ${detection.projectType}`);

    if (detection.languages) {
      console.log('\n  检测到的语言:');
      Object.entries(detection.languages).forEach(([lang, count]) => {
        console.log(`    - ${lang}: ${count} 个文件`);
      });
    }

    // 3. 查询支持的语言
    console.log('\n\n📋 步骤 3: 查看平台支持的语言');
    const supportedLanguages = manager.getSupportedLanguages();

    console.log('\n支持的语言列表:');
    supportedLanguages.forEach(lang => {
      console.log(`\n  ${lang.language.toUpperCase()}`);
      console.log(`    • 测试框架: ${lang.frameworks.join(', ')}`);
      console.log(`    • 构建工具: ${lang.buildTools.join(', ')}`);
    });

    // 4. 获取当前项目信息
    console.log('\n\n📊 步骤 4: 获取项目完整信息');
    const projectInfo = await manager.getProjectInfo();

    console.log('\n项目信息:');
    console.log(`  • 语言: ${projectInfo.language}`);
    console.log(`  • 支持状态: ${projectInfo.supported ? '✅ 支持' : '❌ 不支持'}`);
    console.log(`  • 框架: ${JSON.stringify(projectInfo.testFramework)}`);
    console.log(`  • 构建工具: ${projectInfo.buildTool}`);

    // 5. 生成测试用例示例
    console.log('\n\n🧪 步骤 5: 生成测试用例模板');

    if (manager.currentExecutor) {
      try {
        const testCase = await manager.generateTestCase('', {
          functionName: 'exampleFunction',
          className: 'ExampleClass',
          packageName: 'com.example',
          modulePath: './example'
        });

        console.log(`\n生成的 ${testCase.language} 测试模板 (${testCase.framework}):`);
        console.log('─'.repeat(60));
        console.log(testCase.code.substring(0, 500) + '...');
        console.log('─'.repeat(60));
      } catch (error) {
        console.log(`\n⚠️  测试生成功能: ${error.message}`);
      }
    }

    // 6. 展示不同语言的命令生成
    console.log('\n\n⚙️  步骤 6: 测试命令生成示例');

    const examples = [
      { lang: 'javascript', framework: 'jest' },
      { lang: 'python', framework: 'pytest' },
      { lang: 'java', framework: 'junit', buildTool: 'maven' },
      { lang: 'go', framework: 'go-test' }
    ];

    for (const example of examples) {
      console.log(`\n  ${example.lang} (${example.framework}):`);
      try {
        const ExecutorClass = getExecutorClass(example.lang);
        if (ExecutorClass) {
          const executor = new ExecutorClass({
            framework: example.framework,
            buildTool: example.buildTool
          });

          const { command, args } = executor.generateCommand({ testPath: 'tests/' });
          console.log(`    命令: ${command} ${args.join(' ')}`);
        }
      } catch (error) {
        console.log(`    ⚠️  ${error.message}`);
      }
    }

    // 7. 总结
    console.log('\n\n✨ 演示完成！\n');
    console.log('平台功能总结:');
    console.log('  ✅ 自动检测项目语言和框架');
    console.log('  ✅ 支持 5 种主流编程语言');
    console.log('  ✅ 支持 10+ 种测试框架');
    console.log('  ✅ 自动生成测试用例模板');
    console.log('  ✅ 统一的 API 接口');
    console.log('  ✅ 灵活的扩展机制');

    console.log('\n📖 更多信息:');
    console.log('  • 文档: ./docs/language-support.md');
    console.log('  • 测试报告: ./docs/test-coverage-report.md');
    console.log('  • 示例: ./examples/\n');

  } catch (error) {
    console.error('\n❌ 错误:', error.message);
    console.log('\n提示: 某些功能需要在包含测试代码的项目中运行');
  } finally {
    manager.cleanup();
  }
}

/**
 * 获取执行器类
 */
function getExecutorClass(language) {
  const executors = {
    'javascript': require('../src/core/language/executors/typescript-executor'),
    'typescript': require('../src/core/language/executors/typescript-executor'),
    'python': require('../src/core/language/executors/python-executor'),
    'java': require('../src/core/language/executors/java-executor'),
    'go': require('../src/core/language/executors/go-executor')
  };

  return executors[language.toLowerCase()];
}

// 运行演示
if (require.main === module) {
  demo().catch(console.error);
}

module.exports = { demo };
