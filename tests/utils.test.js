/**
 * 工具函数测试
 */

const { greet } = require('../src/utils');

describe('greet 函数测试', () => {
  test('应该返回正确的问候语', () => {
    const result = greet('张三');
    expect(result).toBe('你好，张三！');
  });

  test('应该处理空字符串', () => {
    const result = greet('');
    expect(result).toBe('你好，！');
  });
});
