import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Kafka, logLevel } from 'kafkajs';
import axios from 'axios';

@Injectable()
export class KafkaProvider implements OnModuleInit, OnModuleDestroy {
  public kafka: Kafka;
  public producer: ReturnType<Kafka['producer']>;
  private consumer: ReturnType<Kafka['consumer']>;
  private readonly logger = new Logger(KafkaProvider.name);

  async onModuleInit() {
    const brokers = [process.env.KAFKA_BROKER || 'kafka:9092'];
    this.kafka = new Kafka({ brokers, logLevel: logLevel.NOTHING });
    this.producer = this.kafka.producer();
    await this.producer.connect();

    this.consumer = this.kafka.consumer({ groupId: 'emergency-group' });
    await this.consumer.connect();
    await this.consumer.subscribe({ topic: 'emergency_topic', fromBeginning: true });

    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const value = message.value?.toString();
          if (!value) return;
          const payload = JSON.parse(value);
          await axios.post('http://localhost:3000/log', { ...payload, source: 'kafka' });
        } catch (err) {
          this.logger.error('Kafka consumer error: ' + err.message);
        }
      },
    });
  }

  async onModuleDestroy() {
    try {
      await this.consumer.disconnect();
      await this.producer.disconnect();
    } catch (e) {}
  }
}


