import app from './app.js';
import { config } from './config/env.js';
import { connectDB } from './config/db.js';

connectDB()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`Server listening on port ${config.port}`);
    });
  })
  .catch((error) => {
    console.error('Could not start server:', error.message);
    process.exit(1);
  });
