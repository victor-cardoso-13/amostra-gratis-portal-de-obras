const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const A = path.join(__dirname, '..', 'amostras'), t = (n) => fs.readFileSync(path.join(A, n + '.txt'), 'utf8');
const criar = () => { const e = require('./emulador')({ n1: t('nota-1-ok'), n2: t('nota-2-valor-diferente'), ruim: 'borrão' }); e.c.instalar(); return e; };
const pdf = (b) => ({ base64: b, tipo: 'application/pdf' });
test('envio, arquivamento, repetição e termo', () => {
  const { c, abas, arquivos } = criar();
  assert.equal(c.enviarNota(pdf('n1'), 'Campo').status, 'Conferida');
  assert.equal(c.enviarNota(pdf('n1'), 'Campo').motivos[0], 'Nota já lançada');
  assert.equal(c.enviarNota(pdf('n2'), 'Campo').status, 'Revisar');
  const ruim = c.enviarNota(pdf('ruim'), 'Campo'); assert.equal(ruim.status, 'Falha'); assert.equal(ruim.contato, 'joao-exemplo@horizonte.com.br');
  c.CONFIG.contatoDemonstracao = ''; assert.equal(c.enviarNota(pdf('ruim'), 'Campo').contato, 'dono@exemplo.com');
  assert.deepStrictEqual(arquivos.map(a => a.pasta[0]), ['2', '1', '1', '1', '1']);
  const p = c.abrirPortal(); const n = p.notas.find(x => x.status === 'Conferida');
  assert.equal(c.gerarTermo(n.chave), c.gerarTermo(n.chave));
  assert.equal(arquivos.filter(a => a.nome.startsWith('TERMO')).length, 1);
  assert.ok(abas.Alertas.a.d.length >= 5);
});
test('certidão não repete alerta no dia seguinte', () => { const { c, abas } = criar(); const n = abas.Alertas.a.d.length; c.verificarCertidoes(); assert.equal(abas.Alertas.a.d.length, n); });
test('conta sem cadastro não entra; Campo não vê repasses nem gera termo', () => {
  const { c, abas, estado } = criar();
  estado.email = 'estranho@exemplo.com'; assert.throws(() => c.abrirPortal(), /não tem acesso/); assert.throws(() => c.enviarNota(pdf('n1'), 'Campo'), /não tem acesso/);
  estado.email = ''; assert.throws(() => c.abrirPortal(), /não tem acesso/);
  abas.Usuarios.a.d.push(['campo@exemplo.com', 'Campo', 'Campo']); estado.email = 'campo@exemplo.com';
  const p = c.abrirPortal('Diretoria'); assert.equal(p.perfil, 'Campo'); assert.equal(p.repasses, undefined); assert.equal(p.notas, undefined);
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
  const [rep, ok] = c.abrirPortal().notas;
  assert.throws(() => c.excluirNota(ok.link, 'Fiscal'), /não pode ser excluída/);
  abas.Usuarios.a.d.push(['campo@exemplo.com', 'Campo', 'Campo']); estado.email = 'campo@exemplo.com';
  assert.throws(() => c.excluirNota(rep.link), /não permite/); assert.throws(() => c.abrirPainel(), /não permite/);
  estado.email = 'dono@exemplo.com'; assert.throws(() => c.excluirNota(rep.link), /não permite/); c.excluirNota(rep.link, 'Fiscal');
  assert.deepStrictEqual(c.abrirPortal().notas.map(n => n.status), ['Conferida']);
  assert.throws(() => c.excluirNota(rep.link, 'Fiscal'), /já foi excluída/);
  assert.match(abas.Alertas.a.d.at(-1)[2], /excluiu a NF 1042/);
});
test('painel: só nota conferida soma no mês atual da obra', () => {
  const { c } = criar(); const v = () => [...c.abrirPainel().obras].map(o => o.realizado[5]); const [a, b] = v();
  c.enviarNota(pdf('n1'), 'Campo'); c.enviarNota(pdf('n2'), 'Campo');
  assert.deepStrictEqual(v(), [a + 8450, b]); assert.deepStrictEqual(v(), [a + 8450, b]);
});
test('só Campo e Fiscal enviam nota, e trocar de perfil é só da diretoria', () => {
  const { c, abas, estado } = criar();
  assert.throws(() => c.enviarNota(pdf('n1')), /não permite/); assert.throws(() => c.enviarNota(pdf('n1'), 'Compras'), /não permite/);
  assert.equal(c.enviarNota(pdf('n1'), 'Fiscal').status, 'Conferida');
  abas.Usuarios.a.d.push(['compras@exemplo.com', 'Compras', 'Compras']); estado.email = 'compras@exemplo.com';
  assert.throws(() => c.enviarNota(pdf('n2'), 'Campo'), /não permite/);
});
