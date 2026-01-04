import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('oauth_configs')
export class OAuthConfig {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'jsonb', nullable: true })
  linkedin: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  x: {
    apiKey: string;
    apiSecret: string;
    accessToken: string;
    accessSecret: string;
  };

  @Column({ type: 'jsonb', nullable: true })
  instagram: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
