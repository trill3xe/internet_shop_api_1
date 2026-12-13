import * as healthService from '../services/health.service.js';

export async function check(_req, res) {
  try {
    await healthService.checkDatabaseConnection();
    return res.status(200).json({ status: 'ok', database: 'connected' });
  } catch {
    return res.status(503).json({ status: 'error', database: 'disconnected' });
  }
}
