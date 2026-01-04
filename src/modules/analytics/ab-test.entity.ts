import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('ab_tests')
export class ABTest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column()
  platform: string;

  @Column()
  status: string; // active, completed, paused

  @Column({ type: 'jsonb' })
  variantA: Record<string, any>; // First variant configuration

  @Column({ type: 'jsonb' })
  variantB: Record<string, any>; // Second variant configuration

  @Column({ type: 'int', default: 0 })
  variantAViews: number;

  @Column({ type: 'int', default: 0 })
  variantBViews: number;

  @Column({ type: 'int', default: 0 })
  variantAEngagements: number;

  @Column({ type: 'int', default: 0 })
  variantBEngagements: number;

  @Column({ type: 'float', default: 0 })
  variantARate: number;

  @Column({ type: 'float', default: 0 })
  variantBRate: number;

  @Column({ nullable: true })
  winningVariant: string; // 'A', 'B', or null

  @Column({ type: 'float', nullable: true })
  confidenceLevel: number;

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

@Entity('ab_test_results')
export class ABTestResult {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => ABTest)
  @JoinColumn({ name: 'test_id' })
  test: ABTest;

  @Column({ name: 'test_id' })
  testId: string;

  @Column()
  variant: string; // 'A' or 'B'

  @Column({ type: 'text' })
  content: string;

  @Column({ nullable: true })
  postId: string;

  @Column({ type: 'int', default: 0 })
  views: number;

  @Column({ type: 'int', default: 0 })
  likes: number;

  @Column({ type: 'int', default: 0 })
  comments: number;

  @Column({ type: 'int', default: 0 })
  shares: number;

  @Column({ type: 'float', default: 0 })
  engagementRate: number;

  @Column({ type: 'timestamp' })
  publishedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
