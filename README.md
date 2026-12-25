# Portal de Obras: amostra grátis

Protótipo de gestão de obras dentro do Google Workspace: portal no celular, leitura de notas fiscais, alertas de certidão, repasses da equipe e uma prévia do painel executivo.

![Demonstração do portal](docs/demonstracao.gif)

[Ver o vídeo em alta qualidade](docs/demonstracao.mp4) (38 segundos)

> Empresas, pessoas e notas são fictícias. No vídeo, o tempo de leitura foi encurtado. No teste real, cada nota levou de 4 a 6 segundos.

## Comece por aqui

1. Abra o portal pelo link que eu enviar, ou [instale uma cópia](#como-instalar-uma-cópia), e envie as duas notas da pasta [`exemplos`](exemplos):

| Arquivo | O que acontece |
|---|---|
| [`nota-certa.pdf`](exemplos/nota-certa.pdf) | É conferida, renomeada e arquivada |
| [`nota-com-ponto-de-atencao.pdf`](exemplos/nota-com-ponto-de-atencao.pdf) | Vai para revisão: está R$ 360,00 acima do pedido de compra |

2. **No topo da tela, toque em "Painel executivo".** É a prévia do que a diretoria vai ver no Looker Studio. As notas conferidas já entram nos números do mês.
3. Volte em "Portal" e troque o perfil em "Ver como" para ver a tela de cada equipe.

A segunda nota também está em [versão de foto](exemplos/nota-com-ponto-de-atencao-foto.jpg), torta e com sombra, para testar a leitura pelo celular.

![Nota em revisão no celular e painel executivo](docs/telas.png)

## O que já funciona

- **Notas fiscais:** lê PDF ou foto, valida a chave de acesso e o CNPJ e compara com fornecedor, pedido e notas já lançadas. O que não bate vai para revisão, com o motivo.
- **Arquivos:** renomeia no padrão `data_NF-número_fornecedor_valor` e guarda na pasta certa do Drive.
- **Notas repetidas:** são barradas e podem ser excluídas. O arquivo vai para a lixeira e a exclusão fica registrada.
- **Certidões:** uma verificação diária registra o que venceu ou vence em até 30 dias.
- **Presença e repasses:** o Google Forms alimenta o cálculo de diárias, faltas e adiantamentos.
- **Termo de recebimento:** gerado em PDF a partir da nota conferida.
- **Perfis:** Campo, Compras, Logística, Fiscal e Diretoria. O servidor confere a permissão a cada ação.

Testei as notas de exemplo na minha conta Google, no computador e no celular.

## O que depende da sua empresa

O acesso por QR Code no celular está **100% condicionado às regras de segurança da empresa**. É viável, mas todos os usuários precisam ter conta no Google Workspace, e o administrador precisa permitir o uso do Apps Script, inclusive no celular.

## O que ainda não está aqui

- O painel definitivo no Looker Studio. O desta amostra é uma prévia, com histórico fictício.
- O envio dos alertas por e-mail. Aqui eles são registrados na planilha.
- A leitura de certidões em PDF.
- Notas reais. Os exemplos têm layout simples, então a leitura precisa ser validada com as notas dos seus fornecedores.

## Como instalar uma cópia

1. Crie um projeto em [script.google.com](https://script.google.com) e copie os arquivos de `src`, inclusive o `appsscript.json`.
2. Ajuste empresa, CNPJ e obras em `CONFIG`, no arquivo `Instalacao.js`.
3. Rode a função `instalar` uma vez. Ela cria as pastas, a planilha e o formulário.
4. Implante como app da Web, com acesso restrito à sua organização, e cadastre os usuários na aba `Usuarios`.

Cada obra ou empresa pode ter a sua cópia.

## Testes

```
node --test tests/regras.test.js tests/fluxo.test.js
```

São 22 testes, com os serviços do Google simulados: leitura, validações, permissões, exclusão e cálculo de repasses.
