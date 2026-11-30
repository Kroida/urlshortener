# URL Shortener API — Fase 4

Fundação da aplicação NestJS com TypeScript, TypeORM e MySQL. Inclui criação, consulta, redirecionamento e contabilização de acessos. Inclui interface web responsiva em HTML, CSS e JavaScript puro, servida pelo próprio NestJS.

## Requisitos

- Node.js 22 ou superior e npm.
- Docker Desktop com Docker Compose.
- PowerShell no Windows.

## Executar no Windows

Abra um terminal na pasta do projeto. Se ainda não possui `.env`, copie `.env.example` e configure as senhas:

```powershell
Copy-Item .env.example .env
```

O `.env` local utiliza `PORT=80`, `BASE_URL=http://localhost` e `DB_DATABASE=shortener_db`. Não versione `.env`. Preserve as credenciais existentes se já possui um volume MySQL.

```powershell
docker compose up -d --wait
npm ci
npm run start:dev
```

O Docker cria o banco, o usuário e a tabela automaticamente na primeira inicialização do volume. Se o volume já existir e a tabela estiver ausente, execute no PowerShell:

```powershell
Get-Content -Raw ".\database\02_create_urls.sql" | docker compose exec -T mysql sh -c 'mysql -u "$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"'
```

O `init.sql` é uma alternativa para instalações manuais e não precisa ser executado com Docker Compose. Não apague volumes para aplicar correções.

Acesse `http://localhost/` e `http://localhost/api/health`. Se a porta 80 estiver ocupada, libere-a ou altere `PORT` e `BASE_URL` juntos. Não é necessário editar o arquivo hosts.

Resposta esperada do healthcheck (HTTP 200):

```json
{"status":"ok","database":"connected"}
```

O TypeORM permanece com `synchronize: false`. A consulta `SELECT 1` confirma o acesso ao banco, não a existência da tabela.

## Atualizar a instalação existente

Pare o NestJS com Ctrl+C e copie os arquivos corrigidos para a pasta original, preservando `.git`, `node_modules` e as credenciais do `.env`. Confirme `PORT=80` e `BASE_URL=http://localhost`. Não há alterações estruturais no banco nem novas dependências.

## Interface web

- Insira uma URL HTTP ou HTTPS e clique em **Encurtar**.
- Copie o link criado ou abra-o em uma nova aba.
- Após acessar o link, clique em **Atualizar acessos** para consultar o contador.
- URLs inválidas e erros de comunicação são informados na interface. A validação definitiva permanece no backend.
- Se a cópia automática for bloqueada, a interface seleciona o endereço para cópia manual.

Os arquivos em `public/` são servidos pelo NestJS, na mesma origem da API; não use Live Server ou abra `index.html` diretamente. A pasta `public/` deve permanecer ao lado de `src/` e `dist/`, inclusive ao executar `npm run start:prod`. Não há build separado de frontend.

O link retornado na interface é fornecido pela API e usa a variável `BASE_URL`. O servidor ainda é local (`127.0.0.1`), portanto os links não funcionam para outras máquinas. O resultado exibido não é salvo no navegador ao recarregar; o registro continua persistido no MySQL e pode ser consultado pelo endpoint da API.

## Testar a API

Em outro terminal PowerShell:

```powershell
$url = Invoke-RestMethod -Method Post `
  -Uri 'http://localhost/api/urls' `
  -ContentType 'application/json' `
  -Body (@{ originalUrl = 'https://www.google.com' } | ConvertTo-Json)
$url
Invoke-RestMethod "http://localhost/api/urls/$($url.shortCode)"
```

A criação retorna HTTP 201 e a consulta HTTP 200. Ambos retornam `shortCode`, `originalUrl`, `shortUrl`, `clicks` e `createdAt`. O código tem oito caracteres gerados com `crypto.randomBytes`, e o banco protege a unicidade com um índice case-sensitive. `shortUrl` aponta para `/:code`, que redireciona com HTTP 302 e cabeçalho Location. O endereço é definido pela variável `BASE_URL`.

Uma URL inválida recebe HTTP 400; um código inexistente recebe HTTP 404. Em caso de colisão, o serviço gera outro código, até cinco tentativas totais; se todas falharem, retorna HTTP 409. Destinos devem ser URLs HTTP/HTTPS absolutas, sem credenciais. A validação não garante que o site seja seguro ou esteja disponível.

Para testar o redirecionamento sem seguir o destino automaticamente:

```powershell
curl.exe -i "$($url.shortUrl)"
Invoke-RestMethod "http://localhost/api/urls/$($url.shortCode)"
```

A primeira resposta deve ser HTTP 302, com `Location: https://www.google.com/` e `Cache-Control: no-store`. A consulta seguinte deve retornar `clicks: 1`, se o link foi criado agora e recebeu apenas esse acesso. A consulta de informações não incrementa o contador. Requisições HEAD também não incrementam.

```powershell
curl.exe -I "$($url.shortUrl)"
curl.exe -i http://localhost/AAAAAAAA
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

- O servidor HTTP fica vinculado a `127.0.0.1` para uso local. Um deploy público exigirá domínio, HTTPS e configuração de rede apropriada. Links antigos com `/r/` deixam de funcionar; os códigos e registros no banco são preservados. As rotas usam prefixo explícito (`api/health`) para separar a API do redirecionamento `/:code`.
- NestJS 11 foi adotado para manter a base Express conhecida e compatível com a integração TypeORM. Não é uma afirmação de que seja a versão mais recente.
- A execução contra MySQL deve ser validada na sua máquina.
- Próxima fase: testes automatizados, Swagger, revisão e documentação final.

## Referências

- https://docs.nestjs.com/v11/first-steps
- https://docs.nestjs.com/v11/techniques/database
- https://docs.nestjs.com/v11/techniques/configuration
