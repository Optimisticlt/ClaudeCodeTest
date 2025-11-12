/**
 * 数据库 MCP 客户端
 */

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs').promises;

class DatabaseClient {
  constructor() {
    this.db = null;
    this.dbPath = path.join(process.cwd(), 'data', 'platform.db');
    // 允许的表名（白名单）
    this.allowedTables = ['test_cases', 'test_results', 'test_history'];
    // 允许的列名（白名单）
    this.allowedColumns = {
      test_cases: ['id', 'name', 'description', 'type', 'code', 'created_at', 'updated_at'],
      test_results: ['id', 'test_case_id', 'status', 'duration', 'error_message', 'output', 'executed_at'],
      test_history: ['id', 'session_id', 'total_tests', 'passed', 'failed', 'skipped', 'duration', 'executed_at'],
    };
  }

  /**
   * 验证表名
   * @param {string} table - 表名
   * @throws {Error} 表名无效时抛出错误
   */
  validateTable(table) {
    if (!this.allowedTables.includes(table)) {
      throw new Error(`无效的表名: ${table}`);
    }
  }

  /**
   * 验证列名
   * @param {string} table - 表名
   * @param {string[]} columns - 列名数组
   * @throws {Error} 列名无效时抛出错误
   */
  validateColumns(table, columns) {
    const allowedCols = this.allowedColumns[table] || [];
    const invalidCols = columns.filter((col) => !allowedCols.includes(col));

    if (invalidCols.length > 0) {
      throw new Error(`表 ${table} 包含无效的列名: ${invalidCols.join(', ')}`);
    }
  }

  /**
   * 初始化数据库连接
   */
  async initialize() {
    // 确保数据目录存在
    await fs.mkdir(path.dirname(this.dbPath), { recursive: true });

    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database(this.dbPath, async (err) => {
        if (err) {
          reject(err);
        } else {
          await this.createTables();
          resolve();
        }
      });
    });
  }

  /**
   * 创建数据表
   */
  async createTables() {
    const tables = [
      `CREATE TABLE IF NOT EXISTS test_cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        type TEXT,
        code TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
      `CREATE TABLE IF NOT EXISTS test_results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        test_case_id INTEGER,
        status TEXT,
        duration INTEGER,
        error_message TEXT,
        output TEXT,
        executed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (test_case_id) REFERENCES test_cases(id)
      )`,
      `CREATE TABLE IF NOT EXISTS test_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT,
        total_tests INTEGER,
        passed INTEGER,
        failed INTEGER,
        skipped INTEGER,
        duration INTEGER,
        executed_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )`,
    ];

    for (const sql of tables) {
      await this.run(sql);
    }
  }

  /**
   * 执行查询
   */
  async query(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve({ success: true, data: rows });
        }
      });
    });
  }

  /**
   * 执行插入/更新/删除
   */
  async run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) {
          reject(err);
        } else {
          resolve({
            success: true,
            lastID: this.lastID,
            changes: this.changes,
          });
        }
      });
    });
  }

  /**
   * 插入数据
   * @param {string} table - 表名
   * @param {Object} data - 要插入的数据
   * @returns {Promise<Object>} 插入结果
   */
  async insert(table, data) {
    // 验证表名和列名
    this.validateTable(table);
    const keys = Object.keys(data);
    this.validateColumns(table, keys);

    const values = Object.values(data);
    const placeholders = keys.map(() => '?').join(', ');

    const sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`;
    return await this.run(sql, values);
  }

  /**
   * 更新数据
   * @param {string} table - 表名
   * @param {Object} data - 要更新的数据
   * @param {Object} condition - 更新条件 {field, value}
   * @returns {Promise<Object>} 更新结果
   */
  async update(table, data, condition) {
    // 验证表名和列名
    this.validateTable(table);
    const keys = Object.keys(data);
    this.validateColumns(table, keys);

    // 验证条件字段
    if (condition && condition.field) {
      this.validateColumns(table, [condition.field]);
    }

    const sets = keys.map((key) => `${key} = ?`).join(', ');
    const values = Object.values(data);

    let sql = `UPDATE ${table} SET ${sets}`;
    if (condition) {
      sql += ` WHERE ${condition.field} = ?`;
      values.push(condition.value);
    }

    return await this.run(sql, values);
  }

  /**
   * 关闭数据库连接
   */
  async close() {
    return new Promise((resolve, reject) => {
      if (this.db) {
        this.db.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      } else {
        resolve();
      }
    });
  }
}

// 创建并初始化单例实例
const client = new DatabaseClient();
client.initialize().catch(console.error);

module.exports = client;
