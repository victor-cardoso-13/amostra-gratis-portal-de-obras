/**
 * Regras de negócio puras: não chamam nenhum serviço do Google.
 * Por isso rodam também no Node, onde são testadas (tests/regras.test.js).
 */

function soDigitos(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }

function cnpjValido(v) {
  var c = soDigitos(v);
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  var dv = function (base) {
    var peso = base.length - 7, soma = 0;
    for (var i = 0; i < base.length; i++) {
      soma += Number(base[i]) * peso--;
      if (peso < 2) peso = 9;
    }
    var r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  var d1 = dv(c.slice(0, 12));
  return c.slice(12) === '' + d1 + dv(c.slice(0, 12) + d1);
}

/** Dígito verificador da chave de acesso (módulo 11, pesos de 2 a 9 da direita para a esquerda). */
function dvChave(base43) {
  var soma = 0, peso = 2;
  for (var i = base43.length - 1; i >= 0; i--) {
    soma += Number(base43[i]) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }
  var r = soma % 11;
  return r < 2 ? 0 : 11 - r;
}

function chaveValida(chave) {
  var c = soDigitos(chave);
  return c.length === 44 && dvChave(c.slice(0, 43)) === Number(c[43]);
}

/** A chave já carrega CNPJ, série e número: serve para conferir o que foi lido no documento. */
function lerChave(chave) {
  var c = soDigitos(chave);
  return {
    anoMes: '20' + c.slice(2, 4) + '-' + c.slice(4, 6),
    cnpjEmitente: c.slice(6, 20),
    serie: Number(c.slice(22, 25)),
    numero: Number(c.slice(25, 34))
  };
}

function lerValor(txt) {
  if (typeof txt === 'number') return txt;
  var m = String(txt || '').match(/\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2}/);
  return m ? Number(m[0].replace(/\./g, '').replace(',', '.')) : null;
}

/** dd/mm/aaaa -> aaaa-mm-dd; devolve null se a data não existe. */
function lerData(txt) {
  var m = String(txt || '').match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!m) return null;
  var d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));
  if (d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[1]) return null;
  return m[3] + '-' + m[2] + '-' + m[1];
}

function semAcento(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }

function depoisDe(texto, rotulo, padrao, alcance) {
  var i = texto.search(rotulo);
  if (i < 0) return null;
  var m = texto.slice(i, i + (alcance || 160)).match(padrao);
  return m ? m[0] : null;
}

/** Lê o texto de um DANFE (PDF ou foto já convertidos em texto pelo OCR do Drive). */
function extrairNota(textoOriginal) {
  var t = semAcento(textoOriginal).toUpperCase();
  var nota = { chave: null, numero: null, cnpjEmitente: null, cnpjDestinatario: null, emissao: null, total: null, pedido: null };

  var candidatas = t.match(/(?:\d[ .\-\n]*){44}/g) || [];
  for (var i = 0; i < candidatas.length; i++) {
    if (chaveValida(candidatas[i])) { nota.chave = soDigitos(candidatas[i]); break; }
  }
  if (nota.chave) {
    var k = lerChave(nota.chave);
    nota.numero = k.numero;
    nota.cnpjEmitente = k.cnpjEmitente;
  }

  var cnpjs = (t.match(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g) || []).map(soDigitos);
  if (!nota.cnpjEmitente && cnpjs.length) nota.cnpjEmitente = cnpjs[0];
  nota.cnpjDestinatario = cnpjs.filter(function (c) { return c !== nota.cnpjEmitente; })[0] || null;

  if (nota.numero == null) {
    var n = depoisDe(t, /\bN[O.º°]*\s*[:.]?\s*\d/, /\d[\d.]*/, 30);
    if (n) nota.numero = Number(soDigitos(n));
  }
  nota.emissao = lerData(depoisDe(t, /DATA D[AE] EMISSAO/, /\d{2}\/\d{2}\/\d{4}/));
  nota.total = lerValor(depoisDe(t, /VALOR TOTAL DA NOTA/, /\d{1,3}(?:\.\d{3})*,\d{2}|\d+,\d{2}/));
  var p = depoisDe(t, /PEDIDO/, /PC-\d+/);
  nota.pedido = p || null;
  return nota;
}

/**
 * Confere a nota contra cadastro, pedido de compra e notas já lançadas.
 * Nunca corrige sozinha: o que não bate vira motivo de revisão para uma pessoa.
 */
function validarNota(nota, ctx) {
  if (!nota.chave && nota.total == null) {
    return { status: 'Revisar', motivos: ['Não foi possível ler. Envie o PDF ou uma foto mais nítida'], itens: [{ item: 'Leitura do documento', ok: false }] };
  }
  var motivos = [], itens = [];
  var conferir = function (item, problemas) {
    problemas = problemas.filter(Boolean);
    itens.push({ item: item, ok: !problemas.length });
    motivos = motivos.concat(problemas);
  };
  var pedido = nota.pedido ? ctx.pedidos[nota.pedido] : null;
  var dif = pedido && nota.total != null ? nota.total - pedido.valor : 0;

  conferir('Leitura do documento', [
    !nota.chave && 'Chave de acesso não foi lida',
    !nota.emissao && 'Data de emissão não foi lida',
    nota.total == null && 'Valor total não foi lido',
    nota.emissao && nota.emissao > ctx.hoje && 'Data de emissão no futuro'
  ]);
  conferir('Fornecedor cadastrado', [
    !cnpjValido(nota.cnpjEmitente) ? 'CNPJ do fornecedor inválido' : !ctx.fornecedores[nota.cnpjEmitente] && 'Fornecedor sem cadastro'
  ]);
  conferir('Emitida para a empresa', [nota.cnpjDestinatario !== ctx.cnpjEmpresa && 'Nota emitida para outro CNPJ']);
  conferir('Primeira vez que é enviada', [nota.chave && ctx.chavesLancadas.indexOf(nota.chave) >= 0 && 'Nota já lançada']);
  conferir('Pedido de compra', [!pedido ? 'Pedido de compra não encontrado' : pedido.cnpj !== nota.cnpjEmitente && 'Pedido é de outro fornecedor']);
  if (pedido && nota.total != null) {
    conferir('Valor igual ao do pedido', [Math.abs(dif) > 0.01 && 'Valor ' + reais(Math.abs(dif)) + (dif > 0 ? ' acima' : ' abaixo') + ' do pedido']);
  }
  return { status: motivos.length ? 'Revisar' : 'Conferida', motivos: motivos, itens: itens };
}

function reais(n) {
  var p = Number(n).toFixed(2).split('.');
  return 'R$ ' + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + p[1];
}

/** 2026-12-18_NF-1042_ACO-FORTE_8450-00.pdf */
function nomePadrao(nota, fornecedor, extensao) {
  var nome = semAcento(fornecedor || 'FORNECEDOR').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
  return [nota.emissao || 'SEM-DATA', 'NF-' + (nota.numero || 'SEM-NUMERO'), nome,
    nota.total == null ? 'SEM-VALOR' : nota.total.toFixed(2).replace('.', '-')].join('_') + '.' + extensao;
}

function diasEntre(deIso, ateIso) {
  return Math.round((Date.parse(ateIso + 'T00:00:00Z') - Date.parse(deIso + 'T00:00:00Z')) / 86400000);
}

function situacaoCertidao(validadeIso, hojeIso, avisoDias) {
  var dias = diasEntre(hojeIso, validadeIso);
  return { dias: dias, situacao: dias < 0 ? 'Vencida' : dias <= avisoDias ? 'Vence em breve' : 'Em dia' };
}

/**
 * Frequência -> repasse. Falta = 0, meio período = 0,5, integral = 1 diária.
 * Dois lançamentos da mesma pessoa no mesmo dia: vale o último, para não pagar em dobro.
 */
function calcularRepasses(registros, equipe) {
  var peso = { 'Integral': 1, 'Meio período': 0.5, 'Falta': 0 }, porDia = {}, soma = {};
  registros.forEach(function (r) {
    if (!(r.presenca in peso)) throw new Error('Presença desconhecida: ' + r.presenca);
    porDia[r.nome + '|' + r.data] = r;
  });
  Object.keys(porDia).forEach(function (k) {
    var r = porDia[k];
    soma[r.nome] = (soma[r.nome] || 0) + peso[r.presenca];
  });
  return equipe.map(function (p) {
    var diarias = soma[p.nome] || 0, bruto = diarias * p.diaria;
    return { nome: p.nome, diarias: diarias, bruto: bruto, adiantamento: p.adiantamento, repasse: Math.max(0, Math.round((bruto - p.adiantamento) * 100) / 100) };
  });
}

/** O que cada perfil pode ver e fazer. Conferido no servidor a cada chamada. */
var PERMISSOES = {
  'Campo': ['enviarNota', 'presenca'],
  'Compras': ['enviarNota', 'verNotas'],
  'Logística': ['enviarNota', 'verNotas', 'gerarTermo'],
  'Fiscal': ['enviarNota', 'verNotas', 'excluirNota', 'verCertidoes'],
  'Diretoria': ['enviarNota', 'presenca', 'verNotas', 'excluirNota', 'verCertidoes', 'gerarTermo', 'verRepasses', 'verPainel', 'trocarPerfil']
};
function pode(perfil, acao) { return (PERMISSOES[perfil] || []).indexOf(acao) >= 0; }

if (typeof module !== 'undefined') {
  module.exports = { soDigitos: soDigitos, cnpjValido: cnpjValido, dvChave: dvChave, chaveValida: chaveValida, lerChave: lerChave, lerValor: lerValor, lerData: lerData, extrairNota: extrairNota, validarNota: validarNota, nomePadrao: nomePadrao, situacaoCertidao: situacaoCertidao, calcularRepasses: calcularRepasses, pode: pode, reais: reais };
}
