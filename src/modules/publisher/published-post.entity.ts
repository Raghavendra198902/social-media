import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('published_posts')
@Index(['platform', 'publishedAt'])
export class PublishedPost {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  contentId: string; // Changed from uuid to string to support any content ID

  @Column({ type: 'uuid', nullable: true })
  userId: string;

  @Column()
  platform: string;

  @Column({ nullable: true })
  platformPostId: string; // New field for platform-specific post ID

  @Column({ nullable: true })
  externalId: string; // Platform's post ID (legacy)

  @Column({ type: 'text', nullable: true })
  content: string;

  @Column({ type: 'jsonb', nullable: true })
  hashtags: string[];

  @Column({ type: 'jsonb', nullable: true })
  mediaUrls: string[];

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @Column({ type: 'text', nullable: true })
  errorMessage: string;

  @Column({ type: 'timestamp' })
  publishedAt: Date;

  @Column({ default: 'active' })
  status: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}
