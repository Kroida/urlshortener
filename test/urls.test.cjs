require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { BadRequestException, ConflictException, NotFoundException } = require('@nestjs/common');
const { fixture, duplicateError } = require('./fixtures.cjs');
const originalUrl = 'https://example.com/artigo';

test('cria URL com código válido e contador zerado', async () => {
  const { service } = fixture();
  const url = await service.create({ originalUrl });
  assert.match(url.shortCode, /^[A-Za-z0-9_-]{8}$/);
  assert.equal(url.shortUrl, `http://localhost/${url.shortCode}`);
  assert.equal(url.originalUrl, originalUrl);
  assert.equal(url.clicks, 0);
  assert.ok(url.createdAt instanceof Date);
});
test('consulta não incrementa acessos', async () => {
  const { service } = fixture();
  const url = await service.create({ originalUrl });
  assert.deepEqual(await service.findByCode(url.shortCode), url);
});
test('rejeita código inválido sem consultar o repositório', async () => {
  const { service, repo } = fixture();
  repo.findOneBy = () => assert.fail('Não deveria consultar o banco');
  await assert.rejects(service.findByCode('invalid'), NotFoundException);
});
test('código válido mas inexistente retorna 404', async () => {
  const { service } = fixture();
  await assert.rejects(service.resolveRedirect('AAAAAAAA'), NotFoundException);
});
test('rejeita protocolos, credenciais, espaços e barras ambíguas', async () => {
  const { service } = fixture();
  for (const originalUrl of ['ftp://example.com', 'javascript:alert(1)', 'https://user:pass@example.com', 'https://example.com/ a', 'https:///example.com', 'https://example.com/\\x', 'https://example.com/\n', `https://example.com/${'a'.repeat(2048)}`]) {
    await assert.rejects(service.create({ originalUrl }), BadRequestException);
  }
});
test('redireciona e incrementa; HEAD não incrementa', async () => {
  const { service } = fixture();
  const url = await service.create({ originalUrl });
  assert.equal(await service.resolveRedirect(url.shortCode), originalUrl);
  assert.equal(await service.resolveRedirect(url.shortCode, false), originalUrl);
  assert.equal((await service.findByCode(url.shortCode)).clicks, 1);
});
test('solicita incremento atômico ao repositório', async () => {
  const { service, repo } = fixture();
  const url = await service.create({ originalUrl });
  const increment = repo.increment;
  let calls = 0;
  repo.increment = async (where, field, amount) => {
    assert.deepEqual(where, { id: '1' }); assert.equal(field, 'clicks'); assert.equal(amount, 1);
    calls++; return increment(where, field, amount);
  };
  await Promise.all(Array.from({ length: 20 }, () => service.resolveRedirect(url.shortCode)));
  assert.equal(calls, 20);
  assert.equal((await service.findByCode(url.shortCode)).clicks, 20);
});
test('tenta novamente após uma colisão', async () => {
  const { service, repo } = fixture();
  const save = repo.save;
  let calls = 0;
  repo.save = async (data) => { if (++calls === 1) throw duplicateError(); return save(data); };
  await service.create({ originalUrl });
  assert.equal(calls, 2);
});
test('limita colisões a cinco tentativas', async () => {
  const { service, repo } = fixture();
  let calls = 0;
  repo.save = async () => { calls++; throw duplicateError(); };
  await assert.rejects(service.create({ originalUrl }), ConflictException);
  assert.equal(calls, 5);
});
test('não mascara falhas inesperadas de persistência', async () => {
  const { service, repo } = fixture();
  const error = new Error('Banco indisponível');
  repo.save = async () => { throw error; };
  await assert.rejects(service.create({ originalUrl }), (actual) => actual === error);
});
test('falha no incremento impede o redirecionamento', async () => {
  const { service, repo } = fixture();
  const url = await service.create({ originalUrl });
  repo.increment = async () => ({ affected: 0 });
  await assert.rejects(service.resolveRedirect(url.shortCode), NotFoundException);
});
