/* ---------- projetos de exemplo para o teste com várias pessoas ----------
   P3, P4 e P5 seguem a lógica do projeto 1 (mesma estrutura), com outros nomes, datas e etapas:
   P3 em execução (começou um mês antes), P4 em parametrização e P5 em elaboração.
   P2 (Horta, encerrado) ganha orçamento, lançamentos, recebimentos, equipe e prestações completos. */
(()=>{
 const ultimoDia=(a,m)=>new Date(Date.UTC(a,m,0)).getUTCDate();
 const desloca=(s,n)=>s.replace(/\b(20\d\d)-(\d\d)(?:-(\d\d))?\b/g,(t,a,m,d)=>{let x=(+a)*12+(+m-1)+n;const A=Math.floor(x/12),M=x%12+1;const mm=String(M).padStart(2,'0');if(d===undefined)return A+'-'+mm;return A+'-'+mm+'-'+String(Math.min(+d,ultimoDia(A,M))).padStart(2,'0')});
 const troca=(s,mapa)=>mapa.reduce((t,[a,b])=>t.split(a).join(b),s);
 const NOMES=['Ana Lúcia Prado','Bento Carvalho','Cecília Moraes','Diego Antunes','Elisa Fontes','Fábio Rangel','Gabriela Siqueira','Heitor Damasceno','Isadora Brandão','João Pedro Viana','Kelly Matos','Lucas Arantes','Manuela Peixoto','Nicolas Faria','Olívia Campos','Pedro Henrique Lacerda','Rafaela Torres','Samuel Bastos','Talita Correia','Ulisses Pacheco','Vitória Albuquerque','Wesley Coelho','Yasmin Quintana','Zeca Moreira','Laís Cordeiro','Murilo Esteves','Natália Guedes','Otávio Seixas'];
 const renomeiaAlunos=P=>(P.alunos||[]).forEach((a,i)=>{const n=NOMES[i%NOMES.length],sob=n.split(' ').slice(-1)[0];a.nome=n;a.social=n.split(' ')[0]+' '+sob[0]+'.';a.resp='Sra. '+sob});
 const LIMPA=['lanc','rcb','staffPC','staffResc','equipe','trava','alunos','turmas','acomp','cal','aud','div','nc','bens','prest','rem','logAcesso'];
 const deriva=(id,nome,mapa,meses,etapa)=>{
  let s=JSON.stringify(PROJ.find(p=>p.id==='P1'));s=troca(s,mapa);s=desloca(s,meses);const P=JSON.parse(s);
  Object.assign(P,{id,nome,ativo:true});
  if(etapa!=='exec'){const V=mkVazio(nome);LIMPA.forEach(k=>P[k]=JSON.parse(JSON.stringify(V[k]===undefined?(Array.isArray(P[k])?[]:{}):V[k])));
   P.enc=null;P.exIni='';P.exFim='';P.etapa=etapa;P.acoes.forEach(a=>delete a.pc);P.verbas.forEach(v=>v.itens.forEach(i=>delete i.bloq));
   P.ver=1;P.vers=[{v:1,q:HOJE,quem:'Renata Moura (coordenadora)',desc:'Versão inicial do projeto'}];
   P.log=[{q:HOJE,quem:'Renata Moura (coordenadora)',tipo:'Cadastro',txt:etapa==='param'?'Proposta aprovada; projeto em parametrização (contas, orçamento e equipe).':'Projeto em elaboração da proposta.',ant:'',dep:''}]}
  else renomeiaAlunos(P);
  PROJ.push(P);return P};
 const PESSOAS=(a,b,c)=>[['Rodrigo Pires',a[0]],['Juliana Castro',b[0]],['Marta Nogueira',c[0]],['rodrigo',a[1]],['juliana',b[1]],['marta',c[1]]];

 deriva('P3','Orquestra Jovem Vila Harmonia',[
  ['Escola de Futebol Bairro Esperança','Orquestra Jovem Vila Harmonia'],['Instituto Bola Cidadã','Fundação Harmonia'],['Termo de Fomento nº 112/2026','Termo de Colaboração nº 045/2026'],
  ['SIGCONV-88421','SIGCONV-90217'],['2026/004512','2026/005873'],['004512','005873'],['Emenda municipal','Lei de incentivo municipal'],
  ['20 bolas nº 5, 10 cones e 2 jogos de coletes','10 violões, 15 flautas doces e 2 estantes'],['Aluguel do campo','Aluguel da sala de ensaio'],
  ['Bolas e cones','Instrumentos (violões e flautas)'],['Equipamentos (redes, coletes)','Estantes e acessórios'],['Material esportivo','Instrumentos musicais'],['Uniformes dos alunos','Camisetas dos alunos'],
  ['Torneio de integração do bairro','Recital de integração do bairro'],['torneio','recital'],['Torneio','Recital'],['Instrutores de futebol','Professores de música'],['Instrutor(a) de futebol','Professor(a) de música'],
  ['Aulas de futebol','Aulas de música'],['aulas gratuitas de futebol','aulas gratuitas de música'],['futebol','música'],['Futebol','Música'],
  ['Esporte Total Ltda','Musical Total Ltda'],['Confecções Bom Jogo','Confecções Bom Som'],['Sports Center Ltda','Som Center Ltda'],['Casa do Esporte','Casa da Música'],
  ['Associação Esperança','Associação Harmonia'],['Bairro Esperança','Vila Harmonia'],['Jardim Esperança','Vila Harmonia'],
  ...PESSOAS(['Bruno Teixeira','bruno'],['Camila Duarte','camila'],['Sônia Ribeiro','sonia'])],-1,'exec');

 deriva('P4','Reforço Escolar Saber Mais',[
  ['Escola de Futebol Bairro Esperança','Reforço Escolar Saber Mais'],['Instituto Bola Cidadã','Instituto Educar Juntos'],['Termo de Fomento nº 112/2026','Termo de Fomento nº 210/2026'],
  ['SIGCONV-88421','SIGCONV-91544'],['2026/004512','2026/006120'],['004512','006120'],['Aluguel do campo','Aluguel das salas'],
  ['Bolas e cones','Livros e cadernos'],['Equipamentos (redes, coletes)','Kits escolares'],['Material esportivo','Material didático'],['Uniformes dos alunos','Camisetas dos alunos'],
  ['Torneio de integração do bairro','Feira de conhecimentos'],['torneio','feira'],['Torneio','Feira'],['Instrutores de futebol','Educadores de reforço'],['Instrutor(a) de futebol','Educador(a) de reforço'],
  ['Aulas de futebol','Aulas de reforço'],['aulas gratuitas de futebol','aulas gratuitas de reforço escolar'],['futebol','reforço escolar'],['Futebol','Reforço escolar'],
  ['Esporte Total Ltda','Papelaria Total Ltda'],['Confecções Bom Jogo','Confecções Bom Aluno'],['Sports Center Ltda','Livraria Center Ltda'],['Casa do Esporte','Casa do Estudante'],
  ['Associação Esperança','Associação Saber'],['Bairro Esperança','Bairro Saber'],['Jardim Esperança','Jardim Saber']],3,'param');

 deriva('P5','Mulheres em Ação — Capacitação Profissional',[
  ['Escola de Futebol Bairro Esperança','Mulheres em Ação — Capacitação Profissional'],['Instituto Bola Cidadã','Secretaria Municipal de Trabalho'],['Termo de Fomento nº 112/2026','Termo de Fomento nº 033/2027 (em negociação)'],
  ['SIGCONV-88421','SIGCONV-a definir'],['2026/004512','2027/000418'],['004512','000418'],['Aluguel do campo','Aluguel do salão'],
  ['Bolas e cones','Tecidos e aviamentos'],['Equipamentos (redes, coletes)','Máquinas de costura'],['Material esportivo','Material dos cursos'],['Uniformes dos alunos','Aventais das alunas'],
  ['Torneio de integração do bairro','Feira de empreendedorismo'],['torneio','feira'],['Torneio','Feira'],['Instrutores de futebol','Instrutoras de costura'],['Instrutor(a) de futebol','Instrutor(a) de costura'],
  ['Aulas de futebol','Curso de costura'],['aulas gratuitas de futebol, duas vezes por semana, a 28 crianças e adolescentes do bairro','cursos gratuitos de costura e empreendedorismo, duas vezes por semana, a 28 mulheres do bairro'],['futebol','costura'],['Futebol','Costura'],
  ['Esporte Total Ltda','Tecidos Total Ltda'],['Confecções Bom Jogo','Confecções Boa Linha'],['Sports Center Ltda','Máquinas Center Ltda'],['Casa do Esporte','Casa da Costureira'],
  ['Associação Esperança','Associação Mulheres em Ação'],['Bairro Esperança','Bairro Novo Horizonte'],['Jardim Esperança','Novo Horizonte']],6,'elab');

 /* P2 — Horta Comunitária (encerrado): completa o projeto */
 const H=PROJ.find(p=>p.id==='P2');if(!H)return;
 const ms=[];for(let m=3;m<=12;m++)ms.push('2025-'+String(m).padStart(2,'0'));
 const men=v=>Object.fromEntries(ms.map(m=>[m,v]));
 const CO='Renata Moura (coordenadora)',AS='Carlos Dias (assistente)',AN='Paula Reis (analista)';
 H.prov=[{id:'P1',nome:'Agro Sementes Vale',cat:'Fornecedor de insumos',doc:'12.345.678/0001-90'},{id:'P2',nome:'Composteira Verde',cat:'Fornecedor de insumos',doc:'23.456.789/0001-01'},{id:'P3',nome:'Ferragens do Povo',cat:'Fornecedor de material',doc:'34.567.890/0001-12'},{id:'P4',nome:'Irriga Fácil Ltda',cat:'Fornecedor de equipamentos',doc:'45.678.901/0001-23'},{id:'P5',nome:'Padaria Vila Nova',cat:'Fornecedor de alimentação',doc:'56.789.012/0001-34'},{id:'P6',nome:'Mercado Central',cat:'Fornecedor (cotação)',doc:'—'},{id:'P7',nome:'Campo & Cia',cat:'Fornecedor (cotação)',doc:'—'}];
 H.acoes=[{id:'AC1',nome:'Implantação da horta (canteiros e irrigação)',tipo:'obra',metas:[{id:'M1',nome:'Implantar 20 canteiros',ind:'canteiros',alvo:20}]},{id:'AC2',nome:'Oficinas de cultivo com as famílias',tipo:'aulas',metas:[{id:'M2',nome:'Realizar 20 oficinas',ind:'aulas',alvo:20},{id:'M3',nome:'Atender 40 famílias',ind:'alunos',alvo:40}]},{id:'AC3',nome:'Feira de colheita',tipo:'evento',metas:[{id:'M4',nome:'Realizar 1 feira aberta ao bairro',ind:'eventos',alvo:1}]}];
 const cot=(a,b,c)=>[{forn:'Fornecedor A',valor:a,txt:'Menor preço.',arq:'orcamento_1.pdf'},{forn:'Fornecedor B',valor:b,txt:'',arq:'orcamento_2.pdf'},{forn:'Fornecedor C',valor:c,txt:'',arq:'orcamento_3.pdf'}];
 H.verbas=[
  {id:'V1',cod:'3.1',nome:'Insumos',foto:false,desc:'Sementes, mudas, adubo e composto.',conta:'C1',itens:[{id:'I1',nome:'Sementes e mudas',rec:'mensal',valor:800,mensal:men(800),conta:'C1',cc:'I1',nota:'Reposição mensal conforme o calendário de plantio.',cot:cot(800,860,910)},{id:'I2',nome:'Adubo e composto',rec:'mensal',valor:600,mensal:men(600),conta:'C1',cc:'I2',nota:'',cot:cot(600,640,700)}]},
  {id:'V2',cod:'3.2',nome:'Ferramentas e estrutura',foto:true,desc:'Ferramentas e sistema de irrigação, com foto da entrega.',conta:'C1',itens:[{id:'I3',nome:'Ferramentas',rec:'unico',valor:7000,mes:'2025-03',mensal:{'2025-03':7000},conta:'C1',cc:'I3',nota:'Enxadas, regadores, carrinhos de mão e pás.',cot:cot(6950,7300,7480)},{id:'I4',nome:'Sistema de irrigação',rec:'unico',valor:9000,mes:'2025-04',mensal:{'2025-04':9000},conta:'C1',cc:'I4',nota:'Gotejamento para 20 canteiros.',cot:cot(8860,9400,9900)}]},
  {id:'V3',cod:'3.3',nome:'Mão de obra',foto:false,desc:'Técnico(a) agrícola que conduz a implantação e as oficinas.',conta:'C1',itens:[{id:'I5',nome:'Técnico(a) agrícola',rec:'mensal',valor:2500,mensal:men(2500),conta:'C1',cc:'I5',nota:'',cot:[],docsReq:[{k:'hol',nome:'Comprovantes da equipe (tela Equipe)',obrig:true}],cotJust:{txt:'Profissional contratado: não se aplica cotação.',st:'aprovada',por:'Marcos Lima (gestor)',data:'2025-02-20'},
   mo:{cargo:'Técnico(a) agrícola',qtd:1,regime:'PJ',hd:4,hs:20,hm:80,func:'Conduzir a implantação, orientar as famílias e ministrar as oficinas de cultivo.',obs:'Prestação de serviço (MEI).',acoes:['AC1','AC2','AC3'],
    comp:[{id:'sal',tipo:'sal',nome:'Salário',valor:2500,prest:true,doc:'Nota fiscal de serviço',obrig:true},{id:'m1',tipo:'doc',nome:'Relatório de atividades',valor:0,prest:true,doc:'Relatório de atividades',obrig:true}],resc:resPadrao('PJ')}}]},
  {id:'V4',cod:'3.4',nome:'Oficinas com as famílias',foto:false,desc:'Lanche servido nas oficinas.',conta:'C1',itens:[{id:'I6',nome:'Lanche das oficinas',rec:'mensal',valor:500,mensal:men(500),conta:'C1',cc:'I6',nota:'40 famílias, 2 oficinas por mês.',cot:cot(400,450,480)}]}];
 H.receitas=[{id:'RV1',cod:'R1',nome:'Repasse da prefeitura',desc:'Parcelas mensais do convênio.',conta:'C1',itens:[{id:'RI1',nome:'Parcela mensal do convênio',rec:'mensal',valor:6000,mensal:men(6000),conta:'C1',cc:'RI1',nota:''}]}];
 H.equipe=[{id:'E1',item:'I5',nome:'Júlia Ramos',adm:'2025-03-10',deslig:'',acoes:['AC1','AC2','AC3'],obs:'',docsP:[{tipo:'Documento de identidade / CPF',nome:'rg_cpf_julia.pdf',q:'2025-03-08',quem:CO}]}];
 H.lanc=[];H.rcb=[];H.staffPC={};H.trava={};H.prest={};let n=0;
 const L=(o)=>{n++;H.lanc.push(Object.assign({id:'L'+n,st:'aprovado',cc:o.i,conta:'C1',docs:{nf:1,comp:1},cot:null,hist:[{q:o.data,quem:AS,acao:'Lançou',txt:''},{q:o.data.slice(0,8)+'28',quem:AN,acao:'Aprovou',txt:''}],aval:5},o))};
 const tc=(f,v,a,b)=>({dispensa:false,just:'',justSt:'',itens:[{f,v},{f:'P6',v:a},{f:'P7',v:b}]});
 ms.forEach((m,k)=>{
  L({data:m+'-08',v:'V1',i:'I1',tipo:'compra',desc:'Sementes e mudas — '+mesNomeL(m),forn:'P1',valor:780,arq:['nf_sementes_'+m+'.pdf','pix_sementes_'+m+'.pdf'],cot:tc('P1',780,830,870),docs:{nf:1,comp:1,cot:1}});
  L({data:m+'-12',v:'V1',i:'I2',tipo:'compra',desc:'Adubo e composto — '+mesNomeL(m),forn:'P2',valor:560,arq:['nf_adubo_'+m+'.pdf','pix_adubo_'+m+'.pdf'],cot:tc('P2',560,600,615),docs:{nf:1,comp:1,cot:1}});
  L({data:m+'-20',v:'V4',i:'I6',tipo:'compra',desc:'Lanche de 2 oficinas — '+mesNomeL(m),forn:'P5',valor:400,arq:['nf_lanche_'+m+'.pdf','pix_lanche_'+m+'.pdf']});
  const arq=[{n:'nf_servico_julia_'+m+'.pdf',t:'sal'},{n:'relatorio_atividades_'+m+'.pdf',t:'m1'}];
  H.staffPC[m+'|E1']={sit:'trab',sitIni:'',sitFim:'',sitMot:'',data:m+'-28',val:{sal:{v:2500}},arq,liq:2500,outros:0,encT:0,obs:''};
  L({data:m+'-28',v:'V3',i:'I5',tipo:'folha',desc:'Equipe · Júlia Ramos (Técnico(a) agrícola) · '+mesNomeL(m)+' · salário líquido',forn:'',valor:2500,docs:{hol:1},arq:arq.map(a=>a.n),arqT:Object.fromEntries(arq.map(a=>[a.n,a.t])),orig:{pid:'E1',m},eq:{outros:0,encT:0},cot:null});
  H.rcb.push({id:'RC'+(k+1),i:'RI1',data:m+'-05',valor:6000,desc:'Parcela de '+mesNomeL(m),quem:AS,arq:['extrato_'+m+'.pdf'],conta:'C1',cc:'RI1'});
  H.trava[m]={por:AN,q:(m==='2025-12'?'2026-01':desloca(m,1))+'-10'};
  H.prest[m]={st:'aprovada',parecer:'Mês conferido e aprovado.'}});
 L({data:'2025-03-15',v:'V2',i:'I3',tipo:'compra',desc:'Ferramentas (enxadas, regadores, carrinhos e pás)',forn:'P3',valor:6950,arq:['nf_ferramentas.pdf','pix_ferramentas.pdf','foto_ferramentas.jpg'],cot:tc('P3',6950,7300,7480),docs:{nf:1,comp:1,foto:1,cot:1}});
 L({data:'2025-04-18',v:'V2',i:'I4',tipo:'compra',desc:'Sistema de irrigação por gotejamento',forn:'P4',valor:8860,arq:['nf_irrigacao.pdf','pix_irrigacao.pdf','foto_irrigacao_instalada.jpg'],cot:tc('P4',8860,9400,9900),docs:{nf:1,comp:1,foto:1,cot:1}});
 H.lanc.sort((a,b)=>a.data.localeCompare(b.data));
 H.ver=4;H.vers=[{v:1,q:'2025-02-10',quem:CO,desc:'Versão inicial do projeto'},{v:2,q:'2025-03-01',quem:CO,desc:'Orçamento aprovado pela prefeitura'},{v:3,q:'2025-06-15',quem:CO,desc:'Ajuste do calendário de oficinas'},{v:4,q:'2026-01-30',quem:CO,desc:'Projeto encerrado'}];
 H.log=[{q:'2025-03-01',quem:CO,tipo:'Cadastro',txt:'Início da execução.'}].concat(H.log||[]);
})();
function mesNomeL(m){const N=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];return N[+m.slice(5)-1]+'/'+m.slice(0,4)}
