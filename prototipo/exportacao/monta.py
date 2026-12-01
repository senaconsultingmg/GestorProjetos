import json,datetime,re
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.utils import get_column_letter as L
T=json.load(open('/tmp/exp/dados.json'))
AZ=PatternFill('solid',fgColor='DCE8F6');CZ=PatternFill('solid',fgColor='E6E9ED');B=Font(bold=True)
BRL='"R$" #,##0.00';DT='DD/MM/YYYY'
dre=re.compile(r'^\d{4}-\d{2}-\d{2}$')
wb=Workbook();wb.remove(wb.active)
ABAS=[ # chave, nome, uma linha por, chave de importação, importável, colunas calculadas, colunas de dinheiro, larguras especiais
 ('proj','Projeto','campo do projeto','Código interno / Nº do processo','Sim (cadastro)',[],[],{'A':30,'B':90}),
 ('rub','Rubricas','rubrica de despesa ou de receita','Código','Sim',[],[],{'B':28,'D':45,'F':60}),
 ('cc','Centros de custo','centro de custo ou de receita','Código','Sim',['Total orçado','Realizado aprovado','Em análise','Saldo','ID interno'],['Valor (mês ou único)','Total orçado','Realizado aprovado','Em análise','Saldo'],{'B':34,'D':22,'O':60,'Q':50}),
 ('orc','Orçado por mês','centro de custo, meses em colunas','Código','Sim (principal planilha de importação)',['Total'],'meses',{'B':34,'C':22}),
 ('real','Realizado por mês','centro de custo, meses em colunas','Código','Não (só exportação)','todas','meses',{'B':34,'C':22}),
 ('lanc','Lançamentos','lançamento','Nº','Sim (histórico, com anexos em ZIP)',['Mês','Código da rubrica','Rubrica','Centro de custo','Origem','Lançado por','Aprovado por','Aprovado em'],['Valor'],{'E':22,'G':26,'I':44,'J':26,'M':30,'N':30,'Q':48}),
 ('rcb','Recebimentos','recebimento','Nº','Sim',['Centro de receita','Rubrica de receita','Registrado por'],['Valor'],{'D':28,'E':22,'F':30,'H':30}),
 ('plano','Plano de trabalho','meta de uma ação','Código da ação','Sim',[],[],{'B':44,'D':44}),
 ('cargos','Equipe - cargos','cargo (centro de custo de mão de obra)','Código do centro de custo','Sim',['Ocupadas hoje','Salário','Encargos','Benefícios','Custo por pessoa / mês'],['Salário','Encargos','Benefícios','Custo por pessoa / mês'],{'B':26,'M':50,'N':50}),
 ('comp','Equipe - componentes','componente mensal ou item de rescisão do cargo','Código do centro de custo + Nome','Sim',[],['Valor'],{'B':26,'E':44,'I':44}),
 ('pes','Equipe - pessoas','pessoa da equipe','ID','Sim (sem documentos pessoais)',['Situação','Documentos pessoais'],[],{'B':22,'C':26,'I':44,'J':40}),
 ('prest','Equipe - prestação mensal','pessoa em um mês','Mês + ID da pessoa','Sim (histórico)',['Lançamento','Situação do lançamento'],['Salário líquido','Outros ganhos','Encargos e despesas'],{'C':22,'D':24,'E':20,'H':60,'L':50,'O':30}),
 ('cat','Catálogo','item dos catálogos da empresa','Categoria + Nome','Sim (empresa inteira)',[],['Valor padrão'],{'A':24,'B':60,'F':50,'H':30}),
 ('mod','Modelos de cargo','componente de um modelo de cargo','Modelo + Nome','Sim (empresa inteira)',[],['Valor'],{'A':26,'B':18,'G':50,'J':50}),
]
# Leia-me
ws=wb.create_sheet('Leia-me')
lin=[['Exportação de dados — Gestão de Projetos e Parcerias'],['Layout de exportação v0.1 (protótipo para crítica) · dados de exemplo do protótipo · gerado em 23/11/2026'],[''],
 ['Projeto',T['proj'][2][1]+' — '+T['proj'][4][1]],[''],
 ['Como ler'],
 ['Cabeçalho azul','Campo que a importação poderá receber (planilha de importação usará as mesmas colunas).'],
 ['Cabeçalho cinza','Calculado pelo sistema: aparece na exportação e é ignorado na importação.'],
 ['Chaves','Código do centro de custo, Nº do lançamento e ID da pessoa ligam as abas entre si e permitem reimportar sem duplicar.'],
 ['Datas e meses','Datas em dd/mm/aaaa. Meses como AAAA-MM (ex.: 2026-11).'],
 ['Valores','Em reais, com duas casas decimais.'],
 ['Fora da exportação','Documentos pessoais da equipe e dados pessoais dos atendidos (áreas protegidas). Arquivos anexos vão em um ZIP à parte; aqui aparece só o nome.'],
 [''],['Abas'],['Aba','O que contém (uma linha por…)','Chave','Importável?']]
for a in ABAS: lin.append([a[1],a[2],a[3],a[4]])
lin+= [[''],['Pontos para sua crítica'],
 ['1','Orçado por mês com os meses em colunas (como a tela) é melhor para você preencher? A alternativa é uma linha por centro de custo e mês.'],
 ['2','Código e nome da rubrica em colunas separadas nas abas de centros de custo e lançamentos: ajuda ou atrapalha?'],
 ['3','Prestação mensal: os valores por componente estão numa célula só. Prefere uma linha por pessoa, mês e componente?'],
 ['4','Lançamentos: faltam colunas que outros sistemas (contabilidade, RM, parceiro) exigem? Ex.: CNPJ/CPF do fornecedor, nº da nota fiscal, data de pagamento.'],
 ['5','Atendidos e frequência ficaram de fora por serem dados pessoais. Incluir com matrícula em vez de nome?'],
 ['6','Nomes das abas e das colunas: algum termo diferente do que vocês usam?'],
 ['7','Uma planilha por projeto (como esta) ou uma com vários projetos e uma coluna “Projeto” em cada aba?']]
for r in lin: ws.append(r)
ws['A1'].font=Font(bold=True,size=14);ws['A2'].font=Font(italic=True,color='5B6B7A')
for r in (4,6,14,15+len(ABAS)+1+1-1):pass
for row in ws.iter_rows():
    for c in row:
        c.alignment=Alignment(wrap_text=True,vertical='top')
for t in ('Projeto','Como ler','Abas','Pontos para sua crítica'):
    for row in ws.iter_rows(min_col=1,max_col=1):
        if row[0].value==t: row[0].font=Font(bold=True,size=12)
hdr=[i for i,r in enumerate(lin,1) if r and r[0]=='Aba'][0]
for c in ws[hdr]: c.fill=AZ;c.font=B
ws['A7'].fill=AZ;ws['A8'].fill=CZ
for col,w in {'A':26,'B':70,'C':34,'D':34}.items(): ws.column_dimensions[col].width=w
# abas de dados
for k,nome,_,_,_,calc,din,larg in ABAS:
    rows=T[k];ws=wb.create_sheet(nome)
    head=rows[0];meses=din=='meses'
    for r in rows:
        out=[]
        for v in r:
            if isinstance(v,str) and dre.match(v): v=datetime.datetime.strptime(v,'%Y-%m-%d')
            out.append(v)
        ws.append(out)
    n=len(rows)
    for j,h in enumerate(head,1):
        c=ws.cell(1,j);c.font=B;c.alignment=Alignment(wrap_text=True,vertical='center')
        c.fill=CZ if (calc=='todas' or h in calc) else AZ
        colv=[ws.cell(i,j).value for i in range(2,n+1)]
        if any(isinstance(x,datetime.datetime) for x in colv):
            for i in range(2,n+1): ws.cell(i,j).number_format=DT
            ws.column_dimensions[L(j)].width=12
        if (meses and j>=5) or (isinstance(din,list) and h in din):
            for i in range(2,n+1): ws.cell(i,j).number_format=BRL
            ws.column_dimensions[L(j)].width=15
        elif ws.column_dimensions[L(j)].width in (None,13):
            ws.column_dimensions[L(j)].width=max(12,min(40,len(str(h))+4))
    if meses:
        lc=len(head);
        for i in range(2,n+1): ws.cell(i,lc).value='=SUM(%s%d:%s%d)'%(L(5),i,L(lc-1),i);ws.cell(i,lc).number_format=BRL
        ws.cell(n+1,2).value='Total';ws.cell(n+1,2).font=B
        for j in range(5,lc+1): ws.cell(n+1,j).value='=SUMIF($D$2:$D$%d,"Despesa",%s2:%s%d)'%(n,L(j),L(j),n);ws.cell(n+1,j).number_format=BRL;ws.cell(n+1,j).font=B
        ws.cell(n+1,4).value='Despesa';ws.cell(n+2,2).value='Total de receitas';ws.cell(n+2,2).font=B;ws.cell(n+2,4).value='Receita'
        for j in range(5,lc+1): ws.cell(n+2,j).value='=SUMIF($D$2:$D$%d,"Receita",%s2:%s%d)'%(n,L(j),L(j),n);ws.cell(n+2,j).number_format=BRL;ws.cell(n+2,j).font=B
        for j in range(1,lc+1): ws.cell(n+1,j).border=Border(top=Side(style='thin'))
    if k=='proj':
        for i in range(2,n+1):
            if isinstance(ws.cell(i,2).value,(int,float)): ws.cell(i,2).number_format=BRL
            if ws.cell(i,1).value and ws.cell(i,1).value.startswith(('Total','Realizado','Em análise')): ws.cell(i,1).fill=CZ
        for i in range(1,n+1): ws.cell(i,2).alignment=Alignment(wrap_text=True,vertical='top',horizontal='left')
    for col,w in larg.items(): ws.column_dimensions[col].width=w
    for row in ws.iter_rows(min_row=2):
        for c in row:
            if isinstance(c.value,str) and len(c.value)>40: c.alignment=Alignment(wrap_text=True,vertical='top')
    ws.freeze_panes='A2' if k!='orc' and k!='real' else 'C2'
    ws.row_dimensions[1].height=32
wb.save('/tmp/exp/exportacao-prototipo-v0.1.xlsx');print('ok',len(wb.sheetnames),wb.sheetnames)
