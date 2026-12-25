# Portal de Obras: amostra grátis

Protótipo de gestão de obras dentro do Google Workspace: portal no celular, leitura de notas fiscais, alertas de certidão, repasses da equipe e uma prévia do painel executivo.

![Demonstração do portal](docs/demonstracao.gif)

### [Abrir a demonstração navegável](https://victor-cardoso-13.github.io/amostra-gratis-portal-de-obras/)

Funciona no celular e no computador, sem login. Também há um [vídeo de 43 segundos](docs/demonstracao.mp4).

> Empresas, pessoas e notas são fictícias. No vídeo, o tempo de leitura foi encurtado. No teste real, cada nota levou de 4 a 6 segundos.

## O que testar

Os atalhos no topo da demonstração levam direto a cada situação:

| Atalho | O que você vê |
|---|---|
| Simular envio da nota 1 | **Sucesso:** [a nota](exemplos/nota-certa.pdf) passa em todas as conferências |
| Simular envio da nota 2 | **Ponto de atenção:** [a nota](exemplos/nota-com-ponto-de-atencao.pdf) está R$ 360,00 acima do pedido |
| Simular foto ilegível | **Falha:** [a foto](exemplos/nota-ilegivel.jpg) está borrada. A tela lista o que não foi lido e mostra com quem falar |
| Ver painel da diretoria | A prévia do que será montado no Looker Studio, já com as notas enviadas |
| Ver visão do campo | Quem está na obra envia notas, registra presença e vê só o que enviou |
| Ver visão do contábil | Todas as notas, inclusive as de outras pessoas, mais certidões e repasses |

Na demonstração, a leitura das notas e os serviços do Google são simulados no navegador. A tela e as regras são as mesmas do sistema em Apps Script.

![Nota em revisão no celular e painel executivo](docs/telas.png)

## O que já funciona

- **Notas fiscais:** lê PDF ou foto, valida a chave de acesso e o CNPJ e compara com fornecedor, pedido e notas já lançadas. O que não bate vai para revisão, com o motivo.
- **Arquivos:** renomeia no padrão `data_NF-número_fornecedor_valor` e guarda na pasta certa do Drive.
- **Contato direto:** toda nota em revisão mostra com quem falar: o campo vê o e-mail do fiscal, e o fiscal vê o de quem enviou.
- **Notas repetidas:** são barradas, e o fiscal pode excluir. O arquivo vai para a lixeira e a exclusão fica registrada.
- **Certidões:** uma verificação diária registra o que venceu ou vence em até 30 dias.
- **Presença e repasses:** o Google Forms alimenta o cálculo de diárias, faltas e adiantamentos.
- **Termo de recebimento:** gerado em PDF a partir da nota conferida.
- **Perfis:** o campo envia e vê só as próprias notas, o contábil/fiscal vê tudo e a diretoria acompanha pelo painel. Compras e Logística já estão previstos no código. O servidor confere a permissão a cada ação.

Testei o sistema real na minha conta Google, com notas fictícias, no computador e no celular.

## O que depende da sua empresa

O acesso por QR Code no celular está **100% condicionado às regras de segurança da empresa**. É viável, mas todos os usuários precisam ter conta no Google Workspace, e o administrador precisa permitir o uso do Apps Script, inclusive no celular.

## O que ainda não está aqui

- O painel definitivo no Looker Studio. O desta amostra é uma prévia, com histórico fictício.
- O envio dos alertas por e-mail. Aqui eles são registrados na planilha.
- A leitura de certidões em PDF.
- Notas reais. Os exemplos têm layout simples, então a leitura precisa ser validada com as notas dos seus fornecedores.

## Testes

```
node --test tests/regras.test.js tests/fluxo.test.js
```

São 24 testes, com os serviços do Google simulados: leitura, validações, permissões, exclusão e cálculo de repasses.
