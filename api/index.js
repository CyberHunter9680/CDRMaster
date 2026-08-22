import app from '../server/server.js';
import { db } from '../server/db.js';
import { seedInitialData } from '../server/sampleData.js';

let isReady = false;

export default async function handler(req, res) {
  if (!isReady) {
    try {
      await db.ready;
      await seedInitialData(db);
      isReady = true;
    } catch (err) {
      console.error('Serverless initialization error:', err);
    }
  }
  return app(req, res);
}
