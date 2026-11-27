var formLogin = document.getElementById('formLogin');

var sessaoAtual = lerSessao();
if (sessaoAtual) {
  window.location.href = paginaInicial(sessaoAtual.usuario);
}

if (window.location.search.indexOf('cadastro=ok') !== -1) {
  mostrarMensagem('Conta criada! Entre com o seu e-mail e a sua senha.', 'sucesso');
}

formLogin.addEventListener('submit', async function (evento) {
  evento.preventDefault();
  try {
    var dados = await chamarApi('POST', '/api/auth/login', {
      email: document.getElementById('email').value,
      senha: document.getElementById('senha').value
    });
    salvarSessao(dados);
    window.location.href = paginaInicial(dados.usuario);
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
});
