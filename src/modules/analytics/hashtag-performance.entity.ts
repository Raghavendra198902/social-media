import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('hashtag_performance')
@Index(['hashtag', 'platform'])
export class HashtagPerformance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  hashtag: string;

  @Column()
  platform: string;

  @Column({ type: 'int', default: 0 })
  impressions: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  engagementRate: number;

  @Column({ type: 'timestamp', nullable: true })
  lastUsed: Date;

  @Column({ type: 'int', default: 0 })
  useCount: number;

  @CreateDateColumn()
  createdAt: Date;
}
