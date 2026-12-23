import { Global, Module } from '@nestjs/common';
import { AppConfigService } from './app-config.service.js';
import { ConfigModule } from '@nestjs/config';
import configuration from './config.load.js';

@Global()
@Module({
  imports: [ConfigModule.forRoot({ load: [configuration] })],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppConfigModule {}
