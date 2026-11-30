# URL Shortener API — Fase 1

Fundação da aplicação NestJS com TypeScript, TypeORM e MySQL. Nesta fase não há entidade de URL nem interface web.

## Requisitos

- Node.js 22 LTS ou 24 LTS e npm.
- MySQL Server (preferencialmente MySQL 8.4 LTS).
- Terminal PowerShell ou CMD; MySQL Workbench ou cliente SQL equivalente.

## Executar no Windows

1. Inicie o serviço MySQL existente (porta padrão 3306).
2. Abra `database/init.sql` no cliente SQL conectado como administrador. Substitua a senha de exemplo por uma senha local e execute o script completo. Se o usuário já existir, `CREATE USER IF NOT EXISTS` não altera sua senha; use a senha existente ou altere-a no cliente SQL.
3. Abra um terminal na pasta deste projeto (onde está `package.json`).

```powershell
Copy-Item .env.example .env
```

Edite `.env` para usar a mesma senha escolhida no script SQL. Ajuste host/porta somente se necessário. Se a senha contiver `#` ou espaços, coloque-a entre aspas no `.env`. Não versione `.env`.

```powershell
npm install
npm run start:dev
```

Não é necessário instalar Nest CLI globalmente. O primeiro `npm install` gera `package-lock.json`, que deve ser versionado. Abra `http://127.0.0.1:3000/api/health` ou, em outro PowerShell:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/health
```

Resposta esperada (HTTP 200):

```json
{"status":"ok","database":"connected"}
```

A consulta `SELECT 1` confirma o acesso ao banco. Se o banco estiver indisponível durante a inicialização, a API não inicia; se a consulta falhar depois de iniciada, a rota retorna HTTP 503. Nenhuma tabela de negócio é criada nesta fase. O TypeORM está com `synchronize: false`.

## Verificar compilação

```powershell
npm run typecheck
npm run build
```

## Estrutura

- `src/main.ts`: inicialização HTTP e encerramento da aplicação.
- `src/app.module.ts`: módulo raiz e validação do ambiente.
- `src/database/database.module.ts`: configuração TypeORM.
- `src/health/`: módulo, controller e service para verificar o banco.
- `database/init.sql`: criação inicial do banco e usuário local.

## Observações

- O servidor HTTP fica vinculado a `127.0.0.1` para uso local. As rotas usam prefixo explícito (`api/health`) para permitir o futuro redirecionamento `/r/:code`.
- NestJS 11 foi adotado para manter a base Express conhecida e compatível com a integração TypeORM. Não é uma afirmação de que seja a versão mais recente.
- A instalação npm e a execução contra MySQL não foram verificadas no ambiente de preparação; valide na sua máquina.
- Próxima fase: desenvolvimento da API de URLs.

## Referências

- https://docs.nestjs.com/v11/first-steps
- https://docs.nestjs.com/v11/techniques/database
- https://docs.nestjs.com/v11/techniques/configuration
