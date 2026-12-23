import { Module } from '@nestjs/common';
import { SecurityService } from './services/security.service.js';

@Module({
  providers: [SecurityService],
  exports: [SecurityService],
})
export class CommonModule {}
