import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('user_preferences')
export class UserPreference {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  // Content Style Preferences
  @Column({ default: 'professional' })
  contentTone: string; // professional, casual, friendly, formal, humorous

  @Column({ default: 'medium' })
  contentLength: string; // short, medium, long

  @Column({ type: 'simple-array', nullable: true })
  preferredTopics: string[]; // Array of topic IDs or keywords

  @Column({ type: 'simple-array', nullable: true })
  excludedTopics: string[]; // Topics to avoid

  @Column({ default: true })
  useEmojis: boolean;

  @Column({ default: true })
  useHashtags: boolean;

  @Column({ type: 'int', default: 5 })
  maxHashtags: number;

  // Platform-specific preferences
  @Column({ type: 'jsonb', nullable: true })
  linkedinPreferences: Record<string, any>; // Custom LinkedIn settings

  @Column({ type: 'jsonb', nullable: true })
  xPreferences: Record<string, any>; // Custom X/Twitter settings

  @Column({ type: 'jsonb', nullable: true })
  instagramPreferences: Record<string, any>; // Custom Instagram settings

  // Scheduling Preferences
  @Column({ type: 'simple-array', nullable: true })
  preferredPostTimes: string[]; // e.g., ['09:00', '14:00', '18:00']

  @Column({ type: 'simple-array', nullable: true })
  preferredPostDays: string[]; // e.g., ['monday', 'wednesday', 'friday']

  @Column({ default: 'UTC' })
  timezone: string;

  // AI Preferences
  @Column({ type: 'float', default: 0.7 })
  creativityLevel: number; // 0.0 - 1.0 (maps to temperature)

  @Column({ default: false })
  enableABTesting: boolean;

  @Column({ default: 'english' })
  contentLanguage: string;

  @Column({ type: 'simple-array', nullable: true })
  brandKeywords: string[]; // Keywords to include

  @Column({ type: 'simple-array', nullable: true })
  brandVoice: string[]; // Voice characteristics

  // Notification Preferences
  @Column({ default: true })
  emailNotifications: boolean;

  @Column({ default: false })
  webhookEnabled: boolean;

  @Column({ nullable: true })
  webhookUrl: string;

  @Column({ type: 'simple-array', nullable: true })
  webhookEvents: string[]; // post_published, post_failed, etc.

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
