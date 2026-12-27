import pino from 'pino';
import { loadConfig } from './config.js';
import { createServices } from './services.js';
import { buildServer } from './server.js';

const config = loadConfig();
const logger = pino({ level: config.LOG_LEVEL });
const services = createServices(config, (fields, msg) => logger.info(fields, msg));
const app = await buildServer(config, services);

async function shutdown(signal: string): Promise<void> {
  app.log.info({ signal }, 'shutting down');
  await app.close();
  await services.close();
  process.exit(0);
}
process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

await app.listen({ port: config.PORT, host: '0.0.0.0' });
