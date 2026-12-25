// Emula só o necessário do Google para exercitar o fluxo completo no Node. Não substitui o teste na conta real.
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function criar(textos) {
  const props = {}, abas = {}, arquivos = []; let id = 0;
  const range = (a, l, c, nl, nc) => ({
    setNumberFormat() { return this; }, setFontWeight() { return this; }, setBackground() { return this; }, setFontColor() { return this; },
    setValues(v) { if (v.length !== nl || v[0].length !== nc) throw new Error('tamanho do intervalo'); v.forEach((r, i) => { a.d[l - 1 + i] = a.d[l - 1 + i] || []; r.forEach((x, j) => a.d[l - 1 + i][c - 1 + j] = x); }); return this; },
    setValue(v) { a.d[l - 1][c - 1] = v; }, clearContent() { a.d.splice(l - 1, nl); }
  });
  const aba = (n) => { const a = { n, d: [] }; return { a, getMaxRows: () => 1000, setFrozenRows() {}, getLastRow: () => a.d.length, deleteRow: (l) => a.d.splice(l - 1, 1), getRange: (l, c, nl = 1, nc = 1) => range(a, l, c, nl, nc), getDataRange: () => ({ getValues: () => a.d.map(r => r.slice()) }) }; };
  const ss = { getId: () => 'SS', insertSheet: (n) => abas[n] = aba(n), deleteSheet() {}, getSheets: () => [{}], getSheetByName: (n) => abas[n] };
  const pasta = (n) => ({ getId: () => n, getUrl: () => 'url/' + n, createFolder: pasta, createFile: (b) => { const url = 'https://drive.google.com/file/d/arquivoficticio' + String(++id).padStart(12, '0') + '/view'; arquivos.push({ pasta: n, nome: b.nome }); return { getUrl: () => url }; } });
  const blob = (dados, tipo, nome) => ({ dados, tipo, nome, getContentType() { return this.tipo; }, setName(x) { this.nome = x; return this; } });
  const arq = { moveTo() {}, setTrashed() {}, getAs: () => blob('', 'application/pdf', '') };
  const par = { setHeading() { return this; }, setItalic() { return this; } };
  const gat = () => { const g = { forForm: () => g, onFormSubmit: () => g, timeBased: () => g, everyDays: () => g, atHour: () => g, create() {} }; return g; };
  const item = () => { const i = { setTitle: () => i, setChoiceValues: () => i, setRequired: () => i }; return i; };
  const estado = { email: 'dono@exemplo.com' };
  const c = vm.createContext({
    console: { log() {} }, Date, String, Number, Math, Object,
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props[k] || null, setProperty: (k, v) => props[k] = v, setProperties: (o) => Object.assign(props, o) }) },
    DriveApp: { createFolder: pasta, getFolderById: pasta, getFileById: () => arq },
    SpreadsheetApp: { create: () => ss, openById: () => ss, flush() {} },
    FormApp: { create: () => ({ setDescription() { return this; }, getId: () => 'F', addDateItem: item, addListItem: item, addMultipleChoiceItem: item, getPublishedUrl: () => 'url/form' }) },
    ScriptApp: { newTrigger: gat }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Session: { getActiveUser: () => ({ getEmail: () => estado.email }), getEffectiveUser: () => ({ getEmail: () => 'dono@exemplo.com' }) },
    Utilities: { formatDate: (d, z, f) => { const s = new Date(d - 3 * 36e5).toISOString(); return f === 'HH:mm' ? s.slice(11, 16) : f === 'yyyy-MM-dd' ? s.slice(0, 10) : s.slice(0, 16).replace('T', ' '); }, base64Decode: (b) => b, newBlob: blob },
    Drive: { Files: { create: (m, b) => ({ id: b.dados }) } },
    DocumentApp: { ParagraphHeading: { HEADING1: 1 }, openById: (i) => ({ getBody: () => ({ getText: () => textos[i] }) }), create: () => ({ getId: () => 'D', saveAndClose() {}, getBody: () => ({ appendParagraph: () => par, appendTable() {} }) }) }
  });
  for (const f of ['Regras', 'Dados', 'Instalacao', 'Processos', 'Painel', 'Portal']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), c, f);
  return { c, abas, arquivos, estado };
};
