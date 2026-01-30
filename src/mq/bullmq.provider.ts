import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Queue, Worker, QueueScheduler, Job } from 'bullmq';
import IORedis from 'ioredis';
import axios from 'axios';

@Injectable()
export class BullMqProvider implements OnModuleInit, OnModuleDestroy {
  public queue: Queue;
  private worker: Worker;
  private scheduler: QueueScheduler;
  private connection: IORedis.Redis;
  private readonly logger = new Logger(BullMqProvider.name);

  onModuleInit() {
    this.connection = new IORedis({
      host: process.env.REDIS_HOST || 'redis',
      port: Number(process.env.REDIS_PORT || 6379),
    });

    this.queue = new Queue('emergency_queue_bull', { connection: this.connection });
    this.scheduler = new QueueScheduler('emergency_queue_bull', { connection: this.connection });

    // Worker with concurrency: 1 to guarantee sequential processing per queue
    this.worker = new Worker(
      'emergency_queue_bull',
      async (job: Job) => {
        const payload = job.data;
        // call the logging endpoint with source info
        await axios.post('http://localhost:3000/log', { ...payload, source: 'bullmq' });
      },
      {
        connection: this.connection,
        concurrency: 1,
        // automatic retries handled by job options (attempts/backoff)
      },
    );

    this.worker.on('completed', (job) => this.logger.debug(`Bull job completed ${job.id}`));
    this.worker.on('failed', (job, err) => this.logger.error(`Bull job failed ${job?.id}: ${err.message}`));
  }

  async publish(name: string, data: any) {
    await this.queue.add(name, data);
  }

  async onModuleDestroy() {
    try {
      await this.worker.close();
      await this.scheduler.close();
      await this.queue.close();
      await this.connection.quit();
    } catch (e) {}
  }
}


