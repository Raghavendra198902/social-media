import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/user.entity';

@Entity('topic_history')
@Index(['userId', 'usedAt'])
export class TopicHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column()
  topic: string;

  @Column()
  platform: string;

  @Column({ name: 'used_at' })
  usedAt: Date;

  @Column({ type: 'int', default: 0 })
  likes: number;

  @Column({ type: 'int', default: 0 })
  comments: number;

  @Column({ type: 'int', default: 0 })
  shares: number;

  @Column({ type: 'float', default: 0 })
  engagementRate: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

@Entity('topic_trends')
export class TopicTrend {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  topic: string;

  @Column()
  category: string;

  @Column({ type: 'float', default: 0 })
  trendScore: number;

  @Column({ type: 'int', default: 0 })
  totalUses: number;

  @Column({ type: 'float', default: 0 })
  avgEngagement: number;

  @Column({ type: 'simple-array', nullable: true })
  relatedTopics: string[];

  @Column({ type: 'simple-array', nullable: true })
  suggestedHashtags: string[];

  @Column({ type: 'timestamp', nullable: true })
  lastUsed: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'updated_at', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt: Date;
}
