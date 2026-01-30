import { Module } from '@nestjs/common';
import { EmergencyModule } from './emergency/emergency.module';
import { LogModule } from './log/log.module';
import { MqModule } from './mq/mq.module';

@Module({
  imports: [MqModule, EmergencyModule, LogModule],
})
export class AppModule {}


