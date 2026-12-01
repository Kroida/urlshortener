# Validação da Fase 05

## Base e escopo

A entrega parte de `URL-Shortener-Fase-4-corrigido.zip`. Mantém a porta 80, a origem `http://localhost`, a rota `/:code`, a interface web, o MySQL via Docker Compose e o esquema existente. Não inclui deploy ou domínio público.

## Verificações realizadas

| Verificação | Resultado | Observação |
| --- | --- | --- |
| Testes unitários de URLs e health | 13/13 passaram | Código final dos services; repositório em memória |
| Compilação TypeScript sem Swagger | Aprovada | Cópia temporária, sem imports, decorators e inicialização do Swagger |
| Testes HTTP sem Swagger | 5/5 passaram | Quatro cenários de API e um de interface/arquivos estáticos; as verificações OpenAPI foram omitidas na cópia |
| Sintaxe JavaScript | Verificada | Testes e frontend, com `node --check` |
| Instalação completa e lockfile atualizado | Pendente | Registro npm indisponível (`EAI_AGAIN`) |
| Compilação final e contrato OpenAPI | Pendente | Dependem da instalação de `@nestjs/swagger` |
| Integração MySQL real | Pendente | Docker e MySQL não disponíveis no ambiente de preparação |
| Validação visual e funcional no navegador | Pendente | A entrega não inclui um teste de navegador automatizado |

Os testes HTTP usam o NestJS e o Express reais, mas com um repositório simulado. Não comprovam a persistência nem a concorrência do MySQL. Os cinco cenários executados na cópia não equivalem à aprovação completa dos cinco testes HTTP da suíte entregue, pois a documentação não foi executada.

## Alterações relevantes

- Adição de Swagger/OpenAPI, DTOs documentados e testes automatizados.
- Validação de `BASE_URL` como origem HTTP(S) sem caminho, consulta, fragmento ou credenciais.
- Validação do limite de 2048 caracteres e de barras ambíguas também na camada de serviço.
- Consulta de metadados com `Cache-Control: no-store`, para evitar contador desatualizado.
- Validação do link devolvido pela API antes de exibi-lo no frontend.
- README e comentários próximos às regras de negócio; sem comentários triviais ou mudança visual da interface.
- Preservação do lockfile anterior como ponto de partida. A primeira execução de `npm install` deve atualizá-lo; não utilize `npm ci` antes disso.

## Aprovação na máquina de desenvolvimento

```powershell
docker compose up -d --wait
npm install
npm run typecheck
npm test
npm run test:db
npm run start:dev
```

Verifique a interface em `http://localhost`, o healthcheck em `/api/health` e o Swagger em `/docs`. Crie um link, copie-o, abra-o e atualize o contador. O teste MySQL deve ser executado em banco de desenvolvimento e remove somente o próprio registro.

A implementação da Fase 05 está entregue. A aprovação integral depende das verificações pendentes; nenhum resultado não executado é declarado aprovado.
