Doe Sangue

Sistema web para gerenciar doadores de sangue do Hemocentro Regional de Campina Grande (projeto integrador). As telas são HTML, CSS e JavaScript puros, e o servidor é Node.js, com os dados guardados num arquivo JSON. Não usa banco de dados nem Docker, e não precisa de npm install.

Como usar

Precisa do Node.js 20 ou mais novo.

Com o servidor (recomendado):

bash
npm start

Depois abra http://localhost:3000 no navegador.

Só as telas, sem servidor: abra frontend/index.html com dois cliques. Nesse modo as telas usam um servidor de teste que guarda os dados no próprio navegador (localStorage). Os dados dos dois modos são separados.

Contas de teste (a senha de todas é senha1234):

Doadora: ana@exemplo.com (já tem 3 doações e nível Bronze)
Atendente: atendente@exemplo.com
Outros doadores de exemplo, que aparecem no ranking: carlos@, marina@, pedro@ e julia@exemplo.com

Fluxo para ver tudo funcionando: crie uma conta de doador, agende uma doação, entre como atendente e confirme, depois volte ao doador e veja o nível, o impacto, o ranking, o histórico, as conquistas e os benefícios mudarem.

Configuração (variáveis de ambiente)
Variável	Para que serve	Padrão
PORT	Porta do servidor	3000
HOST	Endereço em que o servidor escuta	127.0.0.1 (só este computador)
DOE_ARQUIVO_DADOS	Onde ficam os dados	backend/dados/banco.json
DOE_MODO_TESTE	Com false, o atendente só confirma a doação a partir do dia agendado	true

No PowerShell: $env:PORT=3001; npm start. No Prompt de Comando (cmd): set PORT=3001 && npm start.

Dados

Os dados ficam em backend/dados/banco.json (criado na primeira vez, com os dados de exemplo). Para voltar aos dados iniciais, pare o servidor e apague esse arquivo. Se o arquivo estiver corrompido, o servidor não inicia e não o sobrescreve, para você poder recuperá-lo.

Adicione backend/dados/ ao .gitignore: o arquivo tem os dados dos doadores.

Estrutura
backend/
├── servidor.js         servidor HTTP: entrega as telas e a API (/api/...)
├── rotas.js            login, logout e as demais rotas (usa as regras de servidor-local.js)
├── armazenamento.js    grava os dados no arquivo JSON
├── senhas.js           senhas com scrypt
├── sessoes.js          tokens de login
├── limitador.js        limite de tentativas de login
└── dados/              arquivo de dados (criado sozinho)
frontend/
├── index.html          entrada (leva para html/usuario/index.html)
├── html/
│   ├── usuario/        telas do doador: index, login, cadastro, painel, agendar,
│   │                   conquistas, ranking e beneficios
│   └── atendente/      painel.html: confirmar doações, marcar faltas e publicar depoimentos
├── css/style.css       estilos (paleta no topo)
└── js/
    ├── api.js          funções comuns às páginas (servidor Node ou servidor de teste)
    ├── regras.js       próxima doação, níveis, conquistas, ranking, benefícios e datas
    ├── servidor-local.js  regras de negócio e dados de exemplo; usado pelo backend e pelo modo sem servidor
    ├── icones.js       ícones como SVG
    ├── mapa.js, depoimentos.js   componentes usados por mais de uma página
    └── (um arquivo por página)
test/                   testes automáticos
package.json
O que o sistema faz
Cadastro e login de doadores e atendentes.
Cálculo da próxima doação (60 dias para homens e 90 para mulheres, com limite por ano), agendamento e cancelamento.
Atendente confirma a doação ou marca a falta. Só doações confirmadas contam.
Painel do doador com nível, impacto (pessoas ajudadas e sangue doado), sequência, histórico e conquistas.
Ranking da comunidade, com participação opcional e apelido.
Mapa do hemocentro com o botão "Como chegar".
Contadores gerais e depoimentos anônimos na página inicial.
Benefícios de deslocamento (voucher de app ou passagem de ônibus), liberados a partir da 2ª doação.
Segurança

O servidor faz:

Senhas guardadas com scrypt e sal próprio. Nenhuma senha em texto puro.
Token de login sorteado pelo servidor, válido por 7 dias. Quem a pessoa é e o que ela pode fazer é decidido no servidor, não no navegador.
Bloqueio depois de 5 senhas erradas em 10 minutos (por endereço e e-mail).
Dados enviados limitados a 100 KB. O servidor só entrega arquivos da pasta frontend.

O servidor não faz (e precisa ser resolvido antes de uso real):

HTTPS. Em produção, coloque o servidor atrás de um proxy com certificado.
Recuperação de senha, confirmação de e-mail e registro de auditoria.
Guardar os tokens em disco: ao reiniciar o servidor, todos precisam entrar de novo.
Atender muitos acessos ao mesmo tempo: os dados ficam num único arquivo, num único servidor.
Testes
bash
npm test

São 53 testes automáticos (regras, servidor local, ícones, mapa e servidor Node, incluindo login, permissões e arquivos estáticos).

Antes de entregar
Conferir com a norma do Ministério da Saúde: intervalos (60 e 90 dias), limite por ano (4 e 3), idade mínima (16 anos), pessoas ajudadas por doação (4) e volume por doação (450 ml). Valores em frontend/js/regras.js.
Confirmar com o hemocentro o telefone e o horário de funcionamento (HEMOCENTROS_LOCAIS, em frontend/js/servidor-local.js). Foram preenchidos a partir de reportagens.
Apagar os depoimentos de exemplo (selo "Exemplo") pelo painel do atendente e publicar só mensagens reais, com autorização.
Os benefícios de transporte são simulados: não existe parceria com Uber, 99 ou transporte público.
Apagar ou trocar as senhas das contas de teste antes de publicar o sistema.
O mapa usa o Google Maps e precisa de internet.