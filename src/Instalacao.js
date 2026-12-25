/**
 * Rode `instalar` uma vez. Cria as pastas, a planilha e o formulário.
 * Para replicar o sistema: copie o projeto, ajuste CONFIG e rode `instalar` de novo.
 */
var CONFIG = {
  empresa: 'Construtora Horizonte (fictícia)',
  cnpj: '99999001000159',
  avisoCertidaoDias: 30,
  // Endereços fictícios da demonstração. No uso real, troque por null: valem os e-mails das contas.
  contatosDemonstracao: { Campo: 'joao-exemplo@horizonte.com.br', Fiscal: 'fiscal-exemplo@horizonte.com.br' },
  // Telas que a diretoria pode visualizar em "Ver como".
  perfisVisiveis: ['Campo', 'Fiscal'],
  obras: ['Residencial Aurora', 'Galpão Leste']
};

var ABAS = {
  Usuarios: ['email', 'nome', 'perfil'],
  Fornecedores: ['cnpj', 'nome'],
  Pedidos: ['pedido', 'cnpj', 'valor', 'obra'],
  Notas: ['recebida_em', 'numero', 'fornecedor', 'emissao', 'total', 'pedido', 'obra', 'status', 'motivos', 'arquivo', 'link', 'chave', 'enviada_por', 'termo'],
  Certidoes: ['fornecedor', 'certidao', 'validade', 'dias', 'situacao'],
  Equipe: ['nome', 'obra', 'diaria', 'adiantamento'],
  Presenca: ['carimbo', 'data', 'nome', 'presenca'],
  Repasses: ['nome', 'diarias', 'bruto', 'adiantamento', 'repasse'],
  Alertas: ['quando', 'tipo', 'mensagem']
};

function instalar() {
  soDono_();
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('PLANILHA')) throw new Error('Já instalado. Rode `desvincular` antes de instalar outra cópia.');

  var raiz = DriveApp.createFolder('Portal de Obras - Demonstração');
  var pasta = function (n) { return raiz.createFolder(n).getId(); };
  var ss = SpreadsheetApp.create('Portal de Obras - Base');
  DriveApp.getFileById(ss.getId()).moveTo(raiz);
  Object.keys(ABAS).forEach(function (n) {
    var aba = ss.insertSheet(n);
    // Texto puro: impede o Sheets de transformar CNPJ e chave em número.
    aba.getRange(1, 1, aba.getMaxRows(), ABAS[n].length).setNumberFormat('@');
    aba.getRange(1, 1, 1, ABAS[n].length).setValues([ABAS[n]]).setFontWeight('bold').setBackground('#1F3A4D').setFontColor('#FFFFFF');
    aba.setFrozenRows(1);
  });
  ss.deleteSheet(ss.getSheets()[0]);
  ['Pedidos:C', 'Notas:E', 'Certidoes:D', 'Equipe:C', 'Equipe:D', 'Repasses:B', 'Repasses:C', 'Repasses:D', 'Repasses:E'].forEach(function (r) {
    var p = r.split(':'); ss.getSheetByName(p[0]).getRange(p[1] + '2:' + p[1]).setNumberFormat('0.00');
  });

  props.setProperties({
    PLANILHA: ss.getId(), PASTA_ENTRADA: pasta('1. Notas para revisar'), PASTA_CONFERIDAS: pasta('2. Notas conferidas'), PASTA_TERMOS: pasta('3. Termos de recebimento')
  });
  dadosFicticios_();

  var form = FormApp.create('Presença no campo').setDescription('Demonstração com dados fictícios.');
  DriveApp.getFileById(form.getId()).moveTo(raiz);
  form.addDateItem().setTitle('Data').setRequired(true);
  form.addListItem().setTitle('Colaborador').setChoiceValues(ler_('Equipe').map(function (p) { return p.nome; })).setRequired(true);
  form.addMultipleChoiceItem().setTitle('Presença').setChoiceValues(['Integral', 'Meio período', 'Falta']).setRequired(true);
  props.setProperty('FORMULARIO', form.getPublishedUrl());
  ScriptApp.newTrigger('aoEnviarPresenca').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('verificarCertidoes').timeBased().everyDays(1).atHour(7).create();

  verificarCertidoes();
  atualizarRepasses_();
  console.log('Pronto: ' + raiz.getUrl());
}

/** Esquece a instalação atual sem apagar nenhum arquivo. */
function desvincular() {
  soDono_();
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  PropertiesService.getScriptProperties().deleteAllProperties();
}

/** Toda função sem "_" no fim pode ser chamada pelo navegador de quem abre o portal. Estas são só do dono. */
function soDono_() {
  var dono = Session.getEffectiveUser().getEmail();
  if (!dono || Session.getActiveUser().getEmail() !== dono) throw new Error('Só o dono do projeto pode fazer isto.');
}

function dadosFicticios_() {
  gravar_('Usuarios', [[Session.getEffectiveUser().getEmail(), 'Administrador da demonstração', 'Diretoria']]);
  gravar_('Fornecedores', [['99999002000101', 'Aço Forte Distribuidora Ltda'], ['99999003000148', 'Concreto Vale Ltda'], ['99999004000192', 'Elétrica Serrana Ltda']]);
  gravar_('Pedidos', [['PC-301', '99999002000101', 8450, CONFIG.obras[0]], ['PC-302', '99999003000148', 10800, CONFIG.obras[0]], ['PC-303', '99999004000192', 2638.8, CONFIG.obras[1]]]);
  var em = function (d) { return Utilities.formatDate(new Date(Date.now() + d * 864e5), 'America/Sao_Paulo', 'yyyy-MM-dd'); };
  gravar_('Certidoes', [
    ['Aço Forte Distribuidora Ltda', 'CND Federal', em(94), '', ''], ['Aço Forte Distribuidora Ltda', 'Regularidade do FGTS', em(12), '', ''],
    ['Concreto Vale Ltda', 'CND Federal', em(-3), '', ''], ['Elétrica Serrana Ltda', 'Débitos trabalhistas', em(61), '', '']]);
  // Nota de outra pessoa do campo: o João não vê, o fiscal vê.
  gravar_('Notas', [[em(-2) + ' 16:20', 5310, 'Elétrica Serrana Ltda', '2026-12-21', 2638.8, 'PC-303', CONFIG.obras[1], 'Revisar', 'Nota emitida para outro CNPJ', '', '', '35261299999004000192550010000053101000371700', 'maria-exemplo@horizonte.com.br', '']]);
  gravar_('Equipe', [['Bruno Lima', CONFIG.obras[0], 220, 300], ['Carla Dias', CONFIG.obras[0], 260, 0], ['Diego Rocha', CONFIG.obras[1], 220, 150]]);
  var p = [];
  [['Bruno Lima', 'IIIMI'], ['Carla Dias', 'IIIII'], ['Diego Rocha', 'IFIIM']].forEach(function (x) {
    x[1].split('').forEach(function (c, i) { p.push([em(-7 + i) + ' 07:00', em(-7 + i), x[0], { I: 'Integral', M: 'Meio período', F: 'Falta' }[c]]); });
  });
  gravar_('Presenca', p);
}
