/** Texto do documento: o Drive converte PDF ou foto em Documento Google (OCR) e o temporário é descartado. */
function textoDoArquivo_(blob) {
  var doc = Drive.Files.create({ name: 'temporário - leitura', mimeType: 'application/vnd.google-apps.document' }, blob, { ocrLanguage: 'pt' });
  try { return DocumentApp.openById(doc.id).getBody().getText(); }
  finally { DriveApp.getFileById(doc.id).setTrashed(true); }
}

function processarNota_(blob, usuario) {
  var extensao = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[blob.getContentType()];
  if (!extensao) throw new Error('Envie um PDF ou uma foto (JPG ou PNG).');
  var nota = extrairNota(textoDoArquivo_(blob));
  return comTrava_(function () {
    var fornecedores = {}, pedidos = {};
    ler_('Fornecedores').forEach(function (f) { fornecedores[f.cnpj] = f.nome; });
    ler_('Pedidos').forEach(function (p) { pedidos[p.pedido] = p; });
    var r = validarNota(nota, {
      hoje: hoje_(), cnpjEmpresa: CONFIG.cnpj, fornecedores: fornecedores, pedidos: pedidos,
      chavesLancadas: ler_('Notas').map(function (n) { return n.chave; })
    });
    var fornecedor = fornecedores[nota.cnpjEmitente] || 'Sem cadastro';
    var nome = nomePadrao(nota, fornecedor, extensao);
    var arquivo = pasta_(r.status === 'Conferida' ? 'PASTA_CONFERIDAS' : 'PASTA_ENTRADA').createFile(blob.setName(nome));
    gravar_('Notas', [[agora_(), nota.numero || '', fornecedor, nota.emissao || '', nota.total == null ? '' : nota.total, nota.pedido || '',
      (pedidos[nota.pedido] || {}).obra || '', r.status, r.motivos.join('; '), nome, arquivo.getUrl(), nota.chave || '', usuario, '']]);
    if (r.status !== 'Conferida') gravar_('Alertas', [[agora_(), 'Nota fiscal', 'NF ' + (nota.numero || 'ilegível') + ': ' + r.motivos.join('; ')]]);
    return { numero: nota.numero, fornecedor: fornecedor, total: nota.total, emissao: nota.emissao, pedido: nota.pedido, status: r.status, motivos: r.motivos, itens: r.itens, arquivo: nome };
  });
}

/** Roda todo dia às 7h. Só registra alerta quando a situação muda, para não repetir aviso. */
function verificarCertidoes() {
  comTrava_(function () {
    var linhas = ler_('Certidoes'), alertas = [];
    trocarConteudo_('Certidoes', linhas.map(function (c) {
      var s = situacaoCertidao(c.validade, hoje_(), CONFIG.avisoCertidaoDias);
      if (s.situacao !== c.situacao && s.situacao !== 'Em dia') {
        alertas.push([agora_(), 'Certidão', c.fornecedor + ' - ' + c.certidao + ': ' + (s.dias < 0 ? 'vencida há ' + -s.dias : 'vence em ' + s.dias) + ' dias']);
      }
      return [c.fornecedor, c.certidao, c.validade, s.dias, s.situacao];
    }));
    gravar_('Alertas', alertas);
  });
}

function aoEnviarPresenca(e) {
  var r = {};
  e.response.getItemResponses().forEach(function (i) { r[i.getItem().getTitle()] = i.getResponse(); });
  comTrava_(function () {
    gravar_('Presenca', [[agora_(), r['Data'], r['Colaborador'], r['Presença']]]);
    atualizarRepasses_();
  });
}

function atualizarRepasses_() {
  trocarConteudo_('Repasses', calcularRepasses(ler_('Presenca'), ler_('Equipe')).map(function (x) {
    return [x.nome, x.diarias, x.bruto, x.adiantamento, x.repasse];
  }));
}

function criarTermo_(chave, usuario) {
  return comTrava_(function () {
    var n = ler_('Notas').filter(function (x) { return x.chave === chave && x.status === 'Conferida'; })[0];
    if (!n) throw new Error('Só notas conferidas geram termo.');
    if (n.termo) return n.termo;
    var doc = DocumentApp.create('temporário - termo'), c = doc.getBody();
    try {
      c.appendParagraph('Termo de recebimento de materiais').setHeading(DocumentApp.ParagraphHeading.HEADING1);
      c.appendParagraph(CONFIG.empresa);
      c.appendParagraph('Documento de demonstração, com dados fictícios.').setItalic(true);
      c.appendTable([['Obra', n.obra], ['Fornecedor', n.fornecedor], ['Nota fiscal', String(n.numero)], ['Pedido de compra', n.pedido], ['Valor', reais(n.total)], ['Recebido em', agora_('dd/MM/yyyy HH:mm')], ['Registrado por', usuario]]);
      c.appendParagraph('\nDeclaro que os materiais da nota acima foram recebidos e conferidos.').setItalic(false);
      c.appendParagraph('\n\n______________________________\nResponsável pelo recebimento');
      doc.saveAndClose();
      var pdf = pasta_('PASTA_TERMOS').createFile(DriveApp.getFileById(doc.getId()).getAs('application/pdf').setName('TERMO_NF-' + n.numero + '.pdf'));
      base_().getSheetByName('Notas').getRange(n._linha, ABAS.Notas.indexOf('termo') + 1).setValue(pdf.getUrl());
      return pdf.getUrl();
    } finally { DriveApp.getFileById(doc.getId()).setTrashed(true); }
  });
}

/** Nota conferida não sai. O arquivo vai para a lixeira do Drive (recuperável) e a exclusão fica registrada. */
function removerNota_(link, usuario) {
  comTrava_(function () {
    var n = ler_('Notas').filter(function (x) { return x.link === link; })[0];
    if (!n) throw new Error('Esta nota já foi excluída.');
    if (n.status === 'Conferida') throw new Error('Nota conferida não pode ser excluída.');
    var id = String(n.link).match(/[-\w]{25,}/);
    if (id) DriveApp.getFileById(id[0]).setTrashed(true);
    base_().getSheetByName('Notas').deleteRow(n._linha);
    gravar_('Alertas', [[agora_(), 'Exclusão', usuario + ' excluiu a NF ' + (n.numero || 'ilegível') + ' (' + n.motivos + ')']]);
  });
}
