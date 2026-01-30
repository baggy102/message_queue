import { Module } from '@nestjs/common';
import { BullMqProvider } from './bullmq.provider';
import { RabbitMqProvider } from './rabbitmq.provider';
import { KafkaProvider } from './kafka.provider';

@Module({
  providers: [BullMqProvider, RabbitMqProvider, KafkaProvider],
  exports: [BullMqProvider, RabbitMqProvider, KafkaProvider],
})
export class MqModule {}


