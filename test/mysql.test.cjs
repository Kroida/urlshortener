require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { NestFactory } = require('@nestjs/core');
const { DataSource } = require('typeorm');
const { AppModule } = require('../dist/app.module');
const { Url } = require('../dist/urls/entities/url.entity');

// Executa contra o banco configurado no .env; remove somente o registro criado pelo teste.
test('MySQL real: criação, persistência e 10 redirecionamentos concorrentes', async () => {
  let app, code;
  try {
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    await app.listen(0, '127.0.0.1');
    const base = await app.getUrl();
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    const response = await fetch(`${base}/api/urls`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalUrl: 'https://example.com/' }),
    });
    assert.equal(response.status, 201);
    const link = await response.json();
    code = link.shortCode;
    assert.match(code, /^[A-Za-z0-9_-]{8}$/);
    const { ConfigService } = require('@nestjs/config');
    const configuredBase = new URL(app.get(ConfigService).getOrThrow('BASE_URL')).origin;
    assert.equal(link.shortUrl, `${configuredBase}/${code}`);
    const repository = app.get(DataSource).getRepository(Url);
    assert.equal((await repository.findOneByOrFail({ shortCode: code })).clicks, 0);
    const results = await Promise.all(Array.from({ length: 10 }, () => fetch(`${base}/${code}`, { redirect: 'manual' })));
    for (const result of results) {
      assert.equal(result.status, 302);
      assert.equal(result.headers.get('location'), 'https://example.com/');
      await result.text();
    }
    const info = await (await fetch(`${base}/api/urls/${code}`)).json();
    assert.equal(info.clicks, 10);
    assert.equal((await repository.findOneByOrFail({ shortCode: code })).clicks, 10);
  } finally {
    if (app) {
      try { if (code) await app.get(DataSource).getRepository(Url).delete({ shortCode: code }); }
      finally { await app.close(); }
    }
  }
});
