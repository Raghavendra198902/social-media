import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { join } from 'path';
import { WinstonModule } from 'nest-winston';
import helmet from 'helmet';
import * as compression from 'compression';
import { AppModule } from './app.module';
import { initSentry } from './common/config/sentry.config';
import { winstonConfig } from './common/config/logger.config';
import { SentryExceptionFilter } from './common/filters/sentry-exception.filter';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { MetricsInterceptor } from './common/interceptors/metrics.interceptor';
import { getHttpsOptions } from './https-options';

// Initialize Sentry before app creation
initSentry();

async function bootstrap() {
  const httpsOptions = getHttpsOptions();
  
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: WinstonModule.createLogger(winstonConfig),
    httpsOptions,
  });
  
  const configService = app.get(ConfigService);
  const port = configService.get('PORT') || 3000;
  const apiPrefix = configService.get('API_PREFIX') || 'api/v1';

  // Security headers
  app.use(helmet({
    contentSecurityPolicy: false, // Disable for Swagger
    crossOriginEmbedderPolicy: false,
  }));

  // Compression
  app.use(compression());

  // Global exception filter
  app.useGlobalFilters(new SentryExceptionFilter());

  // Global interceptors
  app.useGlobalInterceptors(new LoggingInterceptor());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Enable CORS with specific configuration
  app.enableCors({
    origin: ['https://192.168.1.9:3001', 'http://192.168.1.9:3001', 'https://localhost:3001', 'http://localhost:3001', 'http://localhost:3000'], // Frontend URLs
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  });

  // Serve static files from uploads directory
  // This makes /uploads/media/* accessible publicly
  app.useStaticAssets(join(__dirname, '..', 'uploads'), {
    prefix: '/uploads/',
    maxAge: '1d', // Cache for 1 day
  });

  // Set global prefix
  app.setGlobalPrefix(apiPrefix);

  // Swagger API Documentation
  const config = new DocumentBuilder()
    .setTitle('Daily AI Social Media Platform API')
    .setDescription('Production-grade AI-powered social media content generation and publishing platform. Supports LinkedIn, X (Twitter), and Instagram with GPT-4 content generation and DALL-E 3 image creation.')
    .setVersion('1.0.0')
    .addTag('Authentication', 'User authentication and registration')
    .addTag('AI', 'AI content generation with GPT-4 and DALL-E 3')
    .addTag('Media', 'Image generation and media management')
    .addTag('Publisher', 'Multi-platform content publishing')
    .addTag('OAuth', 'Social media OAuth integrations')
    .addTag('Scheduler', 'Content scheduling and automation')
    .addTag('Health', 'System health and monitoring')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .addServer(`http://localhost:${port}`, 'Local Development HTTP')
    .addServer(`https://192.168.1.9:${port}`, 'Local Network HTTPS')
    .addServer('https://api.yourdomain.com', 'Production')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    customSiteTitle: 'Daily AI API Docs',
    customfavIcon: 'https://nestjs.com/img/logo-small.svg',
    customCss: '.swagger-ui .topbar { display: none }',
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'none',
      filter: true,
      showRequestDuration: true,
    },
  });

  await app.listen(port, '0.0.0.0');
  const protocol = httpsOptions ? 'https' : 'http';
  console.log(`🚀 Application is running on:`);
  console.log(`   - ${protocol}://localhost:${port}/${apiPrefix}`);
  console.log(`   - ${protocol}://192.168.1.9:${port}/${apiPrefix}`);
  console.log(`📚 API Documentation available at: ${protocol}://192.168.1.9:${port}/api`);
  console.log(`📁 Static files served from: ${protocol}://192.168.1.9:${port}/uploads/`);
  console.log(`🔒 HTTPS: ${httpsOptions ? 'Enabled' : 'Disabled (using HTTP)'}`);
}

bootstrap();
