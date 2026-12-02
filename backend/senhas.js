// Senhas guardadas com bcrypt (bcryptjs, sem compilacao nativa).
// Contas criadas antes desta versao usavam scrypt: continuam entrando, e as novas ja nascem com bcrypt.

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');

const CUSTO = 10;

function gerar(senha) {
  return bcrypt.hashSync(String(senha), CUSTO);
}

function conferirScrypt(senha, guardado) {
  const partes = guardado.split('$');
  if (partes.length !== 3) {
    return false;
  }

  const esperado = Buffer.from(partes[2], 'hex');
  if (esperado.length === 0) {
    return false;
  }
  const hash = crypto.scryptSync(String(senha), Buffer.from(partes[1], 'hex'), esperado.length);
  return crypto.timingSafeEqual(hash, esperado);
}

function conferir(senha, guardado) {
  const texto = String(guardado);

  if (texto.indexOf('scrypt$') === 0) {
    return conferirScrypt(senha, texto);
  }
  try {
    return bcrypt.compareSync(String(senha), texto);
  } catch (erro) {
    return false;
  }
}

module.exports = { gerar, conferir };
