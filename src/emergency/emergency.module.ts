import { Module } from '@nestjs/common';
import { EmergencyController } from './emergency.controller';
import { EmergencyService } from './emergency.service';
import { MqModule } from '../mq/mq.module';

@Module({
  imports: [MqModule],
  controllers: [EmergencyController],
  providers: [EmergencyService],
})
export class EmergencyModule {}


