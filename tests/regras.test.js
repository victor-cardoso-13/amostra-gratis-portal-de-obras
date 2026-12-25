const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const R = require('../src/Regras.js');
const A = path.join(__dirname, '..', 'amostras');
const esp = JSON.parse(fs.readFileSync(path.join(A, 'esperado.json')));
const pedidos = { 'PC-301': { cnpj: '99999002000101', valor: 8450 }, 'PC-302': { cnpj: '99999003000148', valor: 10800 }, 'PC-303': { cnpj: '99999004000192', valor: 2638.8 } };
const ctx = (x) => Object.assign({ hoje: '2026-12-25', cnpjEmpresa: esp.empresa, fornecedores: esp.fornecedores, pedidos, chavesLancadas: [] }, x);
const ler = (n) => R.extrairNota(fs.readFileSync(path.join(A, n + '.txt'), 'utf8'));

for (const e of esp.notas) test('lê ' + e.arquivo, () => {
  const { arquivo, ...campos } = e; assert.deepStrictEqual(ler(arquivo), campos);
});
test('nota certa é conferida', () => { const v = R.validarNota(ler('nota-1-ok'), ctx()); assert.equal(v.status, 'Conferida'); assert.deepStrictEqual(v.motivos, []); assert.equal(v.itens.length, 6); assert.ok(v.itens.every(i => i.ok)); });
test('valor diferente do pedido vai para revisão', () => assert.deepStrictEqual(R.validarNota(ler('nota-2-valor-diferente'), ctx()).motivos, ['Valor R$ 360,00 acima do pedido']));
test('nota de outro CNPJ vai para revisão', () => assert.deepStrictEqual(R.validarNota(ler('nota-3-outro-cnpj'), ctx()).motivos, ['Nota emitida para outro CNPJ']));
test('nota repetida vai para revisão', () => { const n = ler('nota-1-ok'); assert.deepStrictEqual(R.validarNota(n, ctx({ chavesLancadas: [n.chave] })).motivos, ['Nota já lançada']); });
test('texto ilegível nunca é conferido', () => { const v = R.validarNota(R.extrairNota('foto borrada 123'), ctx()); assert.equal(v.status, 'Falha'); assert.deepStrictEqual(v.motivos, ['Chave de acesso não foi lida', 'Data de emissão não foi lida', 'Valor total não foi lido', 'CNPJ do fornecedor inválido', 'Nota emitida para outro CNPJ', 'Pedido de compra não encontrado']); });
test('um dígito errado do OCR derruba a chave', () => { const c = esp.notas[0].chave; assert.ok(R.chaveValida(c)); assert.ok(!R.chaveValida(c.slice(0, 30) + ((+c[30] + 1) % 10) + c.slice(31))); });
test('CNPJ', () => { assert.ok(R.cnpjValido('99.999.001/0001-59')); assert.ok(!R.cnpjValido('99.999.001/0001-58')); assert.ok(!R.cnpjValido('00000000000000')); });
test('datas impossíveis são recusadas', () => { assert.equal(R.lerData('31/02/2026'), null); assert.equal(R.lerData('29/02/2028'), '2028-02-29'); });
test('nome padrão do arquivo', () => assert.equal(R.nomePadrao(ler('nota-1-ok'), 'Aço Forte Distribuidora Ltda', 'pdf'), '2026-12-18_NF-1042_ACO-FORTE-DISTRIBUIDORA-LTDA_8450-00.pdf'));
test('certidões', () => { const s = (v) => R.situacaoCertidao(v, '2026-12-25', 30).situacao; assert.deepStrictEqual(['2026-12-24', '2026-12-25', '2027-01-24', '2027-01-25'].map(s), ['Vencida', 'Vence em breve', 'Vence em breve', 'Em dia']); });
test('repasse: meio período, falta, adiantamento e lançamento repetido', () => {
  const r = [['01', 'Integral'], ['02', 'Meio período'], ['03', 'Falta'], ['01', 'Integral']].map(([d, p]) => ({ nome: 'Ana', data: '2026-12-' + d, presenca: p }));
  assert.deepStrictEqual(R.calcularRepasses(r, [{ nome: 'Ana', diaria: 200, adiantamento: 50 }]), [{ nome: 'Ana', diarias: 1.5, bruto: 300, adiantamento: 50, repasse: 250 }]);
  assert.throws(() => R.calcularRepasses([{ nome: 'Ana', data: 'x', presenca: 'Talvez' }], []));
});
test('permissões por perfil', () => { assert.ok(!R.pode('Campo', 'verRepasses')); assert.ok(!R.pode('Campo', 'gerarTermo')); assert.ok(R.pode('Fiscal', 'verRepasses')); assert.ok(R.pode('Diretoria', 'verPainel')); assert.ok(!R.pode('Diretoria', 'enviarNota')); assert.ok(!R.pode('Diretoria', 'excluirNota')); assert.ok(!R.pode('Inexistente', 'enviarNota')); });
