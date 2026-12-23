import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import type { Connection } from 'mongoose';
import { AppConfigService } from '../config/app-config.service.js';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (configService: AppConfigService) => ({
        uri: configService.get('dbURI'),
        onConnectionCreate: (connection: Connection) => {
          connection.on('connected', () =>
            console.log('Database connection is successfully established'),
          );
          connection.on('open', () => {
            console.log(
              'Database connection is fully opened and ready for operations',
            );
          });
        },
      }),
    }),
  ],
})
export class DatabaseModule {}
