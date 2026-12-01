require('reflect-metadata');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { Module } = require('@nestjs/common');
const { NestFactory } = require('@nestjs/core');
const { UrlsController } = require('../dist/urls/urls.controller');
const { RedirectController } = require('../dist/urls/redirect.controller');
const { UrlsService } = require('../dist/urls/urls.service');
const { HealthController } = require('../dist/health/health.controller');
const { HealthService } = require('../dist/health/health.service');
const { configureSwagger } = require('../dist/swagger');
const { fixture } = require('./fixtures.cjs');
let app, base;
const { service } = fixture();
let databaseOnline = true;
class TestModule {}
Module({
  controllers: [UrlsController, RedirectController, HealthController],
  providers: [
    { provide: UrlsService, useValue: service },
    { provide: HealthService, useValue: new HealthService({ query: async () => { if (!databaseOnline) throw new Error('offline'); } }) },
  ],
})(TestModule);

before(async () => {
  app = await NestFactory.create(TestModule, { logger: false, abortOnError: false });
  app.useStaticAssets(join(__dirname, '..', 'public'));
  configureSwagger(app);
  await app.listen(0, '127.0.0.1');
  base = await app.getUrl();
});
after(async () => { if (app) await app.close(); });
function create(body) {
  return fetch(`${base}/api/urls`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
test('HTTP: cria, consulta, redireciona e contabiliza acessos; HEAD não conta', async () => {
  const response = await create({ originalUrl: 'https://example.com/' });
  assert.equal(response.status, 201);
  const link = await response.json();
  assert.equal(link.shortUrl, `http://localhost/${link.shortCode}`);
  const lookup = `${base}/api/urls/${link.shortCode}`;
  const redirect = `${base}/${link.shortCode}`;
  assert.equal((await (await fetch(lookup)).json()).clicks, 0);
  const result = await fetch(redirect, { redirect: 'manual' });
  assert.equal(result.status, 302);
  assert.equal(result.headers.get('location'), 'https://example.com/');
  assert.equal(result.headers.get('cache-control'), 'no-store');
  assert.equal((await fetch(redirect, { method: 'HEAD', redirect: 'manual' })).status, 302);
  const info = await fetch(lookup);
  assert.equal(info.status, 200);
  assert.equal(info.headers.get('cache-control'), 'no-store');
  assert.equal((await info.json()).clicks, 1);
});
test('HTTP: rejeita corpo inválido e propriedades extras', async () => {
  for (const body of [{}, { originalUrl: 3 }, { originalUrl: 'ftp://example.com' }, { originalUrl: 'https://example.com/', extra: true }]) {
    assert.equal((await create(body)).status, 400);
  }
});
test('HTTP: código inexistente retorna 404', async () => {
  for (const path of ['/api/urls/invalid', '/invalid']) {
    assert.equal((await fetch(base + path, { redirect: 'manual' })).status, 404);
  }
});
test('HTTP: health responde 200 e 503', async () => {
  assert.equal((await fetch(`${base}/api/health`)).status, 200);
  databaseOnline = false;
  try { assert.equal((await fetch(`${base}/api/health`)).status, 503); }
  finally { databaseOnline = true; }
});
test('HTTP: interface e contrato OpenAPI disponíveis', async () => {
  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /shorten-form/);
  assert.equal((await fetch(`${base}/app.js`)).status, 200);
  assert.equal((await fetch(`${base}/styles.css`)).status, 200);
  assert.equal((await fetch(`${base}/docs`)).status, 200);
  const response = await fetch(`${base}/docs-json`);
  assert.equal(response.status, 200);
  const spec = await response.json();
  assert.ok(spec.paths['/api/urls'].post.responses['201']);
  assert.ok(spec.paths['/api/urls/{code}'].get.responses['404']);
  assert.ok(spec.paths['/{code}'].get.responses['302']);
  assert.ok(spec.paths['/api/health'].get.responses['503']);
  assert.ok(spec.components.schemas.CreateUrlDto.properties.originalUrl);
  assert.ok(spec.components.schemas.UrlResponseDto.properties.clicks);
});
