import { Body, Controller, Post } from '@nestjs/common';
import { Pool } from 'pg';

const pool = new Pool({
  host: process.env.POSTGRES_HOST || 'postgres',
  database: process.env.POSTGRES_DB || 'emergency',
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'postgres',
  port: Number(process.env.POSTGRES_PORT || 5432),
});

// Ensure table exists on startup (best-effort)
pool.query(
  `CREATE TABLE IF NOT EXISTS processed_messages (
    id UUID PRIMARY KEY,
    seq INT,
    timestamp TEXT,
    data TEXT,
    source TEXT,
    processed_at TIMESTAMPTZ DEFAULT now()
  )`,
).catch(() => {});

@Controller()
export class LogController {
  @Post('log')
  async log(@Body() body: any) {
    // expected body: { id, seq, timestamp, data, source }
    const { id, seq, timestamp, data, source } = body;
    await pool.query(
      'INSERT INTO processed_messages(id, seq, timestamp, data, source) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
      [id, seq, timestamp, data, source || null],
    );
    return { ok: true };
  }
}


