"""Gera notas fictícias, sem valor fiscal, para testar a leitura."""
import json, pathlib
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
P = pathlib.Path(__file__).parent
def dvc(b):
    p=len(b)-7;s=0
    for x in b:
        s+=int(x)*p;p-=1
        if p<2:p=9
    r=s%11
    return str(0 if r<2 else 11-r)
def cnpj(b12):
    a=b12+dvc(b12);return a+dvc(a)
def f(c):return f"{c[:2]}.{c[2:5]}.{c[5:8]}/{c[8:12]}-{c[12:]}"
def chave(c,num,am='2612'):
    b='35'+am+c+'55'+'001'+f"{num:09d}"+'1'+f"{num*7:08d}"
    s=0;p=2
    for x in reversed(b):
        s+=int(x)*p;p=2 if p==9 else p+1
    r=s%11
    return b+str(0 if r<2 else 11-r)
br=lambda v:f"{v:,.2f}".replace(',','_').replace('.',',').replace('_','.')
EMP=cnpj('999990010001');OUTRO=cnpj('999990090001')
F={'aco':('Aço Forte Distribuidora Ltda',cnpj('999990020001')),'con':('Concreto Vale Ltda',cnpj('999990030001')),'ele':('Elétrica Serrana Ltda',cnpj('999990040001'))}
N=[('nota-1-ok','aco',1042,'18/12/2026',EMP,'PC-301',[('Vergalhão CA-50 10 mm',200,38.50),('Arame recozido 1 kg',50,15.00)]),
   ('nota-2-valor-diferente','con',877,'19/12/2026',EMP,'PC-302',[('Concreto usinado FCK 25 (m3)',24,465.00)]),
   ('nota-3-outro-cnpj','ele',5310,'21/12/2026',OUTRO,'PC-303',[('Cabo flexível 2,5 mm2 (rolo)',12,219.90)])]
out=[]
for arq,k,num,data,dest,ped,itens in N:
    nome,c=F[k];ch=chave(c,num);tot=round(sum(q*v for _,q,v in itens),2)
    g=canvas.Canvas(str(P/f'{arq}.pdf'),pagesize=A4,invariant=1);W,H=A4
    def cx(x,y,w,h,rot,val,t=10):
        g.setStrokeColor(HexColor('#555555'));g.rect(x,y,w,h);g.setFillColor(HexColor('#444444'));g.setFont('Helvetica',6.5);g.drawString(x+4,y+h-9,rot)
        g.setFillColor(HexColor('#000000'));g.setFont('Helvetica-Bold',t);g.drawString(x+4,y+6,val)
    g.setFont('Helvetica-Bold',15);g.drawString(40,H-60,nome);g.setFont('Helvetica',9);g.drawString(40,H-76,'CNPJ '+f(c))
    g.setFont('Helvetica-Bold',13);g.drawRightString(W-40,H-56,'DANFE');g.setFont('Helvetica',9);g.drawRightString(W-40,H-70,f'Nº {num:09d}  Série 1')
    cx(40,H-125,W-80,32,'CHAVE DE ACESSO',' '.join(ch[i:i+4] for i in range(0,44,4)))
    cx(40,H-172,300,32,'DESTINATÁRIO','Construtora Horizonte (fictícia)' if dest==EMP else 'Outra Empresa (fictícia)')
    cx(340,H-172,W-380,32,'CNPJ DO DESTINATÁRIO',f(dest))
    cx(40,H-219,170,32,'DATA DA EMISSÃO',data);cx(210,H-219,170,32,'PEDIDO DE COMPRA',ped);cx(380,H-219,W-420,32,'VALOR TOTAL DA NOTA','R$ '+br(tot))
    y=H-255;g.setFont('Helvetica-Bold',9)
    for x,s in((44,'DESCRIÇÃO'),(330,'QTD'),(400,'UNITÁRIO'),(490,'TOTAL')):g.drawString(x,y,s)
    g.setFont('Helvetica',9)
    for d,q,v in itens:
        y-=18;g.drawString(44,y,d);g.drawString(330,y,str(q));g.drawString(400,y,br(v));g.drawString(490,y,br(q*v))
    g.setFillColor(HexColor('#B3261E'));g.setFont('Helvetica-Bold',12);g.drawCentredString(W/2,90,'DOCUMENTO FICTÍCIO - SEM VALOR FISCAL');g.save()
    out.append(dict(arquivo=arq,chave=ch,numero=num,cnpjEmitente=c,cnpjDestinatario=dest,total=tot,pedido=ped,emissao='-'.join(reversed(data.split('/')))))
(P/'esperado.json').write_text(json.dumps(dict(empresa=EMP,fornecedores={v[1]:v[0] for v in F.values()},notas=out),ensure_ascii=False,indent=1))
print(EMP,F,[(o['arquivo'],o['total']) for o in out])
