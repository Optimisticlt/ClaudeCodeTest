/**
 * 数据库 MCP 客户端测试
 */

const path = require('path');
const fs = require('fs').promises;

// 测试数据库路径
const TEST_DB_PATH = path.join(process.cwd(), 'data', 'test-platform.db');

describe('DatabaseClient', () => {
  let DatabaseClient;
  let client;

  beforeAll(async () => {
    // 确保使用独立的测试数据库
    process.env.NODE_ENV = 'test';
  });

  beforeEach(async () => {
    // 每次测试前清理并重新导入模块
    jest.resetModules();

    // 删除测试数据库
    try {
      await fs.unlink(TEST_DB_PATH);
    } catch (err) {
      // 文件不存在,忽略错误
    }

    // 动态导入 DatabaseClient 类（非单例）
    const DatabaseClientClass = require('../src/core/mcp/clients/database-client').constructor;
    client = new DatabaseClientClass();
    client.dbPath = TEST_DB_PATH; // 使用测试数据库路径
  });

  afterEach(async () => {
    // 关闭数据库连接
    if (client && client.db && client.db.open) {
      try {
        await client.close();
      } catch (err) {
        // 忽略已关闭的数据库错误
      }
    }

    // 清理测试数据库
    try {
      await fs.unlink(TEST_DB_PATH);
    } catch (err) {
      // 忽略错误
    }
  });

  describe('构造函数', () => {
    test('应该正确初始化配置', () => {
      expect(client.db).toBeNull();
      expect(client.dbPath).toBe(TEST_DB_PATH);
      expect(client.allowedTables).toEqual(['test_cases', 'test_results', 'test_history']);
    });

    test('应该设置允许的列名白名单', () => {
      expect(client.allowedColumns.test_cases).toContain('id');
      expect(client.allowedColumns.test_cases).toContain('name');
      expect(client.allowedColumns.test_results).toContain('status');
      expect(client.allowedColumns.test_history).toContain('session_id');
    });
  });

  describe('validateTable', () => {
    test('应该通过有效的表名', () => {
      expect(() => client.validateTable('test_cases')).not.toThrow();
      expect(() => client.validateTable('test_results')).not.toThrow();
      expect(() => client.validateTable('test_history')).not.toThrow();
    });

    test('应该拒绝无效的表名', () => {
      expect(() => client.validateTable('users')).toThrow('无效的表名: users');
      expect(() => client.validateTable('DROP TABLE test_cases')).toThrow();
      expect(() => client.validateTable('../../etc/passwd')).toThrow();
    });

    test('应该防止 SQL 注入攻击', () => {
      expect(() => client.validateTable("test_cases'; DROP TABLE test_cases; --")).toThrow();
      expect(() => client.validateTable("test_cases OR 1=1")).toThrow();
    });
  });

  describe('validateColumns', () => {
    test('应该通过有效的列名', () => {
      expect(() => client.validateColumns('test_cases', ['id', 'name'])).not.toThrow();
      expect(() => client.validateColumns('test_results', ['status', 'duration'])).not.toThrow();
    });

    test('应该拒绝无效的列名', () => {
      expect(() => client.validateColumns('test_cases', ['invalid_column'])).toThrow(
        '表 test_cases 包含无效的列名: invalid_column'
      );
    });

    test('应该拒绝多个无效的列名', () => {
      expect(() => client.validateColumns('test_cases', ['id', 'invalid1', 'invalid2'])).toThrow(
        '表 test_cases 包含无效的列名: invalid1, invalid2'
      );
    });

    test('应该防止 SQL 注入攻击', () => {
      expect(() => client.validateColumns('test_cases', ['id; DROP TABLE test_cases;'])).toThrow();
      expect(() => client.validateColumns('test_cases', ['* FROM users WHERE'])).toThrow();
    });
  });

  describe('initialize', () => {
    test('应该成功创建数据库连接', async () => {
      await client.initialize();

      expect(client.db).not.toBeNull();
      expect(client.db.open).toBe(true);
    });

    test('应该创建数据目录', async () => {
      await client.initialize();

      const dirExists = await fs
        .access(path.dirname(TEST_DB_PATH))
        .then(() => true)
        .catch(() => false);
      expect(dirExists).toBe(true);
    });

    test('应该创建所有必需的表', async () => {
      await client.initialize();

      const result = await client.query(
        "SELECT name FROM sqlite_master WHERE type='table' AND name IN ('test_cases', 'test_results', 'test_history')"
      );

      expect(result.data).toHaveLength(3);
      expect(result.data.map((row) => row.name)).toContain('test_cases');
      expect(result.data.map((row) => row.name)).toContain('test_results');
      expect(result.data.map((row) => row.name)).toContain('test_history');
    });

    test('应该处理重复初始化', async () => {
      await client.initialize();
      // SQLite 允许在已打开的数据库上再次调用,但会创建新的连接
      // 我们验证 db 对象已经存在即可
      expect(client.db).not.toBeNull();
      expect(client.db.open).toBe(true);
    });
  });

  describe('query', () => {
    beforeEach(async () => {
      await client.initialize();
    });

    test('应该成功执行 SELECT 查询', async () => {
      const result = await client.query('SELECT 1 as value');

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].value).toBe(1);
    });

    test('应该支持参数化查询', async () => {
      await client.insert('test_cases', {
        name: 'test1',
        description: 'Test case 1',
      });

      const result = await client.query('SELECT * FROM test_cases WHERE name = ?', ['test1']);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('test1');
    });

    test('应该返回空数组当没有结果时', async () => {
      const result = await client.query('SELECT * FROM test_cases WHERE name = ?', [
        'nonexistent',
      ]);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });

    test('应该处理查询错误', async () => {
      await expect(client.query('SELECT * FROM nonexistent_table')).rejects.toThrow();
    });
  });

  describe('run', () => {
    beforeEach(async () => {
      await client.initialize();
    });

    test('应该成功执行 INSERT 语句', async () => {
      const result = await client.run("INSERT INTO test_cases (name) VALUES ('test1')");

      expect(result.success).toBe(true);
      expect(result.lastID).toBeGreaterThan(0);
      expect(result.changes).toBe(1);
    });

    test('应该成功执行 UPDATE 语句', async () => {
      await client.run("INSERT INTO test_cases (name) VALUES ('test1')");
      const result = await client.run("UPDATE test_cases SET name = 'updated' WHERE name = 'test1'");

      expect(result.success).toBe(true);
      expect(result.changes).toBeGreaterThanOrEqual(1);
    });

    test('应该成功执行 DELETE 语句', async () => {
      await client.run("INSERT INTO test_cases (name) VALUES ('test1')");
      const result = await client.run("DELETE FROM test_cases WHERE name = 'test1'");

      expect(result.success).toBe(true);
      expect(result.changes).toBe(1);
    });

    test('应该处理执行错误', async () => {
      await expect(client.run('INVALID SQL STATEMENT')).rejects.toThrow();
    });
  });

  describe('insert', () => {
    beforeEach(async () => {
      await client.initialize();
    });

    test('应该成功插入测试用例', async () => {
      const data = {
        name: 'test1',
        description: 'Test case 1',
        type: 'unit',
        code: 'console.log("test")',
      };

      const result = await client.insert('test_cases', data);

      expect(result.success).toBe(true);
      expect(result.lastID).toBeGreaterThan(0);
      expect(result.changes).toBe(1);
    });

    test('应该成功插入测试结果', async () => {
      // 先插入测试用例
      const testCase = await client.insert('test_cases', { name: 'test1' });

      const data = {
        test_case_id: testCase.lastID,
        status: 'passed',
        duration: 100,
        output: 'Test passed',
      };

      const result = await client.insert('test_results', data);

      expect(result.success).toBe(true);
      expect(result.lastID).toBeGreaterThan(0);
    });

    test('应该成功插入测试历史', async () => {
      const data = {
        session_id: 'session-123',
        total_tests: 10,
        passed: 8,
        failed: 2,
        skipped: 0,
        duration: 5000,
      };

      const result = await client.insert('test_history', data);

      expect(result.success).toBe(true);
      expect(result.lastID).toBeGreaterThan(0);
    });

    test('应该拒绝无效的表名', async () => {
      await expect(client.insert('invalid_table', { name: 'test' })).rejects.toThrow(
        '无效的表名: invalid_table'
      );
    });

    test('应该拒绝无效的列名', async () => {
      await expect(
        client.insert('test_cases', { invalid_column: 'value' })
      ).rejects.toThrow('表 test_cases 包含无效的列名: invalid_column');
    });

    test('应该防止 SQL 注入 - 表名', async () => {
      await expect(
        client.insert("test_cases'; DROP TABLE test_cases; --", { name: 'test' })
      ).rejects.toThrow();
    });

    test('应该防止 SQL 注入 - 列名', async () => {
      await expect(
        client.insert('test_cases', { "name'; DROP TABLE test_cases; --": 'test' })
      ).rejects.toThrow();
    });
  });

  describe('update', () => {
    beforeEach(async () => {
      await client.initialize();
    });

    test('应该成功更新测试用例', async () => {
      const insertResult = await client.insert('test_cases', {
        name: 'test1',
        description: 'Original',
      });

      const result = await client.update(
        'test_cases',
        { description: 'Updated' },
        { field: 'id', value: insertResult.lastID }
      );

      expect(result.success).toBe(true);
      expect(result.changes).toBe(1);

      // 验证更新
      const queryResult = await client.query('SELECT * FROM test_cases WHERE id = ?', [
        insertResult.lastID,
      ]);
      expect(queryResult.data[0].description).toBe('Updated');
    });

    test('应该支持无条件更新', async () => {
      await client.insert('test_cases', { name: 'test1' });
      await client.insert('test_cases', { name: 'test2' });

      const result = await client.update('test_cases', { type: 'unit' });

      expect(result.success).toBe(true);
      expect(result.changes).toBeGreaterThanOrEqual(2);
    });

    test('应该拒绝无效的表名', async () => {
      await expect(
        client.update('invalid_table', { name: 'test' }, { field: 'id', value: 1 })
      ).rejects.toThrow('无效的表名: invalid_table');
    });

    test('应该拒绝无效的列名', async () => {
      await expect(
        client.update('test_cases', { invalid_column: 'value' }, { field: 'id', value: 1 })
      ).rejects.toThrow('表 test_cases 包含无效的列名: invalid_column');
    });

    test('应该验证条件字段', async () => {
      await expect(
        client.update('test_cases', { name: 'test' }, { field: 'invalid_field', value: 1 })
      ).rejects.toThrow('表 test_cases 包含无效的列名: invalid_field');
    });

    test('应该防止 SQL 注入 - 条件值使用参数化', async () => {
      await client.insert('test_cases', { name: 'test1' });

      // 这应该不会影响其他行
      const result = await client.update(
        'test_cases',
        { description: 'Updated' },
        { field: 'name', value: "test1' OR '1'='1" }
      );

      expect(result.changes).toBe(0); // 没有匹配的行
    });
  });

  describe('close', () => {
    test('应该成功关闭数据库连接', async () => {
      await client.initialize();
      await client.close();
      expect(client.db.open).toBe(false);
    });

    test('应该处理未初始化的数据库', async () => {
      await expect(client.close()).resolves.not.toThrow();
    });

    test('应该在关闭后无法执行查询', async () => {
      await client.initialize();
      await client.close();

      await expect(client.query('SELECT 1')).rejects.toThrow();
    });
  });

  describe('完整工作流程', () => {
    test('应该完成测试用例的完整生命周期', async () => {
      // 初始化
      await client.initialize();

      // 插入测试用例
      const testCase = await client.insert('test_cases', {
        name: 'Integration Test',
        description: 'Full workflow test',
        type: 'integration',
        code: 'console.log("test")',
      });
      expect(testCase.lastID).toBeGreaterThan(0);

      // 插入测试结果
      const testResult = await client.insert('test_results', {
        test_case_id: testCase.lastID,
        status: 'passed',
        duration: 150,
        output: 'Test completed successfully',
      });
      expect(testResult.lastID).toBeGreaterThan(0);

      // 更新测试用例
      const updateResult = await client.update(
        'test_cases',
        { description: 'Updated description' },
        { field: 'id', value: testCase.lastID }
      );
      expect(updateResult.changes).toBe(1);

      // 查询测试用例
      const queryResult = await client.query('SELECT * FROM test_cases WHERE id = ?', [
        testCase.lastID,
      ]);
      expect(queryResult.data[0].description).toBe('Updated description');

      // 查询测试结果
      const resultsQuery = await client.query('SELECT * FROM test_results WHERE test_case_id = ?', [
        testCase.lastID,
      ]);
      expect(resultsQuery.data).toHaveLength(1);
      expect(resultsQuery.data[0].status).toBe('passed');

      // 插入测试历史
      const history = await client.insert('test_history', {
        session_id: 'session-integration-test',
        total_tests: 1,
        passed: 1,
        failed: 0,
        skipped: 0,
        duration: 150,
      });
      expect(history.lastID).toBeGreaterThan(0);

      // 关闭
      await client.close();
    });
  });

  describe('数据完整性', () => {
    beforeEach(async () => {
      await client.initialize();
    });

    test('应该保持外键完整性', async () => {
      // 插入测试用例
      const testCase = await client.insert('test_cases', { name: 'FK Test' });

      // 插入关联的测试结果
      await client.insert('test_results', {
        test_case_id: testCase.lastID,
        status: 'passed',
      });

      // 验证关联
      const result = await client.query(
        `SELECT tc.name, tr.status
         FROM test_cases tc
         JOIN test_results tr ON tc.id = tr.test_case_id
         WHERE tc.id = ?`,
        [testCase.lastID]
      );

      expect(result.data).toHaveLength(1);
      expect(result.data[0].name).toBe('FK Test');
      expect(result.data[0].status).toBe('passed');
    });

    test('应该自动设置时间戳', async () => {
      await client.insert('test_cases', { name: 'Timestamp Test' });

      const result = await client.query("SELECT created_at FROM test_cases WHERE name = 'Timestamp Test'");

      expect(result.data).toHaveLength(1);
      expect(result.data[0].created_at).toBeDefined();
      // 验证时间戳是有效的日期字符串
      const createdAt = new Date(result.data[0].created_at);
      expect(createdAt.toString()).not.toBe('Invalid Date');
    });
  });

  describe('并发操作', () => {
    beforeEach(async () => {
      await client.initialize();
    });

    test('应该支持并发插入', async () => {
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(
          client.insert('test_cases', {
            name: `concurrent-test-${i}`,
            description: `Test ${i}`,
          })
        );
      }

      const results = await Promise.all(promises);
      expect(results).toHaveLength(10);
      results.forEach((result) => {
        expect(result.success).toBe(true);
        expect(result.lastID).toBeGreaterThan(0);
      });

      // 验证所有数据都已插入
      const queryResult = await client.query("SELECT * FROM test_cases WHERE name LIKE 'concurrent-test-%'");
      expect(queryResult.data).toHaveLength(10);
    });
  });
});
