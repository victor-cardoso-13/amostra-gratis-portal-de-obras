function doGet() {
  return HtmlService.createTemplateFromFile('Portal').evaluate().setTitle('Portal de Obras')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Quem está acessando vem da conta Google, nunca de algo digitado na tela. */
function usuario_() {
  var email = Session.getActiveUser().getEmail();
  var u = email && ler_('Usuarios').filter(function (x) { return String(x.email).toLowerCase() === email.toLowerCase(); })[0];
  if (!u) throw new Error('Sua conta não tem acesso ao portal. Fale com o administrador.');
  return u;
}
function exigir_(acao) {
  var u = usuario_();
  if (!pode(u.perfil, acao)) throw new Error('Seu perfil não permite esta ação.');
  return u;
}

/** Só a diretoria pode pré-visualizar a tela dos outros perfis. */
function abrirPortal(verComo) {
  var u = usuario_();
  var perfil = verComo && pode(u.perfil, 'trocarPerfil') && PERMISSOES[verComo] ? verComo : u.perfil;
  var r = { empresa: CONFIG.empresa, nome: u.nome, perfil: perfil, podeTrocar: pode(u.perfil, 'trocarPerfil'), perfis: Object.keys(PERMISSOES), acoes: PERMISSOES[perfil] };
  if (pode(perfil, 'presenca')) r.formulario = PropertiesService.getScriptProperties().getProperty('FORMULARIO');
  if (pode(perfil, 'verNotas')) r.notas = ler_('Notas').reverse().slice(0, 30).map(function (n) {
    return { numero: n.numero, fornecedor: n.fornecedor, total: n.total === '' ? null : n.total, obra: n.obra, status: n.status, motivos: n.motivos, link: n.link, chave: n.chave, termo: n.termo, contato: String(n.enviada_por).indexOf('@') > 0 ? n.enviada_por : CONFIG.contatoDemonstracao };
  });
  if (pode(perfil, 'verCertidoes')) r.certidoes = ler_('Certidoes').map(function (c) { return { fornecedor: c.fornecedor, certidao: c.certidao, dias: c.dias, situacao: c.situacao }; });
  if (pode(perfil, 'verRepasses')) r.repasses = ler_('Repasses').map(function (x) { return { nome: x.nome, diarias: x.diarias, repasse: x.repasse }; });
  return r;
}

function enviarNota(arquivo) {
  var u = exigir_('enviarNota');
  if (!arquivo || !arquivo.base64) throw new Error('Nenhum arquivo recebido.');
  if (arquivo.base64.length > 14e6) throw new Error('O arquivo passa de 10 MB.');
  return processarNota_(Utilities.newBlob(Utilities.base64Decode(arquivo.base64), arquivo.tipo, 'nota'), CONFIG.contatoDemonstracao || u.email);
}

function gerarTermo(chave) { return criarTermo_(chave, exigir_('gerarTermo').nome); }

function excluirNota(link) { removerNota_(String(link), exigir_('excluirNota').nome); }
