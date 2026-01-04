import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserPreference } from './user-preference.entity';
import { UpdatePreferenceDto } from './dto/update-preference.dto';

@Injectable()
export class PreferencesService {
  constructor(
    @InjectRepository(UserPreference)
    private readonly preferenceRepository: Repository<UserPreference>,
  ) {}

  async getPreferences(userId: string): Promise<UserPreference> {
    let preferences = await this.preferenceRepository.findOne({
      where: { userId },
    });

    // Create default preferences if not exist
    if (!preferences) {
      preferences = await this.createDefaultPreferences(userId);
    }

    return preferences;
  }

  async updatePreferences(
    userId: string,
    updateDto: UpdatePreferenceDto,
  ): Promise<UserPreference> {
    let preferences = await this.preferenceRepository.findOne({
      where: { userId },
    });

    if (!preferences) {
      preferences = await this.createDefaultPreferences(userId);
    }

    Object.assign(preferences, updateDto);
    return this.preferenceRepository.save(preferences);
  }

  async createDefaultPreferences(userId: string): Promise<UserPreference> {
    const preferences = this.preferenceRepository.create({
      userId,
      contentTone: 'professional',
      contentLength: 'medium',
      useEmojis: true,
      useHashtags: true,
      maxHashtags: 5,
      creativityLevel: 0.7,
      contentLanguage: 'english',
      timezone: 'UTC',
      emailNotifications: true,
      webhookEnabled: false,
      enableABTesting: false,
    });

    return this.preferenceRepository.save(preferences);
  }

  async resetPreferences(userId: string): Promise<UserPreference> {
    await this.preferenceRepository.delete({ userId });
    return this.createDefaultPreferences(userId);
  }

  async getPreferencesByTone(tone: string): Promise<UserPreference[]> {
    return this.preferenceRepository.find({
      where: { contentTone: tone },
    });
  }

  async getUsersWithABTestingEnabled(): Promise<UserPreference[]> {
    return this.preferenceRepository.find({
      where: { enableABTesting: true },
    });
  }

  async getUsersWithWebhooks(): Promise<UserPreference[]> {
    return this.preferenceRepository.find({
      where: { webhookEnabled: true },
    });
  }
}
