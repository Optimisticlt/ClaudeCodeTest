/**
 * UI 应用程序逻辑
 */

// 全局状态
const state = {
  platform: null,
  currentTab: 'dashboard',
  tests: [],
  reports: [],
};

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initPlatform();
  loadDashboard();
});

// 初始化标签页
function initTabs() {
  const tabs = document.querySelectorAll('.tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      switchTab(tabName);
    });
  });
}

// 切换标签页
function switchTab(tabName) {
  // 更新按钮状态
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.remove('active');
  });
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

  // 更新内容
  document.querySelectorAll('.tab-content').forEach((content) => {
    content.classList.remove('active');
  });
  document.getElementById(tabName).classList.add('active');

  state.currentTab = tabName;

  // 加载相应内容
  if (tabName === 'tests') {
    loadTests();
  } else if (tabName === 'reports') {
    loadReports();
  }
}

// 初始化平台连接
async function initPlatform() {
  try {
    // 模拟平台连接
    await simulateDelay(1000);

    updateStatus('mcp-status', '✅ 运行中');
    updateStatus('skills-status', '✅ 已加载 3 个');
    updateStatus('agents-status', '✅ 已加载 3 个');
    updateStatus('runtime-status', '✅ 运行中');
  } catch (error) {
    console.error('平台初始化失败:', error);
    updateStatus('mcp-status', '❌ 失败');
  }
}

// 加载仪表板
async function loadDashboard() {
  // 模拟加载统计数据
  await simulateDelay(500);

  updateStat('total-tests', 125);
  updateStat('passed-tests', 112);
  updateStat('failed-tests', 13);
  updateStat('pass-rate', '89.6%');
}

// 更新统计数据
function updateStat(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}

// 更新状态
function updateStatus(id, value) {
  const element = document.getElementById(id);
  if (element) {
    element.textContent = value;
  }
}

// 生成测试用例
async function generateTests() {
  if (!confirm('确定要生成新的测试用例吗？')) {
    return;
  }

  try {
    showMessage('正在生成测试用例...', 'info');
    await simulateDelay(2000);
    showMessage('测试用例生成成功！', 'success');
    loadTests();
  } catch (error) {
    showMessage('生成失败: ' + error.message, 'error');
  }
}

// 运行测试
async function runTests() {
  if (!confirm('确定要运行所有测试吗？')) {
    return;
  }

  try {
    showMessage('正在运行测试...', 'info');
    await simulateDelay(3000);
    showMessage('测试运行完成！', 'success');
    loadDashboard();
  } catch (error) {
    showMessage('运行失败: ' + error.message, 'error');
  }
}

// 查看报告
function viewReports() {
  switchTab('reports');
}

// 加载测试列表
async function loadTests() {
  const testList = document.getElementById('test-list');
  testList.innerHTML = '<p>加载中...</p>';

  await simulateDelay(500);

  const tests = [
    { id: 1, name: '用户登录测试', status: 'passed', duration: 245 },
    { id: 2, name: '数据验证测试', status: 'passed', duration: 123 },
    { id: 3, name: 'API 接口测试', status: 'failed', duration: 567 },
    { id: 4, name: '性能压力测试', status: 'passed', duration: 890 },
  ];

  testList.innerHTML = `
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr style="background: #f5f5f5;">
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">名称</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">状态</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">耗时 (ms)</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">操作</th>
        </tr>
      </thead>
      <tbody>
        ${tests
          .map(
            (test) => `
          <tr>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">${test.name}</td>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">
              <span style="color: ${test.status === 'passed' ? '#28a745' : '#dc3545'};">
                ${test.status === 'passed' ? '✅ 通过' : '❌ 失败'}
              </span>
            </td>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">${test.duration}</td>
            <td style="padding: 12px; border-bottom: 1px solid #eee;">
              <button class="btn" style="padding: 6px 12px; font-size: 0.9em;" onclick="runSingleTest(${test.id})">运行</button>
            </td>
          </tr>
        `
          )
          .join('')}
      </tbody>
    </table>
  `;
}

// 加载报告列表
async function loadReports() {
  const reportList = document.getElementById('report-list');
  reportList.innerHTML = '<p>加载中...</p>';

  try {
    const response = await fetch('/api/reports');
    const data = await response.json();

    if (!data.reports || data.reports.length === 0) {
      reportList.innerHTML = '<p style="color: #999;">暂无测试报告</p>';
      return;
    }

    reportList.innerHTML = `
      <div style="display: grid; gap: 15px;">
        ${data.reports
          .map(
            (report) => {
              const date = new Date(report.date).toLocaleString('zh-CN');
              return `
          <div style="border: 1px solid #ddd; padding: 20px; border-radius: 8px;">
            <h3 style="margin-bottom: 10px;">${report.name}</h3>
            <p style="color: #666; font-size: 0.9em;">生成时间: ${date}</p>
            <button class="btn btn-info" style="margin-top: 10px; padding: 8px 16px; font-size: 0.9em;"
              onclick="viewReport('${report.path}')">查看详情</button>
          </div>
        `;
            }
          )
          .join('')}
      </div>
    `;
  } catch (error) {
    reportList.innerHTML = `<p style="color: #dc3545;">加载报告失败: ${error.message}</p>`;
  }
}

// 创建测试
function createTest() {
  showMessage('创建测试功能开发中...', 'info');
}

// 刷新测试列表
function refreshTests() {
  loadTests();
}

// 运行单个测试
function runSingleTest(id) {
  showMessage(`运行测试 #${id}...`, 'info');
}

// 查看报告详情
function viewReport(reportPath) {
  // 在新窗口打开报告
  window.open(reportPath, '_blank');
}

// 显示消息
function showMessage(message, type = 'info') {
  const colors = {
    info: '#17a2b8',
    success: '#28a745',
    error: '#dc3545',
  };

  const messageEl = document.createElement('div');
  messageEl.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 25px;
    background: ${colors[type]};
    color: white;
    border-radius: 6px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.2);
    z-index: 1000;
    animation: slideIn 0.3s ease;
  `;
  messageEl.textContent = message;

  document.body.appendChild(messageEl);

  setTimeout(() => {
    messageEl.remove();
  }, 3000);
}

// 模拟延迟
function simulateDelay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// 表单提交
document.getElementById('settings-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  showMessage('设置已保存！', 'success');
});
