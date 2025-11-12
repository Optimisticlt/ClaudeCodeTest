/**
 * Skills 注册表
 * 管理所有测试技能
 */

const fs = require('fs').promises;
const path = require('path');

class SkillRegistry {
  constructor(config) {
    this.config = config;
    this.skills = new Map();
    this.registry = null;
  }

  /**
   * 加载所有技能
   */
  async loadAll() {
    // 加载技能注册表
    const registryPath = path.join(process.cwd(), 'skills', 'registry.json');
    const registryData = await fs.readFile(registryPath, 'utf-8');
    this.registry = JSON.parse(registryData);

    // 加载每个技能
    for (const skillDef of this.registry.skills) {
      await this.loadSkill(skillDef);
    }

    console.log(`已加载 ${this.skills.size} 个技能`);
  }

  /**
   * 加载单个技能
   */
  async loadSkill(skillDef) {
    try {
      const skillPath = path.join(
        process.cwd(),
        'skills',
        skillDef.entry
      );
      const SkillClass = require(skillPath);
      const skill = new SkillClass(skillDef);

      this.skills.set(skillDef.id, skill);
      console.log(`已加载技能: ${skillDef.name}`);
    } catch (error) {
      console.error(`加载技能失败 ${skillDef.id}:`, error.message);
    }
  }

  /**
   * 获取技能
   */
  get(skillId) {
    const skill = this.skills.get(skillId);
    if (!skill) {
      throw new Error(`技能不存在: ${skillId}`);
    }
    return skill;
  }

  /**
   * 列出所有技能
   */
  list() {
    return Array.from(this.skills.values()).map((skill) => ({
      id: skill.id,
      name: skill.name,
      description: skill.description,
      capabilities: skill.capabilities,
    }));
  }

  /**
   * 检查技能是否存在
   */
  has(skillId) {
    return this.skills.has(skillId);
  }
}

module.exports = SkillRegistry;
