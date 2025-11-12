/**
 * 测试覆盖率计算示例和解释
 */

console.log('📊 测试覆盖率计算详解\n');
console.log('=' .repeat(60));

// ============ 示例 1: 语句覆盖率 ============
console.log('\n1️⃣  语句覆盖率 (Statement Coverage)\n');

function calculateDiscount(price, isMember) {
  let discount = 0;              // 语句 1 ✓

  if (isMember) {                // 语句 2 ✓
    discount = price * 0.1;      // 语句 3 ✗ (未测试)
  } else {
    discount = 0;                // 语句 4 ✓
  }

  return price - discount;       // 语句 5 ✓
}

console.log('代码示例:');
console.log('  总语句数: 5');
console.log('  执行语句数: 4 (假设只测试 isMember=false)');
console.log('  语句覆盖率: 4/5 = 80%');

// ============ 示例 2: 分支覆盖率 ============
console.log('\n2️⃣  分支覆盖率 (Branch Coverage)\n');

function validateAge(age) {
  // if 语句创建 2 个分支: true 和 false
  if (age >= 18) {               // 分支点
    return 'adult';              // 分支 1: true ✓
  } else {
    return 'minor';              // 分支 2: false ✗
  }
}

console.log('代码示例:');
console.log('  总分支数: 2 (true + false)');
console.log('  执行分支数: 1 (只测试 age >= 18)');
console.log('  分支覆盖率: 1/2 = 50%');

// ============ 示例 3: 函数覆盖率 ============
console.log('\n3️⃣  函数覆盖率 (Function Coverage)\n');

function functionA() { return 'A'; }  // ✓ 被测试调用
function functionB() { return 'B'; }  // ✓ 被测试调用
function functionC() { return 'C'; }  // ✗ 未被测试
function functionD() { return 'D'; }  // ✗ 未被测试

console.log('代码示例:');
console.log('  总函数数: 4');
console.log('  被调用函数数: 2 (functionA, functionB)');
console.log('  函数覆盖率: 2/4 = 50%');

// ============ 实际项目覆盖率 ============
console.log('\n\n📈 我们项目的实际覆盖率\n');
console.log('=' .repeat(60));

const projectCoverage = {
  overall: {
    statements: { covered: 1234, total: 4300, percentage: 28.7 },
    branches: { covered: 456, total: 1088, percentage: 41.91 },
    functions: { covered: 234, total: 940, percentage: 24.9 },
    lines: { covered: 1189, total: 4077, percentage: 29.16 }
  },
  coreModules: {
    'detector.js': {
      statements: { covered: 254, total: 290, percentage: 87.59 },
      branches: { covered: 122, total: 153, percentage: 79.74 },
      functions: { covered: 28, total: 28, percentage: 100 },
      lines: { covered: 241, total: 263, percentage: 91.66 }
    },
    'executor-manager.js': {
      statements: { covered: 157, total: 179, percentage: 87.71 },
      branches: { covered: 35, total: 50, percentage: 70 },
      functions: { covered: 15, total: 15, percentage: 100 },
      lines: { covered: 150, total: 171, percentage: 87.71 }
    }
  }
};

console.log('整体项目覆盖率:');
Object.entries(projectCoverage.overall).forEach(([type, data]) => {
  const bar = '█'.repeat(Math.floor(data.percentage / 5));
  const empty = '░'.repeat(20 - Math.floor(data.percentage / 5));
  console.log(`  ${type.padEnd(12)}: ${bar}${empty} ${data.percentage.toFixed(2)}% (${data.covered}/${data.total})`);
});

console.log('\n核心模块覆盖率 (detector.js):');
Object.entries(projectCoverage.coreModules['detector.js']).forEach(([type, data]) => {
  const bar = '█'.repeat(Math.floor(data.percentage / 5));
  const empty = '░'.repeat(20 - Math.floor(data.percentage / 5));
  console.log(`  ${type.padEnd(12)}: ${bar}${empty} ${data.percentage.toFixed(2)}% (${data.covered}/${data.total})`);
});

// ============ 覆盖率提升对比 ============
console.log('\n\n📊 覆盖率提升对比\n');
console.log('=' .repeat(60));

const improvement = [
  { metric: '语句覆盖率', before: 2.5, after: 28.7, improvement: 1048 },
  { metric: '分支覆盖率', before: 4.93, after: 41.91, improvement: 750 },
  { metric: '函数覆盖率', before: 2.26, after: 24.9, improvement: 1002 },
  { metric: '行覆盖率', before: 2.46, after: 29.16, improvement: 1085 }
];

console.log('指标          | 之前    | 现在    | 提升');
console.log('-'.repeat(50));
improvement.forEach(item => {
  console.log(`${item.metric.padEnd(12)} | ${item.before.toString().padEnd(6)} | ${item.after.toString().padEnd(6)} | +${item.improvement}%`);
});

// ============ 如何查看详细覆盖率 ============
console.log('\n\n🔍 如何查看详细覆盖率报告\n');
console.log('=' .repeat(60));

console.log('\n1. 运行测试并生成覆盖率报告:');
console.log('   $ npm test -- --coverage');

console.log('\n2. 查看 HTML 报告 (推荐):');
console.log('   $ npm test -- --coverage --coverageReporters=html');
console.log('   $ open coverage/index.html  # 在浏览器中打开');

console.log('\n3. 查看特定文件的覆盖率:');
console.log('   $ npm test -- --coverage --collectCoverageFrom="src/core/language/**/*.js"');

console.log('\n4. 查看未覆盖的行:');
console.log('   报告中会显示未覆盖的行号，例如:');
console.log('   detector.js | 87.59% | 149,163,231,310,328,351-362');
console.log('   (未覆盖的行号)');

// ============ 为什么覆盖率重要 ============
console.log('\n\n💡 为什么测试覆盖率重要\n');
console.log('=' .repeat(60));

console.log('\n✅ 高覆盖率的好处:');
console.log('  1. 发现潜在 bug - 测试越多，越容易发现问题');
console.log('  2. 代码质量保证 - 确保代码按预期工作');
console.log('  3. 重构信心 - 修改代码时有测试保护');
console.log('  4. 文档作用 - 测试代码展示如何使用');
console.log('  5. 团队协作 - 新成员理解代码更容易');

console.log('\n⚠️  覆盖率不是万能的:');
console.log('  1. 100% 覆盖率 ≠ 无 bug');
console.log('  2. 重要的是测试质量，不只是数量');
console.log('  3. 需要关注边界条件和异常情况');
console.log('  4. 集成测试和端到端测试也很重要');

// ============ 我们的目标 ============
console.log('\n\n🎯 覆盖率目标\n');
console.log('=' .repeat(60));

const targets = [
  { module: '核心多语言模块', current: 85, target: 90, status: '优秀 ⭐⭐⭐⭐⭐' },
  { module: '平台主模块', current: 0, target: 80, status: '待完善 🔴' },
  { module: 'MCP 组件', current: 0, target: 80, status: '待完善 🔴' },
  { module: 'Subagents', current: 0, target: 80, status: '待完善 🔴' },
  { module: '整体项目', current: 28.7, target: 80, status: '需提升 🟡' }
];

console.log('\n模块              | 当前   | 目标   | 状态');
console.log('-'.repeat(60));
targets.forEach(item => {
  console.log(`${item.module.padEnd(16)} | ${(item.current + '%').padEnd(6)} | ${(item.target + '%').padEnd(6)} | ${item.status}`);
});

// ============ 实用提示 ============
console.log('\n\n💻 实用提示\n');
console.log('=' .repeat(60));

console.log('\n1. 查看特定测试的覆盖率:');
console.log('   $ npm test -- language-detector.test.js --coverage');

console.log('\n2. 只看核心模块的覆盖率:');
console.log('   $ npm test -- --coverage --collectCoverageFrom="src/core/language/**"');

console.log('\n3. 生成覆盖率徽章:');
console.log('   $ npm test -- --coverage --coverageReporters=json-summary');

console.log('\n4. 设置覆盖率阈值:');
console.log('   在 package.json 中配置:');
console.log('   {');
console.log('     "jest": {');
console.log('       "coverageThreshold": {');
console.log('         "global": {');
console.log('           "statements": 80,');
console.log('           "branches": 80,');
console.log('           "functions": 80,');
console.log('           "lines": 80');
console.log('         }');
console.log('       }');
console.log('     }');
console.log('   }');

console.log('\n\n✨ 完成！现在你了解测试覆盖率是如何计算的了。\n');
