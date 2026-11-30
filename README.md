# URL Shortener API — Fase 4

Fundação da aplicação NestJS com TypeScript, TypeORM e MySQL. Inclui criação, consulta, redirecionamento e contabilização de acessos. Inclui interface web responsiva em HTML, CSS e JavaScript puro, servida pelo próprio NestJS.

## Requisitos

- Node.js 22 LTS ou 24 LTS e npm.
- MySQL Server (preferencialmente MySQL 8.4 LTS).
- Terminal PowerShell ou CMD; MySQL Workbench ou cliente SQL equivalente.

## Executar no Windows

1. Inicie o serviço MySQL existente (porta padrão 3306).
2. Abra `database/init.sql` no cliente SQL conectado como administrador. Substitua a senha de exemplo por uma senha local e execute o script completo. Se o usuário já existir, `CREATE USER IF NOT EXISTS` não altera sua senha; use a senha existente ou altere-a no cliente SQL.
3. Execute `database/02_create_urls.sql` no mesmo banco (ajuste o `USE` caso tenha escolhido outro nome para o banco).
4. Abra um terminal na pasta deste projeto (onde está `package.json`).

```powershell
Copy-Item .env.example .env
```

Se já possui um `.env` da Fase 1, preserve-o e não execute o comando de cópia acima.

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

A consulta `SELECT 1` confirma o acesso ao banco. Se o banco estiver indisponível durante a inicialização, a API não inicia; se a consulta falhar depois de iniciada, a rota retorna HTTP 503. A tabela `urls` deve ser criada pelo script SQL da Fase 2. O TypeORM permanece com `synchronize: false`.

## Atualizar a Fase 1 existente

1. Pare o NestJS com Ctrl+C.
2. Copie os arquivos novos e alterados do ZIP para sua pasta de projeto existente, preservando `.env`, `.git` e `package-lock.json`. Caso tenha personalizado os arquivos, compare as alterações antes de sobrescrever.
3. Execute `database/02_create_urls.sql` no MySQL como administrador ou usuário com permissão de criação.
4. Execute `npm install` para instalar as novas dependências e atualizar o lockfile.
5. Execute `npm run start:dev`.

## Atualizar a Fase 2 existente

1. Pare o NestJS com Ctrl+C.
2. Copie os arquivos novos e modificados, preservando `.env`, `.git` e `package-lock.json`.
3. Execute `npm install` para atualizar a versão do projeto no lockfile (não há novas dependências).
4. Inicie o MySQL e execute `npm run start:dev`.

Não é necessário executar novo SQL: a tabela da Fase 2 já possui todos os campos e índices necessários.

## Atualizar a Fase 3 existente

1. Pare o NestJS com Ctrl+C.
2. Copie a pasta `public/` e os arquivos `src/main.ts`, `package.json` e `README.md` para o projeto existente, preservando `.env`, `.git` e `package-lock.json`.
3. Execute `npm install` para atualizar a versão no lockfile. Não há novas dependências nem alterações no banco.
4. Inicie o MySQL e execute `npm run start:dev`.
5. Abra `http://127.0.0.1:3000/` no navegador (ajuste a porta se necessário).

## Interface web

- Insira uma URL HTTP ou HTTPS e clique em **Encurtar**.
- Copie o link criado ou abra-o em uma nova aba.
- Após acessar o link, clique em **Atualizar acessos** para consultar o contador.
- URLs inválidas e erros de comunicação são informados na interface. A validação definitiva permanece no backend.
- Se a cópia automática for bloqueada, a interface seleciona o endereço para cópia manual.

Os arquivos em `public/` são servidos pelo NestJS, na mesma origem da API; não use Live Server ou abra `index.html` diretamente. A pasta `public/` deve permanecer ao lado de `src/` e `dist/`, inclusive ao executar `npm run start:prod`. Não há build separado de frontend.

O link retornado na interface usa a origem atual do navegador. O servidor ainda é local (`127.0.0.1`), portanto os links não funcionam para outras máquinas. O resultado exibido não é salvo no navegador ao recarregar; o registro continua persistido no MySQL e pode ser consultado pelo endpoint da API.

## Testar a API

Em outro terminal PowerShell:

```powershell
$url = Invoke-RestMethod -Method Post `
  -Uri 'http://127.0.0.1:3000/api/urls' `
  -ContentType 'application/json' `
  -Body (@{ originalUrl = 'https://www.google.com' } | ConvertTo-Json)
$url
Invoke-RestMethod "http://127.0.0.1:3000/api/urls/$($url.shortCode)"
```

A criação retorna HTTP 201 e a consulta HTTP 200. Ambos retornam `shortCode`, `originalUrl`, `shortUrl`, `clicks` e `createdAt`. O código tem oito caracteres gerados com `crypto.randomBytes`, e o banco protege a unicidade com um índice case-sensitive. `shortUrl` aponta para `/r/:code`, que redireciona com HTTP 302 e cabeçalho Location. O endereço é local, com a porta configurada em `PORT`.

Uma URL inválida recebe HTTP 400; um código inexistente recebe HTTP 404. Em caso de colisão, o serviço gera outro código, até cinco tentativas totais; se todas falharem, retorna HTTP 409. Destinos devem ser URLs HTTP/HTTPS absolutas, sem credenciais. A validação não garante que o site seja seguro ou esteja disponível.

Para testar o redirecionamento sem seguir o destino automaticamente:

```powershell
curl.exe -i "$($url.shortUrl)"
Invoke-RestMethod "http://127.0.0.1:3000/api/urls/$($url.shortCode)"
```

A primeira resposta deve ser HTTP 302, com `Location: https://www.google.com/` e `Cache-Control: no-store`. A consulta seguinte deve retornar `clicks: 1`, se o link foi criado agora e recebeu apenas esse acesso. A consulta de informações não incrementa o contador. Requisições HEAD também não incrementam.

```powershell
curl.exe -I "$($url.shortUrl)"
curl.exe -i http://127.0.0.1:3000/r/AAAAAAAA
```

O primeiro comando retorna os cabeçalhos sem contabilizar acesso; o segundo deve retornar 404 caso o código não exista. O contador registra requisições GET de redirecionamento, não visitantes únicos nem visitas efetivamente concluídas no site de destino. O incremento ocorre no MySQL de forma atômica, e o redirecionamento só é devolvido após a atualização bem-sucedida.

Para verificar a persistência, consulte no MySQL:

```sql
SELECT * FROM urls;
```

Reinicie o NestJS e consulte novamente o mesmo código para confirmar que o registro persiste.

## Verificar compilação

```powershell
npm run typecheck
npm run build
```

## Estrutura

- `public/`: interface web, estilos e integração com API via Fetch.
- `src/main.ts`: inicialização HTTP, arquivos estáticos e encerramento da aplicação.
- `src/app.module.ts`: módulo raiz e validação do ambiente.
- `src/database/database.module.ts`: configuração TypeORM.
- `src/health/`: módulo, controller e service para verificar o banco.
- `database/init.sql`: criação inicial do banco e usuário local.
- `database/02_create_urls.sql`: criação da tabela e do índice único.
- `src/urls/`: entidade, DTOs, módulo, controllers de API e redirecionamento, e service das URLs.

## Observações

- O servidor HTTP fica vinculado a `127.0.0.1` para uso local. As rotas usam prefixo explícito (`api/health`) para separar a API do redirecionamento `/r/:code`.
- NestJS 11 foi adotado para manter a base Express conhecida e compatível com a integração TypeORM. Não é uma afirmação de que seja a versão mais recente.
- A instalação npm e a execução contra MySQL não foram verificadas no ambiente de preparação; valide na sua máquina.
- Próxima fase: testes automatizados, Swagger, revisão e documentação final.

## Referências

- https://docs.nestjs.com/v11/first-steps
- https://docs.nestjs.com/v11/techniques/database
- https://docs.nestjs.com/v11/techniques/configuration
