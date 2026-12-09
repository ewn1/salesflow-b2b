# Sales Flow B2B - front end

Aplicação web de página única (React + TypeScript, com Vite) para a API do
Sales Flow B2B.

## Rodando localmente

A API precisa estar rodando antes (veja o [README](../README.md) da raiz).

```bash
npm install
npm run dev
```

A aplicação fica em `http://localhost:5173`.

## Scripts

| Comando                | O que faz                                                 |
| ---------------------- | --------------------------------------------------------- |
| `npm run dev`          | Sobe o servidor de desenvolvimento com recarga automática |
| `npm run build`        | Checa os tipos e gera o bundle de produção                |
| `npm run lint`         | Roda o ESLint                                             |
| `npm run format`       | Formata o código com o Prettier                           |
| `npm run format:check` | Confere a formatação sem alterar arquivos                 |
| `npm test`             | Roda os testes (Vitest) uma vez                           |
| `npm run test:watch`   | Roda os testes a cada alteração                           |
| `npm run preview`      | Serve o build de produção localmente                      |

O arquivo `public/vendas_exemplo.csv` é gerado pelo
`backend/sales/sample_data.py` e servido como download na tela de importação.
