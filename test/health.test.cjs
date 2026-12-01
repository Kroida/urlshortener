require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { HealthService } = require('../dist/health/health.service');

test('health verifica SELECT 1', async () => {
  const health = new HealthService({ query: async (sql) => assert.equal(sql, 'SELECT 1') });
  assert.deepEqual(await health.check(), { status: 'ok', database: 'connected' });
});
test('health retorna 503 quando o banco falha', async () => {
  const health = new HealthService({ query: async () => { throw new Error('offline'); } });
  await assert.rejects(health.check(), (error) => error.getStatus() === 503 && error.getResponse().database === 'unavailable');
});
