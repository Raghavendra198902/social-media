import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';

config();

export const typeOrmConfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT) || 5432,
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  database: process.env.DATABASE_NAME || 'social_media_ai',
  entities: [__dirname + '/../**/*.entity{.ts,.js}'],
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
  synchronize: process.env.NODE_ENV === 'development',
  logging: process.env.NODE_ENV === 'development' ? ['error', 'warn', 'migration'] : ['error'],
  
  // Connection pooling for production
  extra: {
    max: parseInt(process.env.DB_POOL_MAX) || 20, // Maximum pool size
    min: parseInt(process.env.DB_POOL_MIN) || 5,  // Minimum pool size
    idle: 10000, // Max idle time in ms before closing connection
    acquire: 30000, // Max time to acquire connection
    evict: 10000, // Eviction run interval
    connectionTimeoutMillis: 10000,
    idleTimeoutMillis: 30000,
    // SSL for production
    ssl: process.env.NODE_ENV === 'production' ? {
      rejectUnauthorized: process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false',
    } : false,
  },
  
  // Performance optimizations
  cache: {
    type: 'redis',
    options: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
    },
    duration: 60000, // 1 minute default cache
  },
};

export const AppDataSource = new DataSource(typeOrmConfig);
