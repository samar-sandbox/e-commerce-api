import { NestFactory } from '@nestjs/core';
import { HttpException, HttpStatus, ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';
import { AppConfigService } from './config/app-config.service.js';
import { ResponseTransformInterceptor } from './common/interceptors/response.interceptor.js';
import { logger } from './common/middlewares/logger.middleware.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    routeConflictPolicy: {
      duplicate: 'error',
      shadow: 'warn',
    },
    routeResolutionStrategy: 'specificity',
  });

  app.use(logger);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: (issues) =>
        new HttpException('Validation failed', HttpStatus.BAD_REQUEST, {
          cause: issues.map((issue) => ({
            property: issue.property,
            error: Object.values(issue.constraints || {}).join(', '),
          })),
        }),
    }),
  );

  app.useGlobalInterceptors(new ResponseTransformInterceptor());

  const configService = app.get(AppConfigService);

  app.enableCors({
    origin: configService.get('origins'),
  });

  const port = configService.get('port');
  await app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
  });
}
await bootstrap();
