# Doe Sangue

Sistema web para incentivar e organizar doações de sangue no **Hemocentro Regional de Campina Grande** (projeto integrador). O doador descobre quando pode doar de novo, agenda, acompanha o impacto das doações e ganha reconhecimento. O atendente do hemocentro confirma as doações.

**Tecnologias:** HTML, CSS e JavaScript puros nas telas e Node.js no servidor. Os dados ficam num arquivo JSON. Não usa banco de dados, não usa Docker e **não precisa de `npm install`**.

## Sumário

1. [Funcionalidades](#1-funcionalidades)
2. [Como rodar](#2-como-rodar)
3. [Contas de teste](#3-contas-de-teste)
4. [Regras do sistema](#4-regras-do-sistema)
5. [Estrutura do projeto](#5-estrutura-do-projeto)
6. [API](#6-api)
7. [Segurança](#7-segurança)
8. [Testes](#8-testes)
9. [Configuração e dados](#9-configuração-e-dados)
10. [Antes de entregar](#10-antes-de-entregar)
11. [Limitações e próximos passos](#11-limitações-e-próximos-passos)

## 1. Funcionalidades

| Quem | O que faz |
|---|---|
| Visitante | Vê a página inicial com contadores gerais (pessoas ajudadas, sangue doado e doações), quem pode doar, mapa do hemocentro e depoimentos. Cria conta ou entra. |
| Doador | Vê quando pode doar, agenda e cancela doações dentro do horário do hemocentro, acompanha nível, impacto, sequência, histórico e conquistas, participa do ranking com apelido e resgata benefícios de deslocamento. |
| Atendente | Confirma doações ou marca faltas, publica e remove depoimentos de pessoas atendidas. |

## 2. Como rodar

Precisa do **Node.js 20 ou mais novo**.

1. Abra o terminal na pasta do projeto.
2. Rode:

   ```bash
   npm start
   ```

3. Abra **http://localhost:3000** no navegador.

Para parar o servidor, use `Ctrl + C` no terminal.

**Modo sem servidor:** abrir `frontend/index.html` com dois cliques também funciona. Nesse modo as telas usam um servidor de teste que guarda os dados no próprio navegador. Os dados dos dois modos são separados e o modo sem servidor não tem a segurança descrita na seção 7.

### Fluxo para ver tudo funcionando

1. Crie uma conta de doador e agende uma doação em dia útil, entre 7h e 18h.
2. Entre como atendente (de preferência em outra janela anônima) e confirme a doação.
3. Volte ao doador e veja o nível, o impacto, o histórico e as conquistas mudarem.
4. Com a conta da Ana (3 doações), veja o ranking e resgate um benefício de deslocamento.

## 3. Contas de teste

A senha de todas é `senha1234`.

| E-mail | Perfil | Observação |
|---|---|---|
| `ana@exemplo.com` | Doadora | 3 doações, nível Bronze, 2 benefícios para resgatar |
| `atendente@exemplo.com` | Atendente | Confirma doações e publica depoimentos |
| `carlos@`, `marina@`, `pedro@` e `julia@exemplo.com` | Doadores | Aparecem no ranking (Julia não participa) |

## 4. Regras do sistema

Os valores abaixo precisam ser **conferidos com a norma do Ministério da Saúde** antes da entrega.

| Regra | Valor | Onde mudar |
|---|---|---|
| Intervalo entre doações | 60 dias (homens) e 90 dias (mulheres) | `REGRAS`, em `frontend/js/regras.js` |
| Limite de doações por ano | 4 (homens) e 3 (mulheres) | `REGRAS`, em `frontend/js/regras.js` |
| Idade mínima | 16 anos | `IDADE_MINIMA`, em `frontend/js/servidor-local.js` |
| Pessoas ajudadas por doação | até 4 (é uma estimativa) | `PESSOAS_POR_DOACAO`, em `regras.js` |
| Sangue por doação | 450 ml | `ML_POR_DOACAO`, em `regras.js` |
| Dias e horário de agendamento | segunda a sexta, das 7h às 18h | `ATENDIMENTO_CAMPINA_GRANDE`, em `servidor-local.js` |
| Níveis | Iniciante (1), Bronze (3), Prata (5) e Ouro (10 doações) | `NIVEIS_LOCAIS`, em `servidor-local.js` |
| Benefício de deslocamento | a partir da 2ª doação confirmada, 1 por doação, válido por 30 dias | `calcularBeneficios` e `VALIDADE_BENEFICIO_DIAS`, em `regras.js` |
| Voucher de app | R$ 15,00 (simulado) | `VALOR_VOUCHER_APP`, em `regras.js` |
| Ranking | só quem participa, com apelido de 3 a 20 caracteres e ao menos 1 doação confirmada | `servidor-local.js` |

Outras regras:

- Só doações **confirmadas pelo atendente** contam para histórico, nível, impacto, ranking, conquistas e benefícios.
- O agendamento só é aceito em dia e horário de atendimento do hemocentro e só a partir da data em que o doador volta a estar apto. Cada doador tem no máximo 1 agendamento em aberto.
- Depoimentos são anônimos e só o atendente publica, com a confirmação de que a pessoa autorizou.

## 5. Estrutura do projeto

```
backend/
├── servidor.js           servidor HTTP: entrega as telas e a API
├── rotas.js              login, logout e as demais rotas
├── armazenamento.js      grava os dados no arquivo JSON
├── senhas.js             senhas com scrypt
├── sessoes.js            tokens de login
├── limitador.js          limite de tentativas de login
└── dados/                arquivo de dados (criado sozinho)
frontend/
├── index.html            entrada (leva para html/usuario/index.html)
├── css/style.css         estilos (paleta no topo)
├── html/
│   ├── usuario/          index, login, cadastro, painel, agendar,
│   │                     conquistas, ranking e beneficios
│   └── atendente/        painel (confirmar doações e depoimentos)
└── js/
    ├── api.js            funções comuns às páginas (servidor Node ou modo de teste)
    ├── regras.js         cálculos: próxima doação, níveis, conquistas, ranking, benefícios, datas
    ├── servidor-local.js regras de negócio e dados de exemplo (usado pelo backend)
    ├── icones.js         ícones em SVG
    ├── mapa.js           mapa do hemocentro
    ├── depoimentos.js    cartões de depoimento
    └── (um arquivo por página)
test/                     testes automáticos
package.json
```

## 6. API

Todas as respostas são JSON. Em caso de erro, a resposta traz `{ "erro": "mensagem" }` com o código HTTP correspondente. As rotas protegidas usam o cabeçalho `Authorization: Bearer <token>`, e o token vem do login.

| Método | Rota | Quem acessa | O que faz |
|---|---|---|---|
| POST | `/api/auth/cadastro` | Qualquer pessoa | Cria a conta de doador |
| POST | `/api/auth/login` | Qualquer pessoa | Entra e devolve o token |
| POST | `/api/auth/logout` | Quem tem token | Encerra a sessão |
| GET | `/api/hemocentros` | Qualquer pessoa | Lista hemocentros, endereço e horário |
| GET | `/api/estatisticas` | Qualquer pessoa | Totais gerais de doações |
| GET | `/api/depoimentos` | Qualquer pessoa | Lista os depoimentos |
| GET | `/api/doador/resumo` | Doador | Painel: aptidão, nível, impacto, histórico, conquistas |
| POST | `/api/doacoes/agendar` | Doador | Agenda uma doação |
| POST | `/api/doacoes/:id/cancelar` | Doador | Cancela o agendamento |
| GET | `/api/ranking` | Doador | Top 10 e a posição do próprio doador |
| POST | `/api/doador/ranking` | Doador | Entra ou sai do ranking |
| GET | `/api/beneficios` | Doador | Benefícios disponíveis e já resgatados |
| POST | `/api/beneficios/resgatar` | Doador | Resgata um benefício (`app` ou `onibus`) |
| POST | `/api/beneficios/:id/usar` | Doador | Marca o benefício como usado |
| GET | `/api/atendente/agendamentos` | Atendente | Agendamentos em aberto |
| POST | `/api/atendente/doacoes/:id/confirmar` | Atendente | Confirma a doação |
| POST | `/api/atendente/doacoes/:id/faltou` | Atendente | Registra a falta |
| POST | `/api/atendente/depoimentos` | Atendente | Publica um depoimento |
| POST | `/api/atendente/depoimentos/:id/remover` | Atendente | Remove um depoimento |

## 7. Segurança

**O servidor faz:**

- Guarda as senhas com scrypt e sal próprio. Nenhuma senha fica em texto puro.
- Sorteia o token de login (válido por 7 dias). Quem a pessoa é e o que pode fazer é decidido no servidor, nunca pelo navegador.
- Bloqueia o login depois de 5 senhas erradas em 10 minutos (por endereço e e-mail).
- Limita os dados enviados a 100 KB e só entrega arquivos da pasta `frontend`.
- Mostra no ranking e nos depoimentos só apelido e texto, nunca nome ou tipo sanguíneo.

**O servidor não faz** (resolver antes de uso real):

- HTTPS. Em produção, coloque o servidor atrás de um proxy com certificado.
- Recuperação de senha, confirmação de e-mail e registro de auditoria.
- Guardar os tokens em disco: ao reiniciar o servidor, todos precisam entrar de novo.

## 8. Testes

```bash
npm test
```

São **56 testes automáticos**: regras de negócio, servidor local, ícones, mapa e servidor Node (login, permissões, limite de tentativas e arquivos estáticos). Eles não dependem do dia da semana em que são rodados.

## 9. Configuração e dados

| Variável | Para que serve | Padrão |
|---|---|---|
| `PORT` | Porta do servidor | `3000` |
| `HOST` | Endereço em que o servidor escuta | `127.0.0.1` (só este computador) |
| `DOE_ARQUIVO_DADOS` | Onde ficam os dados | `backend/dados/banco.json` |
| `DOE_MODO_TESTE` | Com `false`, o atendente só confirma a doação a partir do dia agendado | `true` |

No PowerShell: `$env:PORT=3001; npm start`. No Prompt de Comando (cmd): `set PORT=3001 && npm start`.

**Dados:** ficam em `backend/dados/banco.json`, criado na primeira vez com os dados de exemplo. Para voltar ao início, pare o servidor e apague esse arquivo. Se o arquivo estiver corrompido, o servidor não inicia e não o sobrescreve, para você poder recuperá-lo.

Adicione `backend/dados/` ao `.gitignore`: o arquivo tem os dados dos doadores.

**Modo teste:** com `DOE_MODO_TESTE` ligado (padrão), o atendente pode confirmar doações de qualquer dia, o que ajuda nas demonstrações.

## 10. Antes de entregar

- [ ] Conferir com a norma do Ministério da Saúde os intervalos, os limites por ano, a idade mínima, as 4 pessoas por doação e os 450 ml (seção 4).
- [ ] Confirmar com o hemocentro o telefone e o horário de atendimento (`HEMOCENTROS_LOCAIS` e `ATENDIMENTO_CAMPINA_GRANDE`, em `servidor-local.js`). Foram preenchidos a partir de reportagens.
- [ ] Apagar os depoimentos de exemplo (selo "Exemplo") pelo painel do atendente e publicar só mensagens reais, com autorização.
- [ ] Apagar ou trocar as senhas das contas de teste.
- [ ] Lembrar que os benefícios de deslocamento são simulados: não existe parceria com Uber, 99 ou transporte público.
- [ ] Lembrar que o mapa usa o Google Maps e precisa de internet.

## 11. Limitações e próximos passos

- **Banco de dados:** os dados ficam num único arquivo JSON, que atende bem à demonstração mas não a muitos acessos ao mesmo tempo. O próximo passo natural é PostgreSQL.
- **Parcerias reais:** os vouchers e as passagens precisam de acordo com os parceiros de transporte.
- **Lembretes:** avisar o doador por e-mail ou mensagem quando ele voltar a estar apto.
- **Segurança de produção:** HTTPS, recuperação de senha e confirmação de e-mail (seção 7).
- **Integração com o hemocentro:** ligar o sistema aos registros reais de doação, em vez da confirmação manual pelo atendente.
