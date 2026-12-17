/**
 * HTTP server bootstrap entry point.
 * Loads validated environment configuration and starts listening for requests.
 */

import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.PORT, () => {
  console.log(`Eventra backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});
