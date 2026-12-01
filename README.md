# URL Shortener API

API REST para encurtamento de URLs, consulta de links e contabilização de acessos, com interface web responsiva. Projeto desenvolvido em NestJS e TypeScript, com persistência em MySQL.

**Versão:** 1.0.0 — implementação da Fase 05. Execução local; publicação e validação integral pendentes.

Exemplo de link gerado: `http://localhost/79d2WUFk`. O domínio público não faz parte desta entrega.

## Sumário

- [Funcionalidades](#funcionalidades)
- [Tecnologias](#tecnologias)
- [Arquitetura](#arquitetura)
- [Instalação e execução](#instalação-e-execução)
- [Contrato da API](#contrato-da-api)
- [Persistência e regras de negócio](#persistência-e-regras-de-negócio)
- [Interface web](#interface-web)
- [Testes e validação](#testes-e-validação)
- [Decisões e limitações](#decisões-e-limitações)
- [Referências](#referências)

---

## Funcionalidades

- Criar links curtos para destinos HTTP e HTTPS absolutos.
- Consultar o endereço original, o link gerado, a data de criação e o contador de acessos.
- Redirecionar pelo código curto, sem prefixo `/r/`.
- Contabilizar acessos de forma atômica no MySQL.
- Verificar a disponibilidade da conexão com o banco.
- Encurtar, copiar e consultar links pela interface web.
- Documentar os endpoints com Swagger/OpenAPI.

## Tecnologias

| Tecnologia | Responsabilidade |
| --- | --- |
| Node.js 22+ | Ambiente de execução e test runner nativo |
| TypeScript | Tipagem estática |
| NestJS 11 / Express | Servidor HTTP e organização modular |
| TypeORM 0.3 / mysql2 | Acesso ao banco e mapeamento relacional |
| MySQL 8.4 | Persistência |
| Docker Compose | Execução local do banco |
| Joi | Validação das variáveis de ambiente |
| class-validator / class-transformer | Validação dos DTOs de entrada |
| @nestjs/swagger 11 | Documentação OpenAPI e Swagger UI |
| HTML, CSS e JavaScript | Interface web sem framework |

## Arquitetura

A aplicação utiliza uma estrutura modular. Controllers recebem requisições, services concentram regras de negócio e o repositório TypeORM executa operações no MySQL. DTOs (Data Transfer Objects) definem os dados de entrada e saída da API.

```mermaid
flowchart LR
    U[Navegador ou cliente HTTP] --> C[Controllers NestJS]
    C --> S[Services]
    S --> R[TypeORM]
    R --> D[(MySQL)]
    U --> P[Interface estática]
    P --> C
```

```text
.
├── database/
│   ├── init.sql                 # Alternativa de instalação manual
│   └── 02_create_urls.sql        # Esquema da tabela urls
├── public/                     # Interface web
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── src/
│   ├── app.module.ts            # Composição e configuração
│   ├── main.ts                  # Inicialização HTTP
│   ├── swagger.ts               # Contrato OpenAPI
│   ├── database/               # Configuração TypeORM
│   ├── health/                 # Verificação do banco
│   └── urls/
│       ├── dto/
│       ├── entities/
│       ├── urls.controller.ts
│       ├── redirect.controller.ts
│       ├── urls.service.ts
│       └── urls.module.ts
├── test/                       # Testes unitários, HTTP e MySQL
├── docker-compose.yml
├── .env.example
├── package.json
└── package-lock.json
```

## Instalação e execução

### Requisitos

Node.js 22 ou superior, npm, Docker Desktop com Docker Compose e PowerShell (Windows). A porta 80 e a porta local do MySQL (3306 por padrão) devem estar disponíveis.

### Atualizar a Fase 04

Pare o NestJS com `Ctrl+C`. Copie os arquivos da entrega sobre a pasta original, preservando `.git`, seu `.env` e o volume MySQL existente. Execute na mesma pasta original para manter o nome de projeto do Compose. Não use `docker compose down -v`: essa opção remove o volume e seus dados.

### Configurar ambiente

Se não possuir `.env`, copie o exemplo e configure as senhas:

```powershell
Copy-Item .env.example .env
```

| Variável | Valor local ou função |
| --- | --- |
| `PORT` | `80` |
| `BASE_URL` | `http://localhost` — origem dos links, sem caminho |
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_USERNAME` | `url_user` |
| `DB_PASSWORD` | Senha do usuário MySQL |
| `DB_DATABASE` | `shortener_db` |
| `MYSQL_ROOT_PASSWORD` | Senha administrativa do container |

Preserve as credenciais usadas na criação do volume existente. Alterar o `.env` não modifica automaticamente usuários já criados no MySQL. Não publique o `.env` ou credenciais de desenvolvimento.

### Iniciar o banco e a API

```powershell
docker compose up -d --wait
npm install
npm run start:dev
```

A Fase 05 adiciona `@nestjs/swagger`. O lockfile incluído é o da Fase 04, pois o registro npm não estava acessível durante a preparação desta entrega. O primeiro `npm install` deve atualizar o `package-lock.json`; utilize `npm ci` somente depois dessa atualização e versione o lockfile atualizado.

| Recurso | Endereço local |
| --- | --- |
| Interface web | http://localhost/ |
| Healthcheck | http://localhost/api/health |
| Swagger UI | http://localhost/docs |
| OpenAPI JSON | http://localhost/docs-json |

O Docker cria o banco e o usuário a partir do ambiente, e executa `02_create_urls.sql` na primeira inicialização do volume. Caso a tabela esteja ausente em um volume existente, execute:

```powershell
Get-Content -Raw ".\database\02_create_urls.sql" | docker compose exec -T mysql sh -c 'mysql -u "$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
```

O script usa `shortener_db`; se alterar o nome do banco, ajuste também o schema. `init.sql` é apenas uma alternativa manual e não deve ser executado para inicializar novamente o Docker. Ajuste a senha de exemplo se usar esse script.

### Diagnóstico

```powershell
docker compose ps -a
docker compose logs --tail 80 mysql
docker compose exec mysql mysql -h 127.0.0.1 -u url_user -p shortener_db
```

No cliente MySQL, utilize `SHOW TABLES;` e `DESCRIBE urls;`. O healthcheck HTTP executa `SELECT 1`: confirma a conexão, não a existência da tabela. Se a porta 80 estiver ocupada, libere-a ou altere `PORT` e `BASE_URL` juntos. Não é necessário editar o arquivo `hosts`.

## Contrato da API

| Método | Rota | Sucesso | Descrição |
| --- | --- | --- | --- |
| POST | `/api/urls` | 201 | Cria link |
| GET | `/api/urls/:code` | 200 | Consulta metadados sem contabilizar acesso |
| GET | `/:code` | 302 | Redireciona e contabiliza acesso |
| HEAD | `/:code` | 302 | Redireciona sem contabilizar acesso |
| GET | `/api/health` | 200 | Verifica conexão com MySQL |

A documentação OpenAPI é gerada pelos decorators dos controllers e DTOs. O endpoint GET de redirecionamento é documentado no Swagger; HEAD é tratado automaticamente pelo Express.

### Criação e consulta

```powershell
$url = Invoke-RestMethod -Method Post `
  -Uri 'http://localhost/api/urls' `
  -ContentType 'application/json' `
  -Body (@{ originalUrl = 'https://example.com/artigo' } | ConvertTo-Json)
$url
Invoke-RestMethod "http://localhost/api/urls/$($url.shortCode)"
```

Exemplo ilustrativo de resposta HTTP 201 (a consulta retorna os mesmos campos com HTTP 200):

```json
{
  "shortCode": "79d2WUFk",
  "originalUrl": "https://example.com/artigo",
  "shortUrl": "http://localhost/79d2WUFk",
  "clicks": 0,
  "createdAt": "2026-11-30T20:00:00.000Z"
}
```

### Redirecionamento

```powershell
curl.exe -i "$($url.shortUrl)"
Invoke-RestMethod "http://localhost/api/urls/$($url.shortCode)"
curl.exe -I "$($url.shortUrl)"
```

A primeira chamada retorna HTTP 302, `Location` com o destino e `Cache-Control: no-store`. A consulta deve indicar um acesso se apenas essa requisição GET ocorreu. O último comando envia HEAD e não aumenta o contador. Não utilize `-L` para observar a resposta de redirecionamento sem seguir o destino.

### Erros e disponibilidade

| HTTP | Situação |
| --- | --- |
| 400 | URL inválida ou corpo fora do contrato; destino armazenado inválido |
| 404 | Código inválido ou inexistente |
| 409 | Cinco tentativas de geração de código sem sucesso |
| 500 | Falha inesperada do servidor ou da persistência |
| 503 | Banco indisponível no healthcheck |

Healthcheck quando disponível: `{"status":"ok","database":"connected"}`; quando indisponível: `{"status":"error","database":"unavailable"}`.

## Persistência e regras de negócio

Tabela `urls`:

| Coluna | Tipo | Regra |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | Chave primária, auto incremento; representada como string no TypeORM |
| `original_url` | TEXT | Destino recebido |
| `short_code` | VARCHAR(10) ASCII | Índice único e comparação case-sensitive; códigos gerados têm 8 caracteres |
| `clicks` | INT UNSIGNED | Contador iniciado em zero |
| `created_at` | DATETIME(3) | Data de criação com precisão de milissegundos |

O TypeORM utiliza `synchronize: false`; a estrutura é mantida pelo SQL. Nenhuma alteração estrutural no banco foi necessária nesta fase.

O fluxo de criação valida o destino (até 2048 caracteres, HTTP/HTTPS, sem credenciais ou caracteres de controle), gera oito caracteres com `randomBytes(6).toString('base64url')` e salva a entidade. O índice único é a garantia de unicidade, inclusive sob concorrência. Colisões `ER_DUP_ENTRY` permitem nova tentativa, até cinco no total; outros erros são propagados.

O fluxo de redirecionamento valida o formato do código, consulta o registro, valida o destino armazenado e incrementa o contador com operação atômica no banco antes de retornar 302. O contador representa requisições GET processadas, não usuários únicos nem visitas efetivamente concluídas no destino.

A URL encurtada utiliza a origem de `BASE_URL`; o banco armazena o código e o destino, não o domínio de publicação. A consulta de metadados e requisições HEAD não incrementam acessos.

## Interface web

A interface está em `public/` e é servida pelo NestJS na mesma origem da API. Não execute com Live Server nem abra o HTML diretamente. Informe uma URL, clique em **Encurtar**, copie ou abra o link e utilize **Atualizar acessos** para consultar o contador.

A interface usa `fetch`, limita o tempo de espera e informa erros de comunicação. A URL encurtada vem da API e é validada antes de ser exibida; a validação de destinos permanece no servidor. A cópia manual está disponível quando o navegador bloquear a área de transferência. O resultado visual não é persistido no navegador, mas o registro permanece no MySQL.

## Testes e validação

```powershell
npm run typecheck
npm test
npm run test:db
```

`npm test` compila o projeto e executa 18 testes sem MySQL. `npm run test:db` compila e executa um teste de integração contra o banco definido no `.env`; inicie o Docker e confirme o schema antes. O teste cria um registro próprio, verifica dez redirecionamentos concorrentes e remove apenas esse registro ao finalizar. Use um banco de desenvolvimento, nunca produção.

| Arquivo | Casos | Escopo |
| --- | ---: | --- |
| `urls.test.cjs` | 11 | Geração, validação, consultas, contador, colisões e erros de persistência |
| `health.test.cjs` | 2 | Disponibilidade e indisponibilidade do banco simulado |
| `http.test.cjs` | 5 | Endpoints, redirecionamento, HEAD, interface estática e contrato OpenAPI |
| `mysql.test.cjs` | 1 | Persistência e concorrência no MySQL real |

O repositório em memória não substitui a verificação de constraints, collation ou concorrência no MySQL. O test runner e o cliente HTTP são nativos do Node.js (`node:test`, `assert` e `fetch`), sem dependência de Supertest.

### Situação desta entrega

A implementação inclui os 19 casos planejados. Treze testes unitários foram executados com sucesso. A verificação HTTP adicional em cópia sem os decorators Swagger é descrita em `VALIDACAO.md`. A instalação do Swagger, a compilação final, o contrato OpenAPI em execução e o teste MySQL real não puderam ser validados no ambiente de preparação. A aprovação final depende da execução desses comandos e da validação manual da interface.

Para executar a versão compilada após a validação:

```powershell
npm run build
npm run start:prod
```

Mantenha `public/` ao lado de `dist/`.

## Decisões e limitações

- Porta 80, origem `http://localhost`, execução HTTP vinculada a `127.0.0.1` e MySQL exposto apenas localmente. A aplicação não está publicada.
- Links antigos com `/r/` não são mantidos como rota de compatibilidade; os registros existentes continuam consultáveis pelo código.
- A documentação é registrada antes da inicialização das rotas para evitar conflito com `/:code`.
- CORS para origens externas, domínio, HTTPS, autenticação, rate limiting, prevenção de abuso e infraestrutura pública não foram implementados nesta fase. São pontos a avaliar antes de um deploy público. A validação de URL não certifica a segurança ou disponibilidade do destino.
- A configuração usa a origem pública em `BASE_URL`; mudar a variável não registra domínio nem altera o vínculo de rede do servidor.
- `v1.0.0` identifica a versão desta entrega; não representa aprovação de testes ainda pendentes.

## Referências

- [NestJS — documentação](https://docs.nestjs.com/)
- [NestJS — OpenAPI](https://docs.nestjs.com/openapi/introduction)
- [TypeORM — documentação](https://typeorm.io/)
- [MySQL 8.4 — manual](https://dev.mysql.com/doc/refman/8.4/en/)
- [Docker Compose — documentação](https://docs.docker.com/compose/)
- [Node.js — Test runner](https://nodejs.org/api/test.html)
