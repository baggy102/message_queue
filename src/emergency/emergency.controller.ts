import { Body, Controller, Post } from '@nestjs/common';
import { EmergencyService } from './emergency.service';

@Controller()
export class EmergencyController {
  constructor(private readonly emergencyService: EmergencyService) {}

  @Post('emergency')
  async publish(@Body() payload: any) {
    // payload expected: { id, seq, timestamp, data }
    await this.emergencyService.publishToAll(payload);
    return { ok: true };
  }
}


