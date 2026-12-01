require('reflect-metadata');
const { ConfigService } = require('@nestjs/config');
const { QueryFailedError } = require('typeorm');
const { UrlsService } = require('../dist/urls/urls.service');

function duplicateError() {
  return new QueryFailedError('INSERT', [], Object.assign(new Error('Duplicate'), { code: 'ER_DUP_ENTRY' }));
}

// Repositório em memória: não substitui os testes do MySQL.
function fixture() {
  const records = new Map();
  const repo = {
    create: (data) => ({ ...data }),
    async save(data) {
      if (records.has(data.shortCode)) throw duplicateError();
      const record = { ...data, id: String(records.size + 1), createdAt: new Date() };
      records.set(data.shortCode, record);
      return record;
    },
    async findOneBy({ shortCode }) { return records.get(shortCode) ?? null; },
    async increment({ id }, field, amount) {
      const record = [...records.values()].find((value) => value.id === id);
      if (!record) return { affected: 0 };
      record[field] += amount;
      return { affected: 1 };
    },
  };
  return { records, repo, service: new UrlsService(repo, new ConfigService({ BASE_URL: 'http://localhost/' })) };
}
module.exports = { fixture, duplicateError };
