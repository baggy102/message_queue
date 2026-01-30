import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { RabbitMqProvider } from '../mq/rabbitmq.provider';
import { KafkaProvider } from '../mq/kafka.provider';
import { BullMqProvider } from '../mq/bullmq.provider';

@Injectable()
export class EmergencyService {
  private readonly logger = new Logger(EmergencyService.name);

  constructor(
    private readonly bullProvider: BullMqProvider,
    private readonly rabbitProvider: RabbitMqProvider,
    private readonly kafkaProvider: KafkaProvider,
  ) {}

  async publishToAll(payload: any) {
    // BullMQ
    await this.bullProvider.queue.add('emergency-job', payload, {
      removeOnComplete: true,
      attempts: 5,
      backoff: {
        type: 'exponential',
        delay: 500,
      },
    });

    // RabbitMQ - publish to a queue
    await this.rabbitProvider.publish('emergency_queue', Buffer.from(JSON.stringify(payload)));

    // Kafka - publish to topic
    await this.kafkaProvider.producer.send({
      topic: 'emergency_topic',
      messages: [{ key: String(payload.id), value: JSON.stringify(payload) }],
    });

    this.logger.debug(`Published payload seq=${payload.seq}`);
  }
}


