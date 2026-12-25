// Roda o código do servidor no Node, com os serviços do Google simulados.
const fs = require('fs'), path = require('path'), vm = require('vm');
const servicosSimulados = require('../demo/servicos.js');
module.exports = function criar(textos) {
  const { servicos, abas, arquivos, estado } = servicosSimulados(textos);
  const c = vm.createContext({ console: { log() {} }, Date, String, Number, Math, Object, ...servicos });
  for (const f of ['Regras', 'Dados', 'Instalacao', 'Processos', 'Painel', 'Portal']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f + '.js'), 'utf8'), c, f);
  return { c, abas, arquivos, estado };
};
