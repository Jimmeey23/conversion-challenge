import { config } from './config.js';
import app from './app.js';

const server = app.listen(config.port, () => {
  console.log(
    `December Conversion Challenge board on http://localhost:${config.port}  ` +
      `(refresh every ${config.refreshMinutes} min)`,
  );
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
