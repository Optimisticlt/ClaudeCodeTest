/**
 * 文件系统 MCP 客户端测试
 */

const path = require('path');
const fs = require('fs').promises;

// 测试目录
const TEST_DIR = path.join(process.cwd(), 'data', 'fs-test');
const TEST_FILE = path.join(TEST_DIR, 'test-file.txt');

describe('FilesystemClient', () => {
  let FilesystemClient;
  let client;

  beforeAll(async () => {
    // 确保测试目录存在
    await fs.mkdir(TEST_DIR, { recursive: true });
  });

  beforeEach(() => {
    // 动态导入 FilesystemClient
    jest.resetModules();
    const FilesystemClientClass = require('../src/core/mcp/clients/filesystem-client').constructor;
    client = new FilesystemClientClass();
  });

  afterEach(async () => {
    // 清理测试文件和目录
    try {
      const files = await fs.readdir(TEST_DIR);
      for (const file of files) {
        const filePath = path.join(TEST_DIR, file);
        const stat = await fs.stat(filePath);
        if (stat.isDirectory()) {
          // 递归删除目录
          await fs.rm(filePath, { recursive: true, force: true });
        } else {
          await fs.unlink(filePath);
        }
      }
    } catch (err) {
      // 忽略错误
    }
  });

  afterAll(async () => {
    // 清理测试目录
    try {
      await fs.rmdir(TEST_DIR);
    } catch (err) {
      // 忽略错误
    }
  });

  describe('构造函数', () => {
    test('应该正确初始化基础路径', () => {
      expect(client.basePath).toBe(process.cwd());
    });

    test('应该设置允许的路径列表', () => {
      expect(client.allowedPaths).toHaveLength(3);
      expect(client.allowedPaths[0]).toContain('data');
      expect(client.allowedPaths[1]).toContain('tests');
      expect(client.allowedPaths[2]).toContain('src');
    });
  });

  describe('validatePath', () => {
    test('应该允许访问 data 目录', () => {
      expect(() => client.validatePath('data/test.txt')).not.toThrow();
    });

    test('应该允许访问 tests 目录', () => {
      expect(() => client.validatePath('tests/test.js')).not.toThrow();
    });

    test('应该允许访问 src 目录', () => {
      expect(() => client.validatePath('src/index.js')).not.toThrow();
    });

    test('应该返回完整路径', () => {
      const fullPath = client.validatePath('data/test.txt');
      expect(fullPath).toContain('data');
      expect(fullPath).toContain('test.txt');
      expect(path.isAbsolute(fullPath)).toBe(true);
    });

    test('应该拒绝目录遍历攻击 - 使用 ../', () => {
      expect(() => client.validatePath('../../../etc/passwd')).toThrow('路径访问被拒绝');
    });

    test('应该拒绝目录遍历攻击 - 多层 ../', () => {
      expect(() => client.validatePath('data/../../config/secret.json')).toThrow();
    });

    test('应该拒绝访问未授权目录', () => {
      expect(() => client.validatePath('config/secret.json')).toThrow('不在允许的目录中');
    });

    test('应该拒绝访问系统目录', () => {
      expect(() => client.validatePath('node_modules/package/index.js')).toThrow(
        '不在允许的目录中'
      );
    });

    test('应该拒绝绝对路径访问 - Unix 风格', () => {
      expect(() => client.validatePath('/etc/passwd')).toThrow('路径访问被拒绝');
    });

    test('应该拒绝绝对路径访问 - Windows 风格', () => {
      expect(() => client.validatePath('C:\\Windows\\System32')).toThrow('路径访问被拒绝');
    });
  });

  describe('read', () => {
    test('应该成功读取存在的文件', async () => {
      // 创建测试文件
      const testContent = 'Hello, World!';
      await fs.writeFile(TEST_FILE, testContent);

      const result = await client.read('data/fs-test/test-file.txt');

      expect(result.success).toBe(true);
      expect(result.content).toBe(testContent);
      expect(result.size).toBe(Buffer.byteLength(testContent));
      expect(result.path).toBe('data/fs-test/test-file.txt');
    });

    test('应该返回正确的文件大小', async () => {
      const testContent = '测试内容 Test Content 🚀';
      await fs.writeFile(TEST_FILE, testContent);

      const result = await client.read('data/fs-test/test-file.txt');

      expect(result.success).toBe(true);
      expect(result.size).toBe(Buffer.byteLength(testContent));
    });

    test('应该处理不存在的文件', async () => {
      const result = await client.read('data/fs-test/nonexistent.txt');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('应该拒绝读取未授权路径', async () => {
      const result = await client.read('../config/secret.json');

      expect(result.success).toBe(false);
      expect(result.error).toContain('路径访问被拒绝');
    });

    test('应该正确读取 UTF-8 编码文件', async () => {
      const testContent = '中文测试 English Test 🎉';
      await fs.writeFile(TEST_FILE, testContent, 'utf-8');

      const result = await client.read('data/fs-test/test-file.txt');

      expect(result.success).toBe(true);
      expect(result.content).toBe(testContent);
    });
  });

  describe('write', () => {
    test('应该成功写入文件', async () => {
      const testContent = 'Test content';

      const result = await client.write('data/fs-test/write-test.txt', testContent);

      expect(result.success).toBe(true);
      expect(result.path).toBe('data/fs-test/write-test.txt');
      expect(result.size).toBe(Buffer.byteLength(testContent));

      // 验证文件已写入
      const writtenContent = await fs.readFile(
        path.join(TEST_DIR, 'write-test.txt'),
        'utf-8'
      );
      expect(writtenContent).toBe(testContent);
    });

    test('应该自动创建不存在的父目录', async () => {
      const nestedPath = 'data/fs-test/nested/dir/file.txt';
      const testContent = 'Nested file content';

      const result = await client.write(nestedPath, testContent);

      expect(result.success).toBe(true);

      // 验证文件已创建
      const fullPath = path.join(process.cwd(), nestedPath);
      const exists = await fs
        .access(fullPath)
        .then(() => true)
        .catch(() => false);
      expect(exists).toBe(true);

      // 清理嵌套目录
      await fs.unlink(fullPath);
      await fs.rmdir(path.join(TEST_DIR, 'nested', 'dir'));
      await fs.rmdir(path.join(TEST_DIR, 'nested'));
    });

    test('应该覆盖已存在的文件', async () => {
      const filePath = 'data/fs-test/overwrite.txt';
      await client.write(filePath, 'Original content');

      const newContent = 'New content';
      const result = await client.write(filePath, newContent);

      expect(result.success).toBe(true);

      // 验证内容已更新
      const content = await fs.readFile(path.join(TEST_DIR, 'overwrite.txt'), 'utf-8');
      expect(content).toBe(newContent);
    });

    test('应该拒绝写入未授权路径', async () => {
      const result = await client.write('../config/evil.txt', 'malicious content');

      expect(result.success).toBe(false);
      expect(result.error).toContain('路径访问被拒绝');
    });

    test('应该正确处理 UTF-8 内容', async () => {
      const testContent = '中文内容 😊 English';

      const result = await client.write('data/fs-test/utf8.txt', testContent);

      expect(result.success).toBe(true);

      // 验证编码正确
      const content = await fs.readFile(path.join(TEST_DIR, 'utf8.txt'), 'utf-8');
      expect(content).toBe(testContent);
    });

    test('应该处理空内容', async () => {
      const result = await client.write('data/fs-test/empty.txt', '');

      expect(result.success).toBe(true);
      expect(result.size).toBe(0);
    });
  });

  describe('list', () => {
    beforeEach(async () => {
      // 创建测试文件和目录
      await fs.writeFile(path.join(TEST_DIR, 'file1.txt'), 'content1');
      await fs.writeFile(path.join(TEST_DIR, 'file2.js'), 'content2');
      await fs.mkdir(path.join(TEST_DIR, 'subdir'), { recursive: true });
    });

    test('应该列出目录中的所有文件和子目录', async () => {
      const result = await client.list('data/fs-test');

      expect(result.success).toBe(true);
      expect(result.files).toHaveLength(3);
      expect(result.path).toBe('data/fs-test');
    });

    test('应该正确标识文件类型', async () => {
      const result = await client.list('data/fs-test');

      const file1 = result.files.find((f) => f.name === 'file1.txt');
      const subdir = result.files.find((f) => f.name === 'subdir');

      expect(file1.type).toBe('file');
      expect(subdir.type).toBe('directory');
    });

    test('应该返回完整的相对路径', async () => {
      const result = await client.list('data/fs-test');

      const file1 = result.files.find((f) => f.name === 'file1.txt');
      // 使用 path.normalize 处理跨平台路径差异
      expect(file1.path).toBe(path.join('data', 'fs-test', 'file1.txt'));
    });

    test('应该处理空目录', async () => {
      const emptyDir = path.join(TEST_DIR, 'empty');
      await fs.mkdir(emptyDir, { recursive: true });

      const result = await client.list('data/fs-test/empty');

      expect(result.success).toBe(true);
      expect(result.files).toHaveLength(0);

      await fs.rmdir(emptyDir);
    });

    test('应该处理不存在的目录', async () => {
      const result = await client.list('data/fs-test/nonexistent');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('应该拒绝列出未授权目录', async () => {
      const result = await client.list('../config');

      expect(result.success).toBe(false);
      expect(result.error).toContain('路径访问被拒绝');
    });
  });

  describe('delete', () => {
    test('应该成功删除存在的文件', async () => {
      // 创建测试文件
      await fs.writeFile(TEST_FILE, 'content');

      const result = await client.delete('data/fs-test/test-file.txt');

      expect(result.success).toBe(true);
      expect(result.path).toBe('data/fs-test/test-file.txt');

      // 验证文件已删除
      const exists = await fs
        .access(TEST_FILE)
        .then(() => true)
        .catch(() => false);
      expect(exists).toBe(false);
    });

    test('应该处理不存在的文件', async () => {
      const result = await client.delete('data/fs-test/nonexistent.txt');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('应该拒绝删除未授权路径', async () => {
      const result = await client.delete('../config/important.json');

      expect(result.success).toBe(false);
      expect(result.error).toContain('路径访问被拒绝');
    });

    test('应该防止删除目录外的文件', async () => {
      const result = await client.delete('../../etc/passwd');

      expect(result.success).toBe(false);
      expect(result.error).toContain('路径访问被拒绝');
    });
  });

  describe('完整工作流程', () => {
    test('应该完成文件的完整生命周期', async () => {
      const filePath = 'data/fs-test/workflow-test.txt';
      const originalContent = 'Original content';
      const updatedContent = 'Updated content';

      // 写入文件
      const writeResult = await client.write(filePath, originalContent);
      expect(writeResult.success).toBe(true);

      // 读取文件
      const readResult1 = await client.read(filePath);
      expect(readResult1.success).toBe(true);
      expect(readResult1.content).toBe(originalContent);

      // 列出目录
      const listResult = await client.list('data/fs-test');
      expect(listResult.success).toBe(true);
      expect(listResult.files.some((f) => f.name === 'workflow-test.txt')).toBe(true);

      // 更新文件
      const updateResult = await client.write(filePath, updatedContent);
      expect(updateResult.success).toBe(true);

      // 再次读取
      const readResult2 = await client.read(filePath);
      expect(readResult2.success).toBe(true);
      expect(readResult2.content).toBe(updatedContent);

      // 删除文件
      const deleteResult = await client.delete(filePath);
      expect(deleteResult.success).toBe(true);

      // 验证已删除
      const readResult3 = await client.read(filePath);
      expect(readResult3.success).toBe(false);
    });
  });

  describe('安全性测试', () => {
    test('应该防止路径遍历 - 各种变体', async () => {
      const attacks = [
        '../../../etc/passwd',
        'data/../../../etc/passwd',
        'data/../../config/secret.json',
        '..\\..\\..\\windows\\system32',
        'data/..\\..\\..\\secret',
      ];

      for (const attack of attacks) {
        const readResult = await client.read(attack);
        expect(readResult.success).toBe(false);

        const writeResult = await client.write(attack, 'malicious');
        expect(writeResult.success).toBe(false);

        const deleteResult = await client.delete(attack);
        expect(deleteResult.success).toBe(false);
      }
    });

    test('应该防止访问敏感目录', async () => {
      const sensitivePaths = [
        'node_modules/package.json',
        '.env',
        '.git/config',
        'package.json',
      ];

      for (const sensitivePath of sensitivePaths) {
        const result = await client.read(sensitivePath);
        expect(result.success).toBe(false);
        expect(result.error).toContain('不在允许的目录中');
      }
    });

    test('应该拒绝绝对路径', async () => {
      const absolutePaths = ['/etc/passwd', 'C:\\Windows\\System32\\config', '/var/log/syslog'];

      for (const absPath of absolutePaths) {
        const result = await client.read(absPath);
        expect(result.success).toBe(false);
        expect(result.error).toContain('路径访问被拒绝');
      }
    });
  });

  describe('边界情况', () => {
    test('应该处理大文件', async () => {
      const largeContent = 'x'.repeat(1024 * 1024); // 1MB
      const filePath = 'data/fs-test/large-file.txt';

      const writeResult = await client.write(filePath, largeContent);
      expect(writeResult.success).toBe(true);
      expect(writeResult.size).toBe(largeContent.length);

      const readResult = await client.read(filePath);
      expect(readResult.success).toBe(true);
      expect(readResult.content.length).toBe(largeContent.length);
    });

    test('应该处理特殊字符文件名', async () => {
      const specialNames = ['file-with-dash.txt', 'file_with_underscore.txt', 'file.multiple.dots.txt'];

      for (const name of specialNames) {
        const filePath = `data/fs-test/${name}`;
        const result = await client.write(filePath, 'content');
        expect(result.success).toBe(true);
      }
    });

    test('应该处理空目录路径', async () => {
      // 测试根级别的允许目录
      const result = await client.list('data');
      expect(result.success).toBe(true);
      expect(result.files).toBeDefined();
    });
  });

  describe('错误处理', () => {
    test('应该优雅处理文件系统错误', async () => {
      // 尝试读取目录为文件
      const result = await client.read('data/fs-test');
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    test('应该处理权限错误', async () => {
      // 这个测试在某些系统上可能不适用,但我们仍然测试错误处理
      const result = await client.read('data/fs-test/../../../root/.ssh/id_rsa');
      expect(result.success).toBe(false);
    });
  });
});
