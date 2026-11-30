const crypto = require('node:crypto');

function gerar(senha) {
  const sal = crypto.randomBytes(16);
  const hash = crypto.scryptSync(String(senha), sal, 64);
  return 'scrypt$' + sal.toString('hex') + '$' + hash.toString('hex');
}

function conferir(senha, guardado) {
  const partes = String(guardado).split('$');
  if (partes.length !== 3 || partes[0] !== 'scrypt') {
    return false;
  }

  const esperado = Buffer.from(partes[2], 'hex');
  if (esperado.length === 0) {
    return false;
  }
  const hash = crypto.scryptSync(String(senha), Buffer.from(partes[1], 'hex'), esperado.length);
  return crypto.timingSafeEqual(hash, esperado);
}

module.exports = { gerar, conferir };
