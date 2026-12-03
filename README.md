# Doe Sangue
 
Sistema web para incentivar e organizar doações de sangue no **Hemocentro Regional de Campina Grande** (projeto integrador). O doador descobre quando pode doar de novo, agenda, acompanha o impacto das doações e ganha reconhecimento. O atendente do hemocentro confirma as doações.
 
**Tecnologias:** HTML, CSS e JavaScript puros nas telas e Node.js no servidor, com `bcryptjs` (senhas) e `jsonwebtoken` (login). Os dados ficam num arquivo JSON. Não usa banco de dados nem Docker.
 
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
2. Instale as dependências (só na primeira vez, e depois de baixar uma atualização do `package.json`):
```bash
npm install
```
 
3. Inicie o servidor:
```bash
npm start
```
 
4. Abra **http://localhost:3000** no navegador.
Para parar o servidor, use `Ctrl + C` no terminal.
 
**Modo sem servidor:** abrir `frontend/index.html` com dois cliques, ou pelo Live Server do VS Code, também funciona. As telas percebem que não há API e usam um servidor de teste que guarda os dados no próprio navegador. Os dados dos dois modos são separados e o modo sem servidor não tem a segurança descrita na seção 7.
 
**Se o `npm start` ou o `npm test` mostrar `Cannot find module 'bcryptjs'`:** faltou instalar as dependências. Rode `npm install` e tente de novo.
 
### Fluxo para ver tudo funcionando
 
1. Crie uma conta de doador e agende uma doação dentro do horário de atendimento (segunda a sexta, das 7h às 18h, e sábado, das 7h às 13h).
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
| Dias e horário de agendamento | segunda a sexta, das 7h às 18h, e sábado, das 7h às 13h (o último horário é o anterior ao fechamento) | `ATENDIMENTO_CAMPINA_GRANDE`, em `servidor-local.js` |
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
├── rotas.js              junta autorização, login (JWT) e as rotas da API
├── autorizacao.js        middleware: descobre quem é a pessoa e confere o perfil
├── sessoes.js            tokens JWT (criar, validar e revogar no logout)
├── senhas.js             senhas com bcrypt
├── limitador.js          limite de tentativas de login
├── armazenamento.js      grava os dados no arquivo JSON
├── erros.js              erro com código HTTP
└── dados/                arquivo de dados (criado sozinho)
docs/
└── postman/              coleção do Postman com todas as rotas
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
    ├── servidor-local.js tabela de rotas, regras de negócio e dados de exemplo
    ├── icones.js         ícones em SVG
    ├── mapa.js           mapa do hemocentro
    ├── depoimentos.js    cartões de depoimento
    └── (um arquivo por página)
test/                     testes automáticos
package.json
```
 
## 6. API
 
A API segue o padrão REST: os recursos têm nomes no plural (`/api/doacoes`, `/api/beneficios`, `/api/depoimentos`), o verbo diz a ação (`GET` lê, `POST` cria, `PUT` e `PATCH` alteram, `DELETE` remove) e o código HTTP diz o resultado. As respostas são JSON. Em caso de erro, a resposta traz `{ "erro": "mensagem" }`.
 
As rotas protegidas usam o cabeçalho `Authorization: Bearer <token>`, e o token vem do login. A tabela de rotas fica em `frontend/js/servidor-local.js` (`ROTAS_API`).
 
| Método | Rota | Quem acessa | Sucesso | O que faz |
|---|---|---|---|---|
| POST | `/api/usuarios` | Qualquer pessoa | 201 | Cadastra um doador |
| POST | `/api/auth/login` | Qualquer pessoa | 200 | Entra e devolve o token JWT |
| POST | `/api/auth/logout` | Quem tem token | 200 | Encerra a sessão (revoga o token) |
| GET | `/api/hemocentros` | Qualquer pessoa | 200 | Lista hemocentros, endereço e horário |
| GET | `/api/estatisticas` | Qualquer pessoa | 200 | Totais gerais de doações |
| GET | `/api/depoimentos` | Qualquer pessoa | 200 | Lista os depoimentos |
| POST | `/api/depoimentos` | Atendente | 201 | Publica um depoimento |
| DELETE | `/api/depoimentos/:id` | Atendente | 200 | Remove um depoimento |
| GET | `/api/doadores/me/resumo` | Doador | 200 | Painel: aptidão, nível, impacto, histórico e conquistas |
| GET | `/api/ranking` | Doador | 200 | Top 10 e a posição do próprio doador |
| PUT | `/api/doadores/me/ranking` | Doador | 200 | Entra ou sai do ranking |
| POST | `/api/doacoes` | Doador | 201 | Agenda uma doação |
| GET | `/api/doacoes` | Atendente | 200 | Lista as doações agendadas (em aberto) |
| PATCH | `/api/doacoes/:id/cancelar` | Doador | 200 | Cancela o agendamento |
| PATCH | `/api/doacoes/:id/confirmar` | Atendente | 200 | Confirma a doação |
| PATCH | `/api/doacoes/:id/faltou` | Atendente | 200 | Registra a falta |
| GET | `/api/beneficios` | Doador | 200 | Benefícios disponíveis e já resgatados |
| POST | `/api/beneficios` | Doador | 201 | Resgata um benefício (`app` ou `onibus`) |
| PATCH | `/api/beneficios/:id/usar` | Doador | 200 | Marca o benefício como usado |
 
Códigos de erro: `400` dados inválidos, `401` sem login ou token inválido, `403` perfil sem permissão, `404` não encontrado, `405` verbo não permitido para a rota, `409` conflito com o estado atual (por exemplo, e-mail repetido ou agendamento já em aberto), `413` dados grandes demais e `429` muitas tentativas de login.
 
## 7. Segurança
 
**O servidor faz:**
 
- Guarda as senhas com **bcrypt** (custo 10). Nenhuma senha fica em texto puro. Contas criadas em versões antigas, que usavam scrypt, continuam entrando.
- Faz o login com **JWT** (HS256), assinado com o segredo `JWT_SECRET` e válido por 7 dias. O logout revoga o token.
- Usa um **middleware de autenticação e autorização** antes de toda rota: primeiro descobre quem é a pessoa pelo token, depois confere se o perfil dela pode usar a rota (`401` sem login e `403` sem permissão). O perfil é lido dos dados do servidor, nunca do navegador.
- Bloqueia o login depois de 5 senhas erradas em 10 minutos (por endereço e e-mail).
- Limita os dados enviados a 100 KB e só entrega arquivos da pasta `frontend`.
- Mostra no ranking e nos depoimentos só apelido e texto, nunca nome ou tipo sanguíneo.
**O servidor não faz** (resolver antes de uso real):
 
- HTTPS. Em produção, coloque o servidor atrás de um proxy com certificado.
- Recuperação de senha, confirmação de e-mail e registro de auditoria.
- Guardar a lista de tokens revogados em disco: ao reiniciar, um token revogado volta a valer até vencer. Sem `JWT_SECRET` definido, o servidor usa um segredo temporário e todos precisam entrar de novo a cada reinício.
## 8. Testes
 
**Testes automáticos:**
 
```bash
npm test
```
 
São **60 testes**: regras de negócio, servidor local, ícones, mapa e servidor Node (login, JWT, bcrypt, permissões, verbos HTTP, limite de tentativas e arquivos estáticos). Eles não dependem do dia da semana em que são rodados.
 
**Coleção do Postman:** `docs/postman/doe-sangue.postman_collection.json` tem **50 requisições e 71 testes**, que cobrem as 19 rotas, os códigos de sucesso e os de erro (400, 401, 403, 404, 405 e 409). Para usar:
 
1. Rode `npm start`.
2. No Postman, use **Import** e escolha o arquivo da coleção.
3. Rode a coleção inteira (**Run collection**), na ordem das pastas: o login guarda os tokens e os cadastros guardam os ids usados nas pastas seguintes.
Para repetir a coleção do zero, pare o servidor, apague `backend/dados/banco.json` e inicie de novo: a pasta 7 resgata benefícios da conta de exemplo, que só tem 2.
 
## 9. Configuração e dados
 
| Variável | Para que serve | Padrão |
|---|---|---|
| `JWT_SECRET` | Segredo que assina os tokens de login | Um segredo temporário, sorteado a cada início |
| `PORT` | Porta do servidor | `3000` |
| `HOST` | Endereço em que o servidor escuta | `127.0.0.1` (só este computador) |
| `DOE_ARQUIVO_DADOS` | Onde ficam os dados | `backend/dados/banco.json` |
| `DOE_MODO_TESTE` | Com `false`, o atendente só confirma a doação a partir do dia agendado | `true` |
 
Para guardar as variáveis, crie um arquivo `.env` na raiz do projeto (o servidor lê sozinho, com Node 20.12 ou mais novo):
 
```
JWT_SECRET=troque-por-um-texto-longo-e-aleatorio
PORT=3000
```
 
Ou defina na hora. No PowerShell: `$env:PORT=3001; npm start`. No Prompt de Comando (cmd): `set PORT=3001 && npm start`.
 
**Dados:** ficam em `backend/dados/banco.json`, criado na primeira vez com os dados de exemplo. Para voltar ao início, pare o servidor e apague esse arquivo. Se o arquivo estiver corrompido, o servidor não inicia e não o sobrescreve, para você poder recuperá-lo.
 
Adicione ao `.gitignore`: `backend/dados/`, `node_modules/` e `.env`. O arquivo de dados tem os dados dos doadores e o `.env` tem o segredo do login.
 
**Modo teste:** com `DOE_MODO_TESTE` ligado (padrão), o atendente pode confirmar doações de qualquer dia, o que ajuda nas demonstrações.
 
## 10. Antes de entregar
 
- [ ] Conferir com a norma do Ministério da Saúde os intervalos, os limites por ano, a idade mínima, as 4 pessoas por doação e os 450 ml (seção 4).
- [ ] Confirmar com o hemocentro o telefone e o horário de atendimento (`HEMOCENTROS_LOCAIS` e `ATENDIMENTO_CAMPINA_GRANDE`, em `servidor-local.js`). Foram preenchidos a partir de fontes públicas, e algumas indicam que o registro de doadores nos dias de semana vai só até as 17h30. Os feriados não são tratados: o sistema olha apenas o dia da semana.
- [ ] Apagar os depoimentos de exemplo (selo "Exemplo") pelo painel do atendente e publicar só mensagens reais, com autorização.
- [ ] Apagar ou trocar as senhas das contas de teste e definir um `JWT_SECRET` próprio.
- [ ] Lembrar que os benefícios de deslocamento são simulados: não existe parceria com Uber, 99 ou transporte público.
- [ ] Lembrar que o mapa usa o Google Maps e precisa de internet.
## 11. Limitações e próximos passos
 
- **Banco de dados:** os dados ficam num único arquivo JSON, que atende bem à demonstração mas não a muitos acessos ao mesmo tempo. O próximo passo natural é um banco de dados (PostgreSQL ou MySQL).
- **Interface:** as telas são HTML, CSS e JavaScript puros. Uma evolução possível é reescrevê-las em React.
- **Parcerias reais:** os vouchers e as passagens precisam de acordo com os parceiros de transporte.
- **Lembretes:** avisar o doador por e-mail ou mensagem quando ele voltar a estar apto.
- **Segurança de produção:** HTTPS, recuperação de senha e confirmação de e-mail (seção 7).
- **Integração com o hemocentro:** ligar o sistema aos registros reais de doação, em vez da confirmação manual pelo atendente.
 
