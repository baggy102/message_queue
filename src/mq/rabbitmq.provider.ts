import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import amqp from 'amqplib';
import axios from 'axios';

@Injectable()
export class RabbitMqProvider implements OnModuleInit, OnModuleDestroy {
  private conn: amqp.Connection;
  private channel: amqp.Channel;
  private readonly logger = new Logger(RabbitMqProvider.name);

  async onModuleInit() {
    const url = process.env.RABBITMQ_URL || 'amqp://guest:guest@rabbitmq:5672';
    this.conn = await amqp.connect(url);
    this.channel = await this.conn.createChannel();
    await this.channel.assertQueue('emergency_queue', { durable: true });

    // Consumer
    await this.channel.consume(
      'emergency_queue',
      async (msg) => {
        if (!msg) return;
        try {
          const payload = JSON.parse(msg.content.toString());
          await axios.post('http://localhost:3000/log', { ...payload, source: 'rabbitmq' });
          this.channel.ack(msg);
        } catch (err) {
          this.logger.error('Rabbit consumer error: ' + err.message);
          // reject and requeue for retry; or send to dead letter in production
          this.channel.nack(msg, false, true);
        }
      },
      { noAck: false },
    );
  }

  async publish(queue: string, content: Buffer) {
    await this.channel.assertQueue(queue, { durable: true });
    return this.channel.sendToQueue(queue, content, { persistent: true });
  }

  async onModuleDestroy() {
    try {
      await this.channel.close();
      await this.conn.close();
    } catch (e) {}
  }
}


