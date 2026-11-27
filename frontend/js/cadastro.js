var formCadastro = document.getElementById('formCadastro');

formCadastro.addEventListener('submit', async function (evento) {
  evento.preventDefault();
  try {
    await chamarApi('POST', '/api/auth/cadastro', {
      nome: document.getElementById('nome').value,
      email: document.getElementById('email').value,
      sexo: document.getElementById('sexo').value,
      tipoSanguineo: document.getElementById('tipo').value,
      dataNascimento: document.getElementById('nascimento').value,
      cidade: document.getElementById('cidade').value,
      senha: document.getElementById('senha').value,
      consentimento: document.getElementById('consentimento').checked
    });
    window.location.href = 'login.html?cadastro=ok';
  } catch (erro) {
    mostrarMensagem(erro.message, 'erro');
  }
});
