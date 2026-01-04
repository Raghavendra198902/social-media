import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('scheduled_posts')
@Index(['platform', 'scheduledTime'])
export class ScheduledPost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  contentId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column()
  platform: string;

  @Column({ type: 'timestamp' })
  scheduledTime: Date;

  @Column({ default: 'pending' })
  status: string; // pending, processing, published, failed

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @CreateDateColumn()
  createdAt: Date;
}
