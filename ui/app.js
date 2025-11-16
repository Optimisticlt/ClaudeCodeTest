/**
 * UI 应用程序逻辑
 */

// 全局状态
const state = {
  platform: null,
  currentTab: 'dashboard',
  tests: [],
  reports: [],
  projectData: null, // 项目分析数据
  testCases: [],     // 生成的测试用例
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
  } else if (tabName === 'testcases') {
    loadTestCases();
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
    updateStatus('skills-status', '✅ Web 测试生成器');
    updateStatus('agents-status', '✅ Playwright 执行器');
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

// ==================== Web 项目测试功能 ====================

// 解析项目
async function analyzeProject() {
  const input = document.getElementById('project-input').value.trim();

  if (!input) {
    showMessage('请输入项目 URL 或本地路径', 'error');
    return;
  }

  try {
    showMessage('正在解析项目...', 'info');

    // 调用后端 API
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input })
    });

    if (!response.ok) {
      throw new Error('解析失败');
    }

    const data = await response.json();
    state.projectData = data;

    // 显示分析结果
    displayAnalysisResult(data);
    showMessage('项目解析成功！', 'success');

    // 启用生成测试按钮
    document.getElementById('btn-generate').disabled = false;
  } catch (error) {
    showMessage('解析失败: ' + error.message, 'error');
  }
}

// 显示分析结果
function displayAnalysisResult(data) {
  const resultDiv = document.getElementById('analysis-result');
  const summaryDiv = document.getElementById('analysis-summary');

  const summary = data.summary;

  summaryDiv.innerHTML = `
    <div class="stat-card">
      <h3>发现页面</h3>
      <p class="stat-value">${summary.totalPages}</p>
    </div>
    <div class="stat-card">
      <h3>表单</h3>
      <p class="stat-value">${summary.totalForms}</p>
    </div>
    <div class="stat-card">
      <h3>按钮</h3>
      <p class="stat-value">${summary.totalButtons}</p>
    </div>
    <div class="stat-card">
      <h3>链接</h3>
      <p class="stat-value">${summary.totalLinks}</p>
    </div>
  `;

  resultDiv.style.display = 'block';
}

// 重写生成测试用例函数
async function generateTests() {
  if (!state.projectData) {
    showMessage('请先解析项目', 'error');
    return;
  }

  try {
    showMessage('正在生成测试用例...', 'info');

    const response = await fetch('/api/generate-tests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectData: state.projectData })
    });

    if (!response.ok) {
      throw new Error('生成失败');
    }

    const data = await response.json();

    // 保存自动生成的测试用例到 TestCaseManager
    const saveResponse = await fetch('/api/test-cases/auto-generated', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testCases: data.testCases })
    });

    if (saveResponse.ok) {
      const savedData = await saveResponse.json();
      state.testCases = savedData.mergedTestCases; // 使用合并后的测试用例

      showMessage(`成功生成 ${data.testCases.length} 个自动测试用例！已与 ${savedData.customCount} 个自定义测试用例合并，共 ${state.testCases.length} 个测试用例。`, 'success');
    } else {
      // 即使保存失败，也使用生成的测试用例
      state.testCases = data.testCases;
      showMessage(`成功生成 ${data.testCases.length} 个测试用例！`, 'success');
    }

    // 更新统计
    updateStat('total-tests', state.testCases.length);

    // 启用运行测试按钮
    document.getElementById('btn-run').disabled = false;
  } catch (error) {
    showMessage('生成失败: ' + error.message, 'error');
  }
}

// 重写运行测试函数 - 使用 SSE 实时更新
async function runTests() {
  if (!state.testCases || state.testCases.length === 0) {
    showMessage('请先生成测试用例', 'error');
    return;
  }

  if (!confirm(`确定要运行 ${state.testCases.length} 个测试用例吗？\n这可能需要几分钟时间。`)) {
    return;
  }

  // 显示进度模态框
  const progressModal = showTestProgress(state.testCases.length);

  try {
    // 启动测试并获取会话 ID
    const response = await fetch('/api/run-tests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ testCases: state.testCases })
    });

    if (!response.ok) {
      throw new Error('测试启动失败');
    }

    const { sessionId } = await response.json();

    // 连接到 SSE 端点接收进度更新
    const eventSource = new EventSource(`/api/test-progress/${sessionId}`);

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === 'connected') {
        console.log('SSE 连接成功:', data.sessionId);
      }
      else if (data.type === 'progress') {
        // 更新进度
        const { stage, message, current, total, passed, failed } = data;

        if (stage === 'launching') {
          updateTestProgress(progressModal, 0, total, message);
        }
        else if (stage === 'testing') {
          updateTestProgress(progressModal, current, total, message, passed, failed);
        }
        else if (stage === 'closing') {
          updateTestProgress(progressModal, current, total, message);
        }
      }
      else if (data.type === 'completed') {
        // 测试完成
        const result = data.result;
        updateTestProgress(progressModal, result.total, result.total, '测试执行完成！');

        // 更新统计数据
        updateStat('total-tests', result.total);
        updateStat('passed-tests', result.passed);
        updateStat('failed-tests', result.failed);
        updateStat('pass-rate', result.passRate.toFixed(2) + '%');

        // 延迟关闭进度框
        setTimeout(() => {
          closeTestProgress(progressModal);
          showMessage(`测试完成！通过率: ${result.passRate.toFixed(2)}%`, 'success');
          eventSource.close();
        }, 1500);
      }
      else if (data.type === 'error') {
        // 测试出错
        closeTestProgress(progressModal);
        showMessage('测试执行失败: ' + data.error, 'error');
        eventSource.close();
      }
    };

    eventSource.onerror = (error) => {
      console.error('SSE 连接错误:', error);
      closeTestProgress(progressModal);
      showMessage('连接中断，测试可能仍在后台执行', 'warning');
      eventSource.close();
    };

  } catch (error) {
    closeTestProgress(progressModal);
    showMessage('测试执行失败: ' + error.message, 'error');
  }
}

// 显示测试进度模态框
function showTestProgress(total) {
  const modal = document.createElement('div');
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.7);
    z-index: 10000;
    display: flex;
    align-items: center;
    justify-content: center;
  `;

  modal.innerHTML = `
    <div style="background: white; border-radius: 16px; padding: 40px; min-width: 500px; box-shadow: 0 10px 40px rgba(0,0,0,0.3);">
      <h2 style="margin: 0 0 30px 0; color: #2d3748; text-align: center;">
        🧪 执行测试中
      </h2>

      <div id="progress-status" style="text-align: center; color: #666; margin-bottom: 20px; font-size: 1.1em;">
        正在初始化...
      </div>

      <div style="background: #e9ecef; border-radius: 10px; height: 30px; overflow: hidden; margin-bottom: 15px;">
        <div id="progress-bar" style="
          background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
          height: 100%;
          width: 0%;
          transition: width 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 0.9em;
        ">
          <span id="progress-text">0%</span>
        </div>
      </div>

      <div id="progress-count" style="text-align: center; color: #999; font-size: 0.95em;">
        已完成: <strong>0</strong> / ${total}
      </div>

      <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e9ecef;">
        <div style="display: flex; align-items: center; justify-content: center; color: #666; font-size: 0.9em;">
          <div class="spinner" style="
            border: 3px solid #f3f3f3;
            border-top: 3px solid #667eea;
            border-radius: 50%;
            width: 20px;
            height: 20px;
            animation: spin 1s linear infinite;
            margin-right: 10px;
          "></div>
          <span>Playwright 正在驱动浏览器执行测试...</span>
        </div>
      </div>
    </div>
  `;

  // 添加旋转动画
  const style = document.createElement('style');
  style.textContent = `
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `;
  modal.appendChild(style);

  document.body.appendChild(modal);
  return modal;
}

// 更新测试进度
function updateTestProgress(modal, current, total, statusText, passed, failed) {
  const percentage = Math.round((current / total) * 100);

  const progressBar = modal.querySelector('#progress-bar');
  const progressText = modal.querySelector('#progress-text');
  const progressCount = modal.querySelector('#progress-count');
  const progressStatus = modal.querySelector('#progress-status');

  if (progressBar) {
    progressBar.style.width = percentage + '%';
  }

  if (progressText) {
    progressText.textContent = percentage + '%';
  }

  if (progressCount) {
    let countHTML = `已完成: <strong>${current}</strong> / ${total}`;

    // 如果有通过/失败数据，显示详细信息
    if (passed !== undefined && failed !== undefined) {
      countHTML += `<br>
        <span style="color: #10b981; margin-right: 15px;">✓ 通过: ${passed}</span>
        <span style="color: #ef4444;">✗ 失败: ${failed}</span>
      `;
    }

    progressCount.innerHTML = countHTML;
  }

  if (progressStatus) {
    progressStatus.textContent = statusText;
  }
}

// 关闭测试进度模态框
function closeTestProgress(modal) {
  if (modal && modal.parentNode) {
    modal.remove();
  }
}

// ==================== 测试用例查看功能 ====================

// 加载并显示测试用例
function loadTestCases() {
  const container = document.getElementById('testcases-list');
  const statsContainer = document.getElementById('testcase-stats');

  if (!state.testCases || state.testCases.length === 0) {
    container.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">暂无测试用例，请先解析项目并生成测试用例</p>';
    statsContainer.innerHTML = '';
    return;
  }

  // 获取过滤条件
  const categoryFilter = document.getElementById('filter-category')?.value || '';
  const priorityFilter = document.getElementById('filter-priority')?.value || '';
  const sourceFilter = document.getElementById('filter-source')?.value || '';
  const searchText = document.getElementById('search-testcase')?.value.toLowerCase() || '';

  // 过滤测试用例
  let filteredCases = state.testCases.filter(tc => {
    if (categoryFilter && tc.category !== categoryFilter) return false;
    if (priorityFilter && tc.priority !== priorityFilter) return false;
    if (sourceFilter && tc.source !== sourceFilter) return false;
    if (searchText) {
      const matchText = (tc.description || '').toLowerCase() +
                        (tc.id || '').toLowerCase();
      if (!matchText.includes(searchText)) return false;
    }
    return true;
  });

  // 显示统计信息
  displayTestCaseStats(filteredCases, statsContainer);

  // 显示测试用例列表
  if (filteredCases.length === 0) {
    container.innerHTML = '<p style="color: #999; text-align: center; padding: 40px;">没有符合条件的测试用例</p>';
    return;
  }

  // 生成测试用例表格
  container.innerHTML = `
    <table style="width: 100%; border-collapse: collapse;">
      <thead>
        <tr style="background: #f5f5f5;">
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd; width: 50px;">序号</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd;">描述</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd; width: 100px;">类别</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd; width: 80px;">优先级</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd; width: 80px;">来源</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd; width: 80px;">步骤数</th>
          <th style="padding: 12px; text-align: left; border-bottom: 2px solid #ddd; width: 100px;">操作</th>
        </tr>
      </thead>
      <tbody>
        ${filteredCases.map((tc, index) => {
          const priorityColor = tc.priority === 'high' ? '#dc3545' :
                               tc.priority === 'medium' ? '#ffc107' : '#28a745';
          const sourceColor = tc.source === 'custom' ? '#17a2b8' : '#6c757d';
          const categoryLabel = getCategoryLabel(tc.category);

          return `
            <tr style="border-bottom: 1px solid #eee;">
              <td style="padding: 12px;">${index + 1}</td>
              <td style="padding: 12px;">
                <div style="font-weight: 500;">${tc.description || '未命名测试用例'}</div>
                ${tc.id ? `<div style="font-size: 0.85em; color: #999; margin-top: 4px;">ID: ${tc.id}</div>` : ''}
              </td>
              <td style="padding: 12px;">
                <span style="padding: 4px 8px; background: #e9ecef; border-radius: 4px; font-size: 0.9em;">
                  ${categoryLabel}
                </span>
              </td>
              <td style="padding: 12px;">
                <span style="color: ${priorityColor}; font-weight: 500;">
                  ${tc.priority === 'high' ? '🔴 高' : tc.priority === 'medium' ? '🟡 中' : '🟢 低'}
                </span>
              </td>
              <td style="padding: 12px;">
                <span style="color: ${sourceColor}; font-size: 0.9em;">
                  ${tc.source === 'custom' ? '自定义' : '自动'}
                </span>
              </td>
              <td style="padding: 12px; text-align: center;">
                ${tc.steps ? tc.steps.length : 0}
              </td>
              <td style="padding: 12px;">
                <button class="btn" style="padding: 6px 12px; font-size: 0.9em;"
                  onclick="viewTestCaseDetails('${tc.id}')">查看详情</button>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}

// 显示测试用例统计信息
function displayTestCaseStats(testCases, container) {
  const total = testCases.length;
  const autoCount = testCases.filter(tc => tc.source === 'auto').length;
  const customCount = testCases.filter(tc => tc.source === 'custom').length;
  const highPriority = testCases.filter(tc => tc.priority === 'high').length;

  // 按类别统计
  const categories = {};
  testCases.forEach(tc => {
    categories[tc.category] = (categories[tc.category] || 0) + 1;
  });

  container.innerHTML = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px;">
      <div style="text-align: center;">
        <div style="font-size: 0.9em; color: #666; margin-bottom: 5px;">总数</div>
        <div style="font-size: 1.8em; font-weight: bold; color: #2d3748;">${total}</div>
      </div>
      <div style="text-align: center;">
        <div style="font-size: 0.9em; color: #666; margin-bottom: 5px;">自动生成</div>
        <div style="font-size: 1.8em; font-weight: bold; color: #6c757d;">${autoCount}</div>
      </div>
      <div style="text-align: center;">
        <div style="font-size: 0.9em; color: #666; margin-bottom: 5px;">自定义</div>
        <div style="font-size: 1.8em; font-weight: bold; color: #17a2b8;">${customCount}</div>
      </div>
      <div style="text-align: center;">
        <div style="font-size: 0.9em; color: #666; margin-bottom: 5px;">高优先级</div>
        <div style="font-size: 1.8em; font-weight: bold; color: #dc3545;">${highPriority}</div>
      </div>
    </div>
    ${Object.keys(categories).length > 0 ? `
      <div style="margin-top: 15px; padding-top: 15px; border-top: 1px solid #dee2e6;">
        <div style="font-size: 0.9em; color: #666; margin-bottom: 8px;">类别分布:</div>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          ${Object.entries(categories).map(([category, count]) => `
            <span style="padding: 4px 10px; background: white; border: 1px solid #dee2e6; border-radius: 4px; font-size: 0.9em;">
              ${getCategoryLabel(category)}: <strong>${count}</strong>
            </span>
          `).join('')}
        </div>
      </div>
    ` : ''}
  `;
}

// 获取类别标签
function getCategoryLabel(category) {
  const labels = {
    'functional': '功能测试',
    'validation': '验证测试',
    'security': '安全测试',
    'workflow': '业务流程',
    'performance': '性能测试',
    'exception': '异常测试',
    'responsive': '响应式',
    'accessibility': '可访问性'
  };
  return labels[category] || category;
}

// 查看测试用例详情
function viewTestCaseDetails(testCaseId) {
  const testCase = state.testCases.find(tc => tc.id === testCaseId);

  if (!testCase) {
    showMessage('测试用例不存在', 'error');
    return;
  }

  // 创建详情弹窗
  const modal = document.createElement('div');
  modal.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
  `;

  modal.innerHTML = `
    <div style="background: white; border-radius: 12px; padding: 30px; max-width: 800px; max-height: 80vh; overflow-y: auto; position: relative;">
      <button onclick="this.closest('[style*=fixed]').remove()"
        style="position: absolute; top: 15px; right: 15px; background: none; border: none; font-size: 24px; cursor: pointer; color: #999;">
        ×
      </button>

      <h2 style="margin-bottom: 20px; color: #2d3748;">测试用例详情</h2>

      <div style="margin-bottom: 20px;">
        <h3 style="color: #4a5568; margin-bottom: 10px;">基本信息</h3>
        <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
          <div style="margin-bottom: 8px;"><strong>ID:</strong> ${testCase.id}</div>
          <div style="margin-bottom: 8px;"><strong>描述:</strong> ${testCase.description}</div>
          <div style="margin-bottom: 8px;"><strong>类别:</strong> ${getCategoryLabel(testCase.category)}</div>
          <div style="margin-bottom: 8px;"><strong>优先级:</strong> ${testCase.priority === 'high' ? '🔴 高' : testCase.priority === 'medium' ? '🟡 中' : '🟢 低'}</div>
          <div><strong>来源:</strong> ${testCase.source === 'custom' ? '自定义' : '自动生成'}</div>
        </div>
      </div>

      ${testCase.steps && testCase.steps.length > 0 ? `
        <div style="margin-bottom: 20px;">
          <h3 style="color: #4a5568; margin-bottom: 10px;">测试步骤 (${testCase.steps.length})</h3>
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
            ${testCase.steps.map((step, index) => `
              <div style="margin-bottom: ${index < testCase.steps.length - 1 ? '15px' : '0'}; padding-bottom: ${index < testCase.steps.length - 1 ? '15px' : '0'}; border-bottom: ${index < testCase.steps.length - 1 ? '1px solid #dee2e6' : 'none'};">
                <div style="font-weight: 500; margin-bottom: 8px; color: #2d3748;">步骤 ${index + 1}: ${step.action}</div>
                ${step.description ? `<div style="color: #666; margin-bottom: 5px;">${step.description}</div>` : ''}
                ${step.selector ? `<div style="font-size: 0.9em; color: #999;">选择器: <code style="background: #e9ecef; padding: 2px 6px; border-radius: 3px;">${step.selector}</code></div>` : ''}
                ${step.value ? `<div style="font-size: 0.9em; color: #999;">值: <code style="background: #e9ecef; padding: 2px 6px; border-radius: 3px;">${step.value}</code></div>` : ''}
                ${step.url ? `<div style="font-size: 0.9em; color: #999;">URL: <code style="background: #e9ecef; padding: 2px 6px; border-radius: 3px;">${step.url}</code></div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      ${testCase.assertions && testCase.assertions.length > 0 ? `
        <div style="margin-bottom: 20px;">
          <h3 style="color: #4a5568; margin-bottom: 10px;">断言 (${testCase.assertions.length})</h3>
          <div style="background: #f8f9fa; padding: 15px; border-radius: 8px;">
            ${testCase.assertions.map((assertion, index) => `
              <div style="margin-bottom: ${index < testCase.assertions.length - 1 ? '10px' : '0'};">
                <div style="font-weight: 500; color: #2d3748;">${assertion.type}</div>
                ${assertion.description ? `<div style="color: #666; font-size: 0.95em;">${assertion.description}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div style="text-align: right; margin-top: 20px;">
        <button class="btn btn-primary" onclick="this.closest('[style*=fixed]').remove()">关闭</button>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
}
