/** Acesso à planilha. Sempre em lote: uma leitura por aba, não uma por célula. */
var ss_;
function base_() { return ss_ || (ss_ = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('PLANILHA'))); }

function ler_(nome) {
  var v = base_().getSheetByName(nome).getDataRange().getValues(), cab = v.shift();
  return v.map(function (l, i) {
    var o = { _linha: i + 2 };
    cab.forEach(function (c, j) { o[c] = l[j]; });
    return o;
  });
}
function gravar_(nome, linhas) {
  if (!linhas.length) return;
  var aba = base_().getSheetByName(nome);
  aba.getRange(aba.getLastRow() + 1, 1, linhas.length, linhas[0].length).setValues(linhas);
}
function trocarConteudo_(nome, linhas) {
  var aba = base_().getSheetByName(nome);
  if (aba.getLastRow() > 1) aba.getRange(2, 1, aba.getLastRow() - 1, ABAS[nome].length).clearContent();
  gravar_(nome, linhas);
}
function agora_(fmt) { return Utilities.formatDate(new Date(), 'America/Sao_Paulo', fmt || 'yyyy-MM-dd HH:mm'); }
function hoje_() { return agora_('yyyy-MM-dd'); }
function pasta_(chave) { return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty(chave)); }

/** Só um envio grava por vez: evita que a mesma nota entre duas vezes ao mesmo tempo. */
function comTrava_(f) {
  var t = LockService.getScriptLock();
  t.waitLock(20000);
  try { return f(); } finally { SpreadsheetApp.flush(); t.releaseLock(); }
}
