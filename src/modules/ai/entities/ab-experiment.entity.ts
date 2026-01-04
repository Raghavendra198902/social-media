import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/user.entity';

@Entity('experiments')
export class ABExperiment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: ['draft', 'running', 'paused', 'completed', 'cancelled'],
    default: 'draft',
  })
  status: string;

  @Column()
  goal: string; // maximize_engagement, maximize_reach, etc.

  @Column()
  primaryMetric: string; // likes, comments, shares, etc.

  @Column({ type: 'simple-array', nullable: true })
  secondaryMetrics: string[];

  @Column()
  variationType: string; // headline, body, cta, etc.

  @Column()
  platform: string; // linkedin, twitter, etc.

  @Column({ type: 'timestamp', nullable: true })
  startDate: Date;

  @Column({ type: 'timestamp', nullable: true })
  endDate: Date;

  @Column({ type: 'int', nullable: true })
  minDurationDays: number;

  @Column({ type: 'float', default: 0.95 })
  confidenceLevel: number;

  @Column({ type: 'int', default: 100 })
  minimumSampleSize: number;

  @Column({ type: 'uuid', nullable: true })
  winnerVariantId: string;

  @Column({ type: 'float', nullable: true })
  winnerImprovement: number;

  @Column({ type: 'float', nullable: true })
  winnerConfidence: number;

  @OneToMany(() => ExperimentVariant, (variant) => variant.experiment, {
    cascade: true,
  })
  variants: ExperimentVariant[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;
}

@Entity('experiment_variants')
export class ExperimentVariant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  experimentId: string;

  @ManyToOne(() => ABExperiment, (experiment) => experiment.variants)
  @JoinColumn({ name: 'experimentId' })
  experiment: ABExperiment;

  @Column()
  name: string;

  @Column({ default: false })
  isControl: boolean;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', nullable: true })
  headline: string;

  @Column({ type: 'text', nullable: true })
  body: string;

  @Column({ type: 'text', nullable: true })
  cta: string;

  @Column({ type: 'simple-array', nullable: true })
  hashtags: string[];

  @Column({ nullable: true })
  imageUrl: string;

  @Column({ type: 'float', default: 50 })
  trafficAllocation: number; // percentage

  @Column({ nullable: true })
  platform: string;

  @Column({ type: 'timestamp', nullable: true })
  scheduledTime: Date;

  @Column({ type: 'simple-array', nullable: true })
  targetAudience: string[];

  @OneToMany(() => VariantMetrics, (metrics) => metrics.variant, {
    cascade: true,
  })
  metrics: VariantMetrics[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

@Entity('variant_metrics')
export class VariantMetrics {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  variantId: string;

  @ManyToOne(() => ExperimentVariant, (variant) => variant.metrics)
  @JoinColumn({ name: 'variantId' })
  variant: ExperimentVariant;

  @Column({ type: 'int', default: 0 })
  impressions: number;

  @Column({ type: 'int', default: 0 })
  likes: number;

  @Column({ type: 'int', default: 0 })
  comments: number;

  @Column({ type: 'int', default: 0 })
  shares: number;

  @Column({ type: 'int', default: 0 })
  clicks: number;

  @Column({ type: 'int', default: 0 })
  reach: number;

  @Column({ type: 'float', default: 0 })
  engagementRate: number;

  @Column({ type: 'float', default: 0 })
  conversionRate: number;

  @Column({ type: 'int', default: 0 })
  conversions: number;

  @Column({ type: 'float', nullable: true })
  costPerEngagement: number;

  @CreateDateColumn()
  collectedAt: Date;
}
