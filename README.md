# Doe Sangue (versão de teste, sem banco de dados)

Sistema web para gerenciar doadores de sangue do Hemocentro de Campina Grande. Nesta versão **não há SQL, Docker nem servidor**: uma "API de mentira" (`frontend/js/servidor-local.js`) guarda os dados no próprio navegador, para testar todas as telas e regras.

## Estrutura

```
frontend/
├── index.html                  entrada (leva para html/usuario/index.html)
├── html/
│   ├── usuario/                telas do doador
│   │   ├── index.html          página inicial
│   │   ├── login.html          entrar (doador e atendente)
│   │   ├── cadastro.html
│   │   ├── painel.html
│   │   ├── agendar.html
│   │   └── conquistas.html
│   └── atendente/              telas do atendente
│       └── painel.html         confirmar doações e marcar faltas
├── css/style.css               estilos (paleta no topo)
└── js/
    ├── icones.js               ícones do MUI (@mui/icons-material) como SVG
    ├── regras.js               cálculo da próxima doação, níveis, conquistas e datas
    ├── servidor-local.js       API de teste (dados no localStorage)
    ├── api.js                  funções comuns às páginas
    └── (um arquivo por página)
test/                           testes automáticos
package.json
```

## Como usar

1. Abra `frontend/index.html` no navegador (dois cliques); ele leva para a página inicial. Não precisa instalar nada.
2. Contas de teste (senha das duas: `senha1234`):
   - Doadora: `ana@exemplo.com` (já tem 3 doações e nível Bronze)
   - Atendente: `atendente@exemplo.com`
3. Ou crie a sua própria conta em "Criar conta".

Fluxo para ver tudo funcionando: crie uma conta de doador, agende uma doação, entre como atendente e confirme, depois volte ao painel do doador e veja o nível, o impacto, o histórico e as conquistas mudarem.

No **modo teste** (`MODO_TESTE = true` em `servidor-local.js`) o atendente pode confirmar doações de qualquer dia, para não precisar esperar a data. Mude para `false` para exigir o dia agendado.

Para voltar aos dados iniciais: no Console do navegador (F12) rode `localStorage.clear()` e recarregue a página.

## Ícones

Os ícones são os do pacote `@mui/icons-material` (licença MIT). O pacote original é feito de componentes React, então aqui usamos só os desenhos SVG deles, copiados para `frontend/js/icones.js`. Não precisa de React nem de instalar nada.

- No HTML: `<i data-icone="Bloodtype"></i>`
- No JavaScript: `icone('Bloodtype')` devolve o texto do `<svg>` pronto para colocar em `innerHTML`
- Para usar outro ícone: procure o nome em https://mui.com/material-ui/material-icons/, abra o ícone no pacote (`node_modules/@mui/icons-material/NomeDoIcone.mjs`) e copie o texto do `d: "..."` para a lista `CAMINHOS_ICONES`. O teste `npm test` avisa se algum nome usado nas páginas não existir na lista.
- Se um dia o projeto virar React, aí sim dá para instalar o pacote e usar os componentes direto.

## Testes

Com Node.js 20 ou mais novo, na pasta do projeto:

```bash
npm test
```
Não precisa de `npm install`: são 26 testes (regras, servidor local e ícones).

## Quando for ligar o backend

As páginas chamam sempre `chamarApi(...)` (em `js/api.js`). Hoje ela usa o servidor local; com o backend de verdade, basta trocar o corpo dessa função por um `fetch`. As rotas e as respostas do servidor local são as mesmas da API que já foi feita.

## Antes de entregar

- Conferir com a norma do Ministério da Saúde: intervalos (60 e 90 dias), limite por ano (4 e 3), idade mínima (16 anos) e o número de pessoas ajudadas por doação (4). Valores em `js/regras.js`.
- Preencher endereço e telefone do hemocentro em `servidor-local.js` (`HEMOCENTROS_LOCAIS`).
- As senhas deste modo de teste não são seguras (só evitam texto puro no navegador). O backend de verdade usa bcrypt.
