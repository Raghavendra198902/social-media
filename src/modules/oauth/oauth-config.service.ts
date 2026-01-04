import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OAuthConfig } from '../../common/entities/oauth-config.entity';

@Injectable()
export class OAuthConfigService {
  constructor(
    @InjectRepository(OAuthConfig)
    private configRepository: Repository<OAuthConfig>,
  ) {}

  async getConfig(): Promise<OAuthConfig> {
    const configs = await this.configRepository.find({ order: { createdAt: 'DESC' }, take: 1 });
    if (configs.length > 0) {
      return configs[0];
    }
    
    // Return empty config if none exists
    return {
      id: '',
      linkedin: { clientId: '', clientSecret: '', redirectUri: '' },
      x: { apiKey: '', apiSecret: '', accessToken: '', accessSecret: '' },
      instagram: { clientId: '', clientSecret: '', redirectUri: '' },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  }

  async saveConfig(config: Partial<OAuthConfig>): Promise<OAuthConfig> {
    const existing = await this.configRepository.find({ order: { createdAt: 'DESC' }, take: 1 });
    
    if (existing.length > 0) {
      // Update existing
      await this.configRepository.update(existing[0].id, config);
      return this.configRepository.findOne({ where: { id: existing[0].id } });
    } else {
      // Create new
      const newConfig = this.configRepository.create(config);
      return this.configRepository.save(newConfig);
    }
  }
}
