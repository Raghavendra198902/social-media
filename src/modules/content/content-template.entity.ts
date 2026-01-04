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

@Entity('content_templates')
export class ContentTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', nullable: true })
  userId: string; // null for system templates

  @Column()
  name: string;

  @Column({ type: 'text' })
  description: string;

  @Column()
  category: string; // announcement, promotion, engagement, educational, etc.

  @Column({ type: 'text' })
  template: string; // Template with placeholders like {{topic}}, {{cta}}, etc.

  @Column({ type: 'simple-array', nullable: true })
  platforms: string[]; // linkedin, x, instagram, all

  @Column({ type: 'jsonb', nullable: true })
  variables: Record<string, any>; // Available variables and their descriptions

  @Column({ type: 'text', nullable: true })
  exampleOutput: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isSystem: boolean; // System templates vs user-created

  @Column({ type: 'int', default: 0 })
  usageCount: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>; // Additional settings

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
