/**
 * Prévia do painel executivo. Na entrega ele é montado no Looker Studio, lendo as mesmas abas da planilha.
 * O histórico abaixo é fictício. O mês atual soma as notas conferidas no portal, então muda a cada envio.
 */
var HISTORICO = [
  { obra: 'Residencial Aurora', orcamento: 780000, previsto: [96000, 104000, 98000, 112000, 108000, 90000], realizado: [91200, 108700, 95400, 118300, 104900, 46800] },
  { obra: 'Galpão Leste', orcamento: 410000, previsto: [38000, 52000, 61000, 57000, 49000, 44000], realizado: [36500, 49800, 66200, 55100, 47300, 21400] }
];

function abrirPainel() {
  exigir_('verPainel');
  var notas = ler_('Notas'), equipe = {};
  ler_('Equipe').forEach(function (p) { equipe[p.nome] = p.obra; });
  var hoje = hoje_().split('-'), meses = [];
  for (var i = 5; i >= 0; i--) {
    var m = (Number(hoje[1]) - 1 - i + 12) % 12;
    meses.push(['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][m]);
  }
  return {
    meses: meses, atualizado: agora_('HH:mm'),
    obras: HISTORICO.map(function (h) {
      var soma = notas.filter(function (n) { return n.obra === h.obra && n.status === 'Conferida'; }).reduce(function (s, n) { return s + n.total; }, 0);
      var realizado = h.realizado.slice();
      realizado[5] += soma;
      return { obra: h.obra, orcamento: h.orcamento, previsto: h.previsto, realizado: realizado };
    }),
    notas: notas.map(function (n) { return { obra: n.obra, status: n.status, total: n.total === '' ? 0 : n.total, numero: n.numero, fornecedor: n.fornecedor, motivos: n.motivos }; }),
    repasses: ler_('Repasses').map(function (r) { return { nome: r.nome, obra: equipe[r.nome] || '', repasse: r.repasse }; }),
    certidoes: ler_('Certidoes').map(function (c) { return { certidao: c.certidao, fornecedor: c.fornecedor, dias: c.dias, situacao: c.situacao }; })
  };
}
