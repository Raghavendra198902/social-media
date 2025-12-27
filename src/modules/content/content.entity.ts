import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('content_master')
@Index(['platform', 'status'])
export class Content {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  topic: string;

  @Column({ type: 'varchar' })
  platform: string;

  @Column({ type: 'text' })
  body: string;

  @Column({ type: 'simple-array', nullable: true })
  hashtags: string[];

  @Column({ nullable: true })
  mediaType: string;

  @Column({ type: 'uuid', nullable: true })
  mediaId: string;

  @Column({ type: 'varchar', default: 'draft' })
  status: string; // draft, generated, approved, scheduled, posted

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;
}
