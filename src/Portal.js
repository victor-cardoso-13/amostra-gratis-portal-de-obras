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
/** Quem pode trocar de perfil (a diretoria) age com as permissões da tela que está vendo. */
function perfilAtivo_(u, verComo) {
  if (!pode(u.perfil, 'trocarPerfil')) return u.perfil;
  return CONFIG.perfisVisiveis.indexOf(verComo) >= 0 ? verComo : u.perfil;
}
function emailDoCampo_(u) { return CONFIG.contatosDemonstracao ? CONFIG.contatosDemonstracao.Campo : u.email; }
/** O campo fala com o fiscal; o fiscal fala com quem enviou. */
function contatoPara_(perfil, autor) {
  if (perfil !== 'Campo') return autor;
  if (CONFIG.contatosDemonstracao) return CONFIG.contatosDemonstracao.Fiscal;
  return (ler_('Usuarios').filter(function (x) { return x.perfil === 'Fiscal'; })[0] || {}).email || '';
}
function exigir_(acao, verComo) {
  var u = usuario_();
  if (!pode(perfilAtivo_(u, verComo), acao)) throw new Error('Seu perfil não permite esta ação.');
  return u;
}

function abrirPortal(verComo) {
  var u = usuario_(), troca = pode(u.perfil, 'trocarPerfil');
  var perfil = perfilAtivo_(u, troca ? verComo || CONFIG.perfisVisiveis[0] : null);
  var r = { empresa: CONFIG.empresa, nome: u.nome, perfil: perfil, podeTrocar: troca, perfis: CONFIG.perfisVisiveis, acoes: PERMISSOES[perfil] };
  if (pode(perfil, 'presenca')) r.formulario = PropertiesService.getScriptProperties().getProperty('FORMULARIO');
  var soMinhas = pode(perfil, 'verMinhasNotas');
  if (soMinhas || pode(perfil, 'verNotas')) {
    var fiscal = soMinhas ? contatoPara_(perfil) : null;
    r.notas = ler_('Notas').filter(function (n) { return !soMinhas || n.enviada_por === emailDoCampo_(u); }).reverse().slice(0, 30).map(function (n) {
      return { numero: n.numero, fornecedor: n.fornecedor, total: n.total === '' ? null : n.total, obra: n.obra, status: n.status, motivos: n.motivos, link: n.link, chave: n.chave, termo: n.termo, contato: soMinhas ? fiscal : n.enviada_por };
    });
  }
  if (pode(perfil, 'verCertidoes')) r.certidoes = ler_('Certidoes').map(function (c) { return { fornecedor: c.fornecedor, certidao: c.certidao, dias: c.dias, situacao: c.situacao }; });
  if (pode(perfil, 'verRepasses')) r.repasses = ler_('Repasses').map(function (x) { return { nome: x.nome, diarias: x.diarias, repasse: x.repasse }; });
  return r;
}

function enviarNota(arquivo, verComo) {
  var u = exigir_('enviarNota', verComo);
  if (!arquivo || !arquivo.base64) throw new Error('Nenhum arquivo recebido.');
  if (arquivo.base64.length > 14e6) throw new Error('O arquivo passa de 10 MB.');
  var r = processarNota_(Utilities.newBlob(Utilities.base64Decode(arquivo.base64), arquivo.tipo, 'nota'), emailDoCampo_(u));
  r.contato = contatoPara_('Campo');
  return r;
}

function gerarTermo(chave, verComo) { return criarTermo_(chave, exigir_('gerarTermo', verComo).nome); }

function excluirNota(link, verComo) { removerNota_(String(link), exigir_('excluirNota', verComo).nome); }
