/**
 * 测试数据生成器 Skill
 */

class TestDataGenerator {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.description = config.description;
    this.capabilities = config.capabilities;
  }

  async execute(options) {
    const { type, schema, count = 1 } = options;

    const data = [];
    for (let i = 0; i < count; i++) {
      data.push(this.generateData(type, schema));
    }

    return {
      success: true,
      data,
      count: data.length,
    };
  }

  generateData(type, schema) {
    switch (type) {
      case 'user':
        return this.generateUserData();
      case 'product':
        return this.generateProductData();
      case 'custom':
        return this.generateCustomData(schema);
      default:
        return this.generateRandomData();
    }
  }

  generateUserData() {
    return {
      id: Math.floor(Math.random() * 10000),
      name: `用户${Math.floor(Math.random() * 1000)}`,
      email: `user${Math.floor(Math.random() * 1000)}@test.com`,
      age: Math.floor(Math.random() * 60) + 18,
      createdAt: new Date().toISOString(),
    };
  }

  generateProductData() {
    return {
      id: Math.floor(Math.random() * 10000),
      name: `产品${Math.floor(Math.random() * 1000)}`,
      price: (Math.random() * 1000).toFixed(2),
      stock: Math.floor(Math.random() * 100),
      category: ['电子', '服装', '食品', '图书'][Math.floor(Math.random() * 4)],
    };
  }

  generateCustomData(schema) {
    const data = {};
    for (const [key, type] of Object.entries(schema)) {
      data[key] = this.generateValueByType(type);
    }
    return data;
  }

  generateValueByType(type) {
    switch (type) {
      case 'string':
        return `测试字符串${Math.random().toString(36).substring(7)}`;
      case 'number':
        return Math.floor(Math.random() * 1000);
      case 'boolean':
        return Math.random() > 0.5;
      case 'date':
        return new Date().toISOString();
      default:
        return null;
    }
  }

  generateRandomData() {
    return {
      randomString: Math.random().toString(36).substring(7),
      randomNumber: Math.floor(Math.random() * 1000),
      randomBoolean: Math.random() > 0.5,
    };
  }
}

module.exports = TestDataGenerator;
