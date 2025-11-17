/**
 * 配置管理器
 * 负责加载和管理平台配置
 */

const fs = require('fs');
const path = require('path');

class ConfigManager {
  constructor() {
    this.config = null;
    this.configPath = path.join(process.cwd(), 'config.json');
    this.exampleConfigPath = path.join(process.cwd(), 'config.example.json');
  }

  /**
   * 加载配置
   */
  load() {
    try {
      // 检查是否存在 config.json
      if (!fs.existsSync(this.configPath)) {
        console.log('⚠️  未找到 config.json，使用默认配置');

        // 如果存在示例配置，复制一份
        if (fs.existsSync(this.exampleConfigPath)) {
          console.log('💡 提示: 可以复制 config.example.json 为 config.json 并修改配置');
        }

        // 使用默认配置
        this.config = this.getDefaultConfig();
        return this.config;
      }

      // 读取配置文件
      const configData = fs.readFileSync(this.configPath, 'utf-8');
      this.config = JSON.parse(configData);

      // 合并默认配置（处理缺失的字段）
      this.config = this.mergeWithDefaults(this.config);

      console.log('✅ 配置加载成功');
      return this.config;

    } catch (error) {
      console.error('❌ 配置加载失败:', error.message);
      console.log('   使用默认配置');
      this.config = this.getDefaultConfig();
      return this.config;
    }
  }

  /**
   * 获取配置
   */
  get(key) {
    if (!this.config) {
      this.load();
    }

    if (!key) {
      return this.config;
    }

    // 支持点号分隔的路径，如 'auth.username'
    const keys = key.split('.');
    let value = this.config;

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return undefined;
      }
    }

    return value;
  }

  /**
   * 设置配置
   */
  set(key, value) {
    if (!this.config) {
      this.load();
    }

    const keys = key.split('.');
    let current = this.config;

    // 遍历到倒数第二层
    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (!(k in current) || typeof current[k] !== 'object') {
        current[k] = {};
      }
      current = current[k];
    }

    // 设置最后一层的值
    current[keys[keys.length - 1]] = value;
  }

  /**
   * 保存配置到文件
   */
  save() {
    try {
      const configData = JSON.stringify(this.config, null, 2);
      fs.writeFileSync(this.configPath, configData, 'utf-8');
      console.log('✅ 配置已保存');
      return true;
    } catch (error) {
      console.error('❌ 配置保存失败:', error.message);
      return false;
    }
  }

  /**
   * 获取默认配置
   */
  getDefaultConfig() {
    return {
      server: {
        port: 3000,
        host: 'localhost',
      },
      browser: {
        type: 'chromium',
        headless: false,
        slowMo: 500,
        channel: null,
        viewport: {
          width: 1280,
          height: 720,
        },
      },
      crawler: {
        maxDepth: 3,
        maxPages: 50,
        timeout: 30000,
        followExternalLinks: false,
      },
      auth: {
        enabled: false,
        username: '',
        password: '',
        loginUrl: '',
        usernameSelector: '#username',
        passwordSelector: '#password',
        submitSelector: 'button[type="submit"]',
        successIndicator: {
          type: 'url', // 'url' | 'element' | 'text'
          value: '/dashboard',
        },
      },
      testExecution: {
        retryOnFailure: false,
        maxRetries: 1,
        delayBetweenTests: 0,
        screenshotOnFailure: true,
        videoRecording: true,
      },
      reporting: {
        formats: ['html', 'json', 'markdown'],
        outputDir: 'data/reports',
        screenshotDir: 'data/screenshots',
        videoDir: 'data/videos',
      },
      customTestCases: {
        dataFile: 'data/custom-test-cases.json',
        autoMerge: true,
      },
    };
  }

  /**
   * 合并默认配置
   */
  mergeWithDefaults(userConfig) {
    const defaultConfig = this.getDefaultConfig();
    return this.deepMerge(defaultConfig, userConfig);
  }

  /**
   * 深度合并对象
   */
  deepMerge(target, source) {
    const result = { ...target };

    for (const key in source) {
      if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
        result[key] = this.deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }

    return result;
  }

  /**
   * 检查认证配置是否启用
   */
  isAuthEnabled() {
    return this.get('auth.enabled') === true;
  }

  /**
   * 获取认证配置
   */
  getAuthConfig() {
    return this.get('auth');
  }
}

// 导出单例
module.exports = new ConfigManager();
