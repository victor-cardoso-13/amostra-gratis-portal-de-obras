// Gera ../index.html: a mesma tela e as mesmas regras do Apps Script, com o Google simulado no navegador.
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), ler = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const textos = { n1: ler('amostras/nota-1-ok.txt'), n2: ler('amostras/nota-2-valor-diferente.txt'), n3: '' };
const codigo = ['Regras', 'Dados', 'Instalacao', 'Processos', 'Painel', 'Portal'].map(f => ler('src/' + f + '.js')).join('\n');
const nomes = ['PropertiesService', 'DriveApp', 'SpreadsheetApp', 'FormApp', 'ScriptApp', 'LockService', 'Session', 'Utilities', 'Drive', 'DocumentApp'];
const publicas = ['instalar', 'abrirPortal', 'abrirPainel', 'enviarNota', 'gerarTermo', 'excluirNota', 'aoEnviarPresenca'];
const base = `<script>
${ler('demo/servicos.js')}
const servicosDemo = servicosSimulados(${JSON.stringify(textos)}, (nome) => nome.startsWith('TERMO') ? 'exemplos/termo-de-recebimento.pdf' : null);
const servidorDemo = (function ({ ${nomes.join(', ')} }) {
${codigo}
return { ${publicas.join(', ')} };
})(servicosDemo.servicos);
servidorDemo.instalar();
const google = { script: { run: { withSuccessHandler: (ok) => ({ withFailureHandler: (erro) => new Proxy({}, { get: (_, f) => (...a) => setTimeout(() => {
  let r; try { if (f === 'enviarNota') a[0].base64 = atob(a[0].base64); r = servidorDemo[f](...a); } catch (e) { return erro(e); }
  ok(r === undefined ? null : JSON.parse(JSON.stringify(r)));
}, f === 'enviarNota' ? 2300 : 350) }) }) } } };
</script>`;
let h = ler('src/Portal.html');
const troca = (a, b) => { if (!h.includes(a)) throw new Error('não achei: ' + a); h = h.replace(a, () => b); };
troca('<base target="_top">\n', '');
troca('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Portal de Obras: demonstração</title>\n<meta name="description" content="Demonstração navegável de um portal de obras em Google Workspace, com dados fictícios.">');
troca('<body>', `<body>
<div class="atalhos"><div class="dentro"><p><b>Demonstração.</b> Toque para testar. Tudo roda no seu navegador e nada é gravado.</p><div class="botoes">
<button class="envio" data-nota="n1">Simular envio da nota 1<small>Sucesso</small></button><button class="envio" data-nota="n2">Simular envio da nota 2<small>Ponto de atenção</small></button>
<button class="envio" data-nota="n3">Simular foto ilegível<small>Falha</small></button><button data-visao="painel">Ver painel da diretoria</button>
<button data-visao="Campo">Ver visão do campo</button><button data-visao="Fiscal">Ver visão do contábil</button></div></div></div>`);
troca('<script>', base + '\n<script>');
troca('</body>', ler('demo/demonstracao.html') + '</body>');
fs.writeFileSync(path.join(R, 'index.html'), h);
console.log('index.html', h.length);
