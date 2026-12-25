const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'amostras'), t = (n) => fs.readFileSync(path.join(A, n + '.txt'), 'utf8');
const criar = () => { const e = require('./emulador')({ n1: t('nota-1-ok'), n2: t('nota-2-valor-diferente'), ruim: 'borrão' }); e.c.instalar(); return e; };
const pdf = (b) => ({ base64: b, tipo: 'application/pdf' });
test('envio, arquivamento, repetição e termo', () => {
  const { c, abas, arquivos } = criar();
  assert.equal(c.enviarNota(pdf('n1'), 'Campo').status, 'Conferida');
  assert.equal(c.enviarNota(pdf('n1'), 'Campo').motivos[0], 'Nota já lançada');
  assert.equal(c.enviarNota(pdf('n2'), 'Campo').status, 'Revisar');
  const ruim = c.enviarNota(pdf('ruim'), 'Campo'); assert.equal(ruim.status, 'Falha'); assert.equal(ruim.contato, 'fiscal-exemplo@horizonte.com.br');
  c.enviarNota(pdf('ruim'), 'Campo');
  assert.deepStrictEqual(arquivos.map(a => a.pasta[0]), ['2', '1', '1', '1', '1']);
  const p = c.abrirPortal('Fiscal'); const n = p.notas.find(x => x.status === 'Conferida');
  assert.equal(c.gerarTermo(n.chave, 'Fiscal'), c.gerarTermo(n.chave, 'Fiscal'));
  assert.equal(arquivos.filter(a => a.nome.startsWith('TERMO')).length, 1);
  assert.ok(abas.Alertas.a.d.length >= 5);
});
test('certidão não repete alerta no dia seguinte', () => { const { c, abas } = criar(); const n = abas.Alertas.a.d.length; c.verificarCertidoes(); assert.equal(abas.Alertas.a.d.length, n); });
test('conta sem cadastro não entra; Campo não vê repasses nem gera termo', () => {
  const { c, abas, estado } = criar();
  estado.email = 'estranho@exemplo.com'; assert.throws(() => c.abrirPortal(), /não tem acesso/); assert.throws(() => c.enviarNota(pdf('n1'), 'Campo'), /não tem acesso/);
  estado.email = ''; assert.throws(() => c.abrirPortal(), /não tem acesso/);
  abas.Usuarios.a.d.push(['campo@exemplo.com', 'Campo', 'Campo']); estado.email = 'campo@exemplo.com';
  const p = c.abrirPortal('Diretoria'); assert.equal(p.perfil, 'Campo'); assert.equal(p.repasses, undefined); assert.equal(p.certidoes, undefined);
  assert.throws(() => c.gerarTermo('x'), /não permite/);
});
test('presença recalcula o repasse', () => {
  const { c, abas } = criar(); const v = () => abas.Repasses.a.d[2][4]; const antes = v();
  const it = (k, r) => ({ getItem: () => ({ getTitle: () => k }), getResponse: () => r });
  c.aoEnviarPresenca({ response: { getItemResponses: () => [it('Data', '2026-01-05'), it('Colaborador', 'Carla Dias'), it('Presença', 'Integral')] } });
  assert.equal(v() - antes, 260);
});
test('usuário do portal não consegue desinstalar nem reinstalar', () => {
  const { c, estado } = criar(); estado.email = 'campo@exemplo.com';
  assert.throws(() => c.desvincular(), /Só o dono/); assert.throws(() => c.instalar(), /Só o dono/);
});
test('exclui a repetida, preserva a conferida e registra quem excluiu', () => {
  const { c, abas, estado } = criar(); c.enviarNota(pdf('n1'), 'Campo'); c.enviarNota(pdf('n1'), 'Campo');
  const [rep, ok] = c.abrirPortal('Fiscal').notas;
  assert.throws(() => c.excluirNota(ok.link, 'Fiscal'), /não pode ser excluída/);
  abas.Usuarios.a.d.push(['campo@exemplo.com', 'Campo', 'Campo']); estado.email = 'campo@exemplo.com';
  assert.throws(() => c.excluirNota(rep.link), /não permite/); assert.throws(() => c.abrirPainel(), /não permite/);
  estado.email = 'dono@exemplo.com'; assert.throws(() => c.excluirNota(rep.link), /não permite/); c.excluirNota(rep.link, 'Fiscal');
  assert.deepStrictEqual(c.abrirPortal('Fiscal').notas.map(n => n.status), ['Conferida', 'Revisar']);
  assert.throws(() => c.excluirNota(rep.link, 'Fiscal'), /já foi excluída/);
  assert.match(abas.Alertas.a.d.at(-1)[2], /excluiu a NF 1042/);
});
test('painel: só nota conferida soma no mês atual da obra', () => {
  const { c } = criar(); const v = () => [...c.abrirPainel().obras].map(o => o.realizado[5]); const [a, b] = v();
  c.enviarNota(pdf('n1'), 'Campo'); c.enviarNota(pdf('n2'), 'Campo');
  assert.deepStrictEqual(v(), [a + 8450, b]); assert.deepStrictEqual(v(), [a + 8450, b]);
});
test('só o campo envia nota, e trocar de tela é só da diretoria', () => {
  const { c, abas, estado } = criar();
  assert.throws(() => c.enviarNota(pdf('n1')), /não permite/); assert.throws(() => c.enviarNota(pdf('n1'), 'Fiscal'), /não permite/);
  abas.Usuarios.a.d.push(['fiscal@exemplo.com', 'Fiscal', 'Fiscal']); estado.email = 'fiscal@exemplo.com';
  assert.throws(() => c.enviarNota(pdf('n2'), 'Campo'), /não permite/);
});
test('o campo vê só as notas dele; o fiscal vê todas e sabe com quem falar', () => {
  const { c, abas, estado } = criar();
  assert.equal(c.abrirPortal().perfil, 'Campo'); assert.equal(c.abrirPortal().notas.length, 0); assert.equal(c.abrirPortal('Diretoria').notas, undefined);
  c.CONFIG.contatosDemonstracao = null;
  abas.Usuarios.a.d.push(['ana@exemplo.com', 'Ana', 'Campo'], ['beto@exemplo.com', 'Beto', 'Campo'], ['fiscal@exemplo.com', 'Fiscal', 'Fiscal']);
  estado.email = 'ana@exemplo.com'; c.enviarNota(pdf('n1')); estado.email = 'beto@exemplo.com'; assert.equal(c.enviarNota(pdf('n2')).contato, 'fiscal@exemplo.com');
  assert.deepStrictEqual([...c.abrirPortal('Fiscal').notas].map(n => n.numero), [877]);
  estado.email = 'fiscal@exemplo.com';
  assert.deepStrictEqual([...c.abrirPortal().notas].map(n => n.contato), ['beto@exemplo.com', 'ana@exemplo.com', 'maria-exemplo@horizonte.com.br']);
});
