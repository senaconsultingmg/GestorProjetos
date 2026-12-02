/* ---------- importação e exportação do projeto em Excel (layout normalizado GPP-PROJETO v0.2) ----------
   Cada aba corresponde a uma tabela do banco: uma linha por registro, um valor por célula, ligações por id.
   Exportar não altera nada. Importar passa por: ler → validar (sem gravar) → prévia → confirmar.
   Regras de segurança: arquivo reconhecido pela aba "controle"; projeto identificado pela chave (uid); importar
   cria projeto NOVO por padrão; atualizar um existente só com a mesma chave, digitando o nome do projeto e um
   motivo, com cópia de segurança antes; nunca reescreve lançamento aprovado nem mês travado; nada é apagado. */
const LAYOUT='GPP-PROJETO',LAYOUT_V='0.2';
const IMPBK=[]; /* cópias de segurança feitas antes de cada atualização por planilha */

/* ===== gerador de .xlsx (zip sem compressão + XML) ===== */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRCT[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zipStore(files){
 const enc=new TextEncoder(),parts=[],cen=[];let off=0;
 const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255];
 files.forEach(f=>{const nm=enc.encode(f.n),d=typeof f.d==='string'?enc.encode(f.d):f.d,c=crc32(d);
  const lh=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x5921),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0)]);
  parts.push(lh,nm,d);
  cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x5921),...u32(c),...u32(d.length),...u32(d.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);
  off+=lh.length+nm.length+d.length});
 const cs=cen.reduce((a,b)=>a+b.length,0);
 return new Blob([...parts,...cen,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const xe=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'');
const colL=n=>{let s='';n++;while(n){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
function xlsxBlob(sheets){
 const sx=sheets.map((sh,si)=>{
  const w=[];sh.rows.forEach(r=>r.forEach((v,j)=>{w[j]=Math.max(w[j]||8,Math.min(60,String(v==null?'':v).length+2))}));
  const rows=sh.rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((v,j)=>{if(v===null||v===undefined||v==='')return'';const ref=colL(j)+(i+1),st=i===0&&sh.head!==false?' s="1"':'';
   return typeof v==='number'&&isFinite(v)?'<c r="'+ref+'"'+st+'><v>'+v+'</v></c>':'<c r="'+ref+'"'+st+' t="inlineStr"><is><t xml:space="preserve">'+xe(v)+'</t></is></c>'}).join('')+'</row>').join('');
  return'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">'+(sh.head===false?'':'<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>')+'</sheetView></sheetViews><cols>'+w.map((x,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+x+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows+'</sheetData></worksheet>'});
 const files=[
  {n:'[Content_Types].xml',d:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((s,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'},
  {n:'_rels/.rels',d:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
  {n:'xl/workbook.xml',d:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'+sheets.map((s,i)=>'<sheet name="'+xe(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'},
  {n:'xl/_rels/workbook.xml.rels',d:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((s,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
  {n:'xl/styles.xml',d:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE8F6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'},
  ...sx.map((d,i)=>({n:'xl/worksheets/sheet'+(i+1)+'.xml',d}))];
 return zipStore(files);
}

/* ===== leitor de .xlsx (zip com ou sem compressão) ===== */
async function unzip(buf){
 const v=new DataView(buf),u8=new Uint8Array(buf),out={};let e=-1;
 for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-66000);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw new Error('não é um arquivo .xlsx válido');
 const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const dec=new TextDecoder();
 for(let k=0;k<n;k++){
  if(v.getUint32(p,true)!==0x02014b50)throw new Error('arquivo .xlsx corrompido');
  const met=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true),nm=dec.decode(u8.subarray(p+46,p+46+nl));
  const ds=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),raw=u8.subarray(ds,ds+cs);
  if(met===0)out[nm]=raw;else if(met===8){const s=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));out[nm]=new Uint8Array(await new Response(s).arrayBuffer())}
  p+=46+nl+xl+cl}
 return out;
}
const tags=(el,t)=>[...el.getElementsByTagNameNS('*',t)];
async function xlsxLer(buf){
 const z=await unzip(buf),dec=new TextDecoder(),xml=n=>{const k=Object.keys(z).find(x=>x.toLowerCase()===n.toLowerCase());return k?new DOMParser().parseFromString(dec.decode(z[k]),'application/xml'):null};
 const wb=xml('xl/workbook.xml');if(!wb)throw new Error('não é uma planilha do Excel (.xlsx)');
 const rel=xml('xl/_rels/workbook.xml.rels'),tg={};tags(rel,'Relationship').forEach(r=>tg[r.getAttribute('Id')]=r.getAttribute('Target'));
 const ssx=xml('xl/sharedStrings.xml'),ss=ssx?tags(ssx,'si').map(si=>tags(si,'t').map(t=>t.textContent).join('')):[];
 const res={};
 tags(wb,'sheet').forEach(s=>{
  const id=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id');let t=(tg[id]||'').replace(/^\//,'');if(!t.startsWith('xl/'))t='xl/'+t;
  const d=xml(t);if(!d)return;const rows=[];
  tags(d,'row').forEach(r=>{const ri=+r.getAttribute('r')-1,line=[];tags(r,'c').forEach(c=>{
   const ref=c.getAttribute('r')||'',cn=ref.replace(/\d+/g,''),j=cn.split('').reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1,ty=c.getAttribute('t'),vv=tags(c,'v')[0];let val;
   if(ty==='s')val=ss[+(vv?vv.textContent:0)];else if(ty==='inlineStr')val=tags(c,'t').map(x=>x.textContent).join('');else if(ty==='b')val=vv&&vv.textContent==='1';else if(ty==='str'||ty==='e')val=vv?vv.textContent:'';else val=vv?Number(vv.textContent):null;
   line[j]=val});rows[ri]=line});
  res[s.getAttribute('name')]=rows.map(r=>r||[]);});
 return res;
}

/* ===== layout: abas = tabelas ===== */
const TB=[
 ['controle','Identifica o arquivo. Não altere.',['campo','valor']],
 ['projeto','Uma linha: o projeto.',['id','nome','parceiro','instrumento','tipo_recurso','responsavel_elaboracao','objetivo','inicio','fim','execucao_inicio','execucao_fim','etapa','versao','cotacao_minima','ativo']],
 ['codigos','Códigos externos do projeto (processo, sistema do parceiro…).',['rotulo','valor']],
 ['contas','Contas bancárias do projeto.',['id','nome']],
 ['fornecedores','Fornecedores e prestadores usados nos lançamentos.',['id','nome','categoria','documento']],
 ['meses_travados','Meses fechados (não aceitam lançamento).',['mes','travado_por','travado_em']],
 ['rubricas','Rubricas de despesa e de receita.',['id','tipo','codigo','nome','conta_id','exige_foto','descricao']],
 ['centros','Centros de custo e de receita (itens do orçamento).',['id','rubrica_id','codigo','nome','tipo','recorrencia','valor','mes_unico','cotacao_justificativa','cotacao_justificativa_situacao','bloqueado','bloqueio_justificativa','bloqueio_por','bloqueio_em','rendimento','rendimento_modo','observacao']],
 ['valores_mes','Orçado de cada centro por mês.',['centro_id','mes','valor']],
 ['documentos_exigidos','Documentos que os lançamentos de cada centro de custo devem ter.',['centro_id','documento_id','documento','obrigatorio']],
 ['cotacoes_centro','Orçamentos (cotações) do centro de custo.',['centro_id','fornecedor','valor','observacao','arquivo']],
 ['acoes','Ações do plano de trabalho.',['id','nome','tipo']],
 ['metas','Metas de cada ação.',['id','acao_id','nome','indicador','alvo']],
 ['lancamentos','Lançamentos de despesa.',['id','data','centro_id','tipo','descricao','fornecedor_id','valor','situacao','acao_id','conta_id','origem','pessoa_id','mes_referencia','cotacao_dispensa','cotacao_justificativa','cotacao_justificativa_situacao','parecer','avaliacao']],
 ['cotacoes_lancamento','Os 3 orçamentos de cada lançamento.',['lancamento_id','fornecedor_id','valor']],
 ['documentos_lancamento','Documentos marcados como entregues em cada lançamento.',['lancamento_id','documento_id','presente']],
 ['anexos','Nomes dos arquivos anexados (os arquivos vão à parte, em ZIP).',['registro','registro_id','arquivo','categoria']],
 ['recebimentos','Recebimentos (entradas) por centro de receita.',['id','data','centro_id','descricao','valor','conta_id','registrado_por']],
 ['cargos','Cargos: centros de custo de mão de obra.',['centro_id','cargo','regime','vagas','horas_dia','horas_semana','horas_mes','funcoes','observacao']],
 ['cargos_acoes','Ações que cada cargo realiza.',['centro_id','acao_id']],
 ['cargo_componentes','Salário, encargos, benefícios, documentos mensais e itens de rescisão de cada cargo.',['centro_id','componente_id','grupo','tipo','nome','valor','percentual','presta_contas','documento','obrigatorio']],
 ['pessoas','Pessoas da equipe (sem documentos pessoais).',['id','centro_id','nome','admissao','desligamento','desligamento_tipo','aviso_previo','desligamento_motivo','observacao']],
 ['pessoas_acoes','Ações que cada pessoa realiza.',['pessoa_id','acao_id']],
 ['prestacao_equipe','Prestação de contas mensal de cada pessoa.',['mes','pessoa_id','situacao','situacao_inicio','situacao_fim','situacao_motivo','data_pagamento','liquido','outros_ganhos','encargos','observacao']],
 ['prestacao_equipe_valores','Valor pago de cada componente na prestação mensal.',['mes','pessoa_id','componente_id','valor','nao_houve']],
 ['rescisoes','Prestação de contas da rescisão.',['pessoa_id','data_pagamento','verbas','descontos','liquido','fgts','observacao']]
];
const VALORES=[['projeto.etapa','elab, param, exec, enc'],['rubricas.tipo','despesa, receita'],['centros.tipo','despesa, mao_obra, receita'],['centros.recorrencia','mensal, unico, pers'],['centros.rendimento_modo','soma, reserva'],['lancamentos.tipo',Object.keys(TIPOL).join(', ')],['lancamentos.situacao','rascunho, lancado, devolvido, aprovado'],['lancamentos.origem','manual, equipe, rescisao'],['cargos.regime','CLT, PJ, diarista, autônomo, estágio, bolsa, outro'],['cargo_componentes.grupo','mensal, rescisao'],['cargo_componentes.tipo','sal, enc, ben, doc'],['prestacao_equipe.situacao',Object.keys(SIT).join(', ')],['pessoas.desligamento_tipo',Object.keys(DESTIPO).join(', ')],['anexos.registro','lancamento, recebimento, prestacao_equipe (registro_id = mes|pessoa_id), rescisao (registro_id = pessoa_id)'],['sim/não','sim ou não (também aceita 1/0, true/false, x)'],['datas e meses','datas AAAA-MM-DD; meses AAAA-MM (datas digitadas no Excel também são aceitas)']];
const SN=b=>b?'sim':'não';

function expTabelas(P){
 const R={},add=(t,o)=>(R[t]=R[t]||[]).push(o),cods={};
 add('controle',{campo:'layout',valor:LAYOUT});add('controle',{campo:'versao_layout',valor:LAYOUT_V});add('controle',{campo:'projeto_chave',valor:P.uid});add('controle',{campo:'projeto_id',valor:P.id});add('controle',{campo:'exportado_em',valor:HOJE});add('controle',{campo:'exportado_por',valor:who()});add('controle',{campo:'sistema',valor:'Gestão de Projetos e Parcerias (protótipo)'});
 add('projeto',{id:P.id,nome:P.nome,parceiro:P.pat,instrumento:P.instr,tipo_recurso:P.tipo,responsavel_elaboracao:P.respElab,objetivo:P.objetivo,inicio:P.ini,fim:P.fim,execucao_inicio:P.exIni,execucao_fim:P.exFim,etapa:P.etapa,versao:P.ver,cotacao_minima:P.minCot,ativo:SN(P.ativo!==false)});
 P.codigos.forEach(c=>add('codigos',{rotulo:c.rot,valor:c.v}));
 P.contas.forEach(c=>add('contas',{id:c.id,nome:c.nome}));
 (P.prov||[]).forEach(f=>add('fornecedores',{id:f.id,nome:f.nome,categoria:f.cat||'',documento:f.doc||''}));
 Object.keys(P.trava||{}).sort().forEach(m=>add('meses_travados',{mes:m,travado_por:P.trava[m].por||'',travado_em:P.trava[m].q||''}));
 const grp=[...P.verbas.map(v=>['despesa',v]),...P.receitas.map(v=>['receita',v])];
 grp.forEach(([t,v])=>{add('rubricas',{id:v.id,tipo:t,codigo:v.cod||'',nome:v.nome,conta_id:v.conta||'',exige_foto:t==='despesa'?SN(v.foto):'',descricao:v.desc||''});
  v.itens.forEach(i=>{const tp=t==='receita'?'receita':i.mo?'mao_obra':'despesa';
   add('centros',{id:i.id,rubrica_id:v.id,codigo:i.cod||'',nome:i.nome,tipo:tp,recorrencia:i.rec||'',valor:i.valor===undefined?'':i.valor,mes_unico:i.mes||'',cotacao_justificativa:i.cotJust?i.cotJust.txt:'',cotacao_justificativa_situacao:i.cotJust?i.cotJust.st:'',bloqueado:SN(!!i.bloq),bloqueio_justificativa:i.bloq?i.bloq.just:'',bloqueio_por:i.bloq?i.bloq.quem:'',bloqueio_em:i.bloq?i.bloq.data:'',rendimento:t==='receita'?SN(!!i.rend):'',rendimento_modo:i.rend?(i.rendMod||'soma'):'',observacao:i.nota||''});
   Object.keys(i.mensal||{}).sort().forEach(m=>add('valores_mes',{centro_id:i.id,mes:m,valor:i.mensal[m]}));
   if(!i.mo)(i.docsReq||[]).forEach(d=>add('documentos_exigidos',{centro_id:i.id,documento_id:d.k,documento:d.nome,obrigatorio:SN(d.obrig)}));
   (i.cot||[]).forEach(c=>add('cotacoes_centro',{centro_id:i.id,fornecedor:c.forn,valor:c.valor,observacao:c.txt||'',arquivo:c.arq||''}));
   if(i.mo){const x=i.mo;add('cargos',{centro_id:i.id,cargo:x.cargo,regime:x.regime,vagas:x.qtd,horas_dia:x.hd||'',horas_semana:x.hs||'',horas_mes:x.hm||'',funcoes:x.func||'',observacao:x.obs||''});
    (x.acoes||[]).forEach(a=>add('cargos_acoes',{centro_id:i.id,acao_id:a}));
    x.comp.forEach(c=>add('cargo_componentes',{centro_id:i.id,componente_id:c.id,grupo:'mensal',tipo:c.tipo,nome:c.nome,valor:c.tipo==='doc'?'':c.valor,percentual:c.tipo==='doc'?'':SN(c.pct),presta_contas:SN(c.prest||c.tipo==='sal'||c.tipo==='doc'),documento:c.doc||'',obrigatorio:SN(c.obrig)}));
    (x.resc||[]).forEach(r=>add('cargo_componentes',{centro_id:i.id,componente_id:r.id,grupo:'rescisao',tipo:'doc',nome:r.nome,valor:'',percentual:'',presta_contas:'sim',documento:r.nome,obrigatorio:SN(r.obrig)}))}})});
 P.acoes.forEach(a=>{add('acoes',{id:a.id,nome:a.nome,tipo:a.tipo||''});(a.metas||[]).forEach(m=>add('metas',{id:m.id,acao_id:a.id,nome:m.nome,indicador:m.ind||'',alvo:m.alvo==null?'':m.alvo}))});
 P.lanc.forEach(l=>{const o=l.orig;
  add('lancamentos',{id:l.id,data:l.data,centro_id:l.i,tipo:l.tipo,descricao:l.desc,fornecedor_id:l.forn||'',valor:l.valor,situacao:l.st,acao_id:l.acao||'',conta_id:l.conta||'',origem:o?(o.resc?'rescisao':'equipe'):'manual',pessoa_id:o?o.pid:'',mes_referencia:o?o.m:'',cotacao_dispensa:l.cot?SN(l.cot.dispensa):'',cotacao_justificativa:l.cot&&l.cot.just||'',cotacao_justificativa_situacao:l.cot&&l.cot.justSt||'',parecer:l.parecer||'',avaliacao:l.aval||''});
  if(l.cot&&!l.cot.dispensa)(l.cot.itens||[]).forEach(c=>add('cotacoes_lancamento',{lancamento_id:l.id,fornecedor_id:c.f,valor:c.v}));
  Object.keys(l.docs||{}).forEach(k=>add('documentos_lancamento',{lancamento_id:l.id,documento_id:k,presente:SN(!!l.docs[k])}));
  (l.arq||[]).forEach(a=>add('anexos',{registro:'lancamento',registro_id:l.id,arquivo:a,categoria:(l.arqT||{})[a]||''}))});
 (P.rcb||[]).forEach(r=>{add('recebimentos',{id:r.id,data:r.data,centro_id:r.i,descricao:r.desc||'',valor:r.valor,conta_id:r.conta||'',registrado_por:r.quem||''});(r.arq||[]).forEach(a=>add('anexos',{registro:'recebimento',registro_id:r.id,arquivo:a,categoria:''}))});
 P.equipe.forEach(p=>{add('pessoas',{id:p.id,centro_id:p.item,nome:p.nome,admissao:p.adm,desligamento:p.deslig||'',desligamento_tipo:p.desTipo||'',aviso_previo:p.desAviso||'',desligamento_motivo:p.desMot||'',observacao:p.obs||''});(p.acoes||[]).forEach(a=>add('pessoas_acoes',{pessoa_id:p.id,acao_id:a}))});
 Object.keys(P.staffPC||{}).sort().forEach(k=>{const [m,pid]=k.split('|'),r=P.staffPC[k];
  add('prestacao_equipe',{mes:m,pessoa_id:pid,situacao:r.sit,situacao_inicio:r.sitIni||'',situacao_fim:r.sitFim||'',situacao_motivo:r.sitMot||'',data_pagamento:r.data||'',liquido:r.liq,outros_ganhos:r.outros,encargos:r.encT,observacao:r.obs||''});
  Object.keys(r.val||{}).forEach(c=>add('prestacao_equipe_valores',{mes:m,pessoa_id:pid,componente_id:c,valor:r.val[c].nd?'':r.val[c].v,nao_houve:SN(!!r.val[c].nd)}));
  (r.arq||[]).forEach(a=>add('anexos',{registro:'prestacao_equipe',registro_id:k,arquivo:a.n,categoria:a.t}))});
 Object.keys(P.staffResc||{}).forEach(pid=>{const r=P.staffResc[pid];add('rescisoes',{pessoa_id:pid,data_pagamento:r.data||'',verbas:r.bruto,descontos:r.desc,liquido:r.liq,fgts:r.fgts,observacao:r.obs||''});(r.arq||[]).forEach(a=>add('anexos',{registro:'rescisao',registro_id:pid,arquivo:a.n,categoria:a.t}))});
 return R;
}
function expPlanilhas(P){
 const R=expTabelas(P),num=v=>typeof v==='number'?v:(v===undefined||v===null?'':v);
 const leia=[['Gestão de Projetos e Parcerias — exportação do projeto'],['Layout '+LAYOUT+' v'+LAYOUT_V+' · projeto: '+P.nome+' · exportado em '+fd(HOJE)+' por '+who()],[''],
  ['Cada aba é uma tabela: a 1ª linha tem os nomes das colunas e cada linha seguinte é um registro. Os ids ligam as abas (ex.: centros.rubrica_id → rubricas.id).'],
  ['Para importar: altere ou acrescente linhas e mantenha os nomes das abas e das colunas. A aba "controle" identifica o arquivo e o projeto de origem: não a altere.'],
  ['Ao importar, o sistema cria um projeto NOVO, a menos que você escolha atualizar o projeto de origem (mesma chave), o que exige confirmação e guarda uma cópia de segurança.'],
  ['Não entram: documentos pessoais da equipe, atendidos e frequência, calendário, auditoria, bens, documentos do cadastro, prestação por ação e históricos detalhados. Ao atualizar um projeto existente, essas áreas são mantidas como estão.'],
  [''],['Aba','Conteúdo','Colunas']].concat(TB.map(t=>[t[0],t[1],t[2].join(', ')])).concat([[''],['Valores aceitos',''],...VALORES.map(v=>[v[0],v[1]])]);
 return [{name:'leia_me',rows:leia,head:false}].concat(TB.map(t=>({name:t[0],rows:[t[2]].concat((R[t[0]]||[]).map(o=>t[2].map(c=>num(o[c]))))})));
}
const slugA=s=>nrm(s).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,40);
function exportarProjeto(){
 if(!has('proj_exportar'))return;
 if(!D.uid)D.uid=novoUid();
 const nome='projeto_'+slugA(D.nome)+'_v'+D.ver+'_'+HOJE+'.xlsx',b=xlsxBlob(expPlanilhas(D));
 const fim=()=>{reg('Planilha','Projeto exportado para Excel ('+LAYOUT+' v'+LAYOUT_V+'): '+nome);toast('Planilha gerada: '+nome)};
 const local=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);fim()};
 /* publicado no claude.ai: o download passa pelo recurso "downloads" da página; aberto como arquivo local, link direto */
 if(window.claude&&typeof window.claude.use==='function'){window.claude.use('downloads').then(dl=>{if(!dl){local();return}
  dl.save({filename:nome,data:b}).then(fim).catch(e=>{if(e&&e.code==='declined')toast('Download cancelado.');else if(e&&e.code==='rate_limited')toast('Já há um download aguardando confirmação.');else toast('Não foi possível baixar aqui ('+(e&&e.code||'erro')+').')})}).catch(local)}
 else local();
}
const novoUid=()=>'prj-'+Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);

/* ===== importação: leitura, validação e montagem ===== */
const vBool=v=>v===true||v===1||/^(sim|s|x|1|true|verdadeiro)$/i.test(String(v==null?'':v).trim());
const vNum=v=>{if(typeof v==='number')return v;let s=String(v==null?'':v).trim().replace(/^R\$\s*/,'');if(!s)return NaN;if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');return Number(s)};
const serialD=n=>new Date(Date.UTC(1899,11,30)+Math.round(n)*86400000).toISOString().slice(0,10);
const vData=v=>{if(typeof v==='number')return serialD(v);const s=String(v==null?'':v).trim();if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?m[3]+'-'+m[2]+'-'+m[1]:s};
const vMes=v=>{if(typeof v==='number')return serialD(v).slice(0,7);const s=String(v==null?'':v).trim();if(/^\d{4}-\d{2}$/.test(s))return s;if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s.slice(0,7);const m=s.match(/^(\d{2})\/(\d{4})$/);return m?m[2]+'-'+m[1]:s};
const vTxt=v=>v==null?'':String(v).trim();
function impTabelas(wb){
 const T={},falta=[];
 TB.forEach(([t,,cols])=>{const r=wb[t];if(!r){falta.push(t);T[t]=[];return}
  const h=(r[0]||[]).map(x=>vTxt(x).toLowerCase());const sem=cols.filter(c=>!h.includes(c));if(sem.length)falta.push(t+' (colunas: '+sem.join(', ')+')');
  T[t]=r.slice(1).map((ln,i)=>{const o={_l:i+2};let vaz=true;cols.forEach(c=>{const j=h.indexOf(c),v=j<0?'':ln[j];o[c]=v==null?'':v;if(vTxt(o[c])!=='')vaz=false});return vaz?null:o}).filter(Boolean)});
 return{T,falta};
}
function impValidar(wb,arquivo){
 const er=[],av=[],E=(t,l,m)=>er.push({t,l,m}),A=(t,l,m)=>av.push({t,l,m});
 const {T,falta}=impTabelas(wb);
 const ctl={};T.controle.forEach(r=>ctl[vTxt(r.campo)]=vTxt(r.valor));
 if(ctl.layout!==LAYOUT){E('controle','','Arquivo não reconhecido: a aba "controle" não indica o layout '+LAYOUT+'. Use uma planilha exportada pelo sistema.');return{er,av}}
 if(ctl.versao_layout!==LAYOUT_V)A('controle','','Layout v'+ctl.versao_layout+' diferente do atual (v'+LAYOUT_V+'): confira as colunas.');
 falta.forEach(f=>E(f.split(' ')[0],'','Falta a aba ou coluna: '+f));
 if(er.length)return{er,av};
 if(T.projeto.length!==1){E('projeto','','A aba "projeto" deve ter exatamente uma linha.');return{er,av}}
 const pr=T.projeto[0];
 const ids=(t,col)=>{const s=new Set();T[t].forEach(r=>{const k=vTxt(r[col||'id']);if(!k)E(t,r._l,'Falta o id.');else if(s.has(k))E(t,r._l,'Id repetido: '+k+'.');s.add(k)});return s};
 const dOk=(t,r,c,req)=>{const v=vData(r[c]);if(!v){if(req)E(t,r._l,'Falta '+c+'.');return''}if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||isNaN(Date.parse(v))){E(t,r._l,c+' inválida: '+vTxt(r[c])+' (use AAAA-MM-DD).');return''}return v};
 const nOk=(t,r,c,req,pos)=>{if(vTxt(r[c])===''){if(req)E(t,r._l,'Falta '+c+'.');return null}const n=vNum(r[c]);if(isNaN(n)){E(t,r._l,c+' não é número: '+vTxt(r[c])+'.');return null}if(pos&&n<0)E(t,r._l,c+' não pode ser negativo.');return n};
 const inSet=(t,r,c,lst,req)=>{const v=vTxt(r[c]);if(!v){if(req)E(t,r._l,'Falta '+c+'.');return v}if(!lst.includes(v))E(t,r._l,c+' inválido: "'+v+'" (aceitos: '+lst.join(', ')+').');return v};
 if(!vTxt(pr.nome))E('projeto',2,'Falta o nome do projeto.');
 const pi=dOk('projeto',pr,'inicio'),pf=dOk('projeto',pr,'fim');if(pi&&pf&&pi>pf)E('projeto',2,'O início é depois do fim.');
 dOk('projeto',pr,'execucao_inicio');dOk('projeto',pr,'execucao_fim');inSet('projeto',pr,'etapa',['elab','param','exec','enc'],true);
 const ctas=ids('contas'),forn=ids('fornecedores'),rub=ids('rubricas'),cen=ids('centros'),aco=ids('acoes');ids('metas');const lan=ids('lancamentos'),rcb=ids('recebimentos'),pes=ids('pessoas');
 const rubT={};T.rubricas.forEach(r=>{rubT[vTxt(r.id)]=inSet('rubricas',r,'tipo',['despesa','receita'],true);if(!vTxt(r.nome))E('rubricas',r._l,'Falta o nome.');if(!ctas.has(vTxt(r.conta_id)))E('rubricas',r._l,'conta_id "'+vTxt(r.conta_id)+'" não existe na aba contas.')});
 const cenT={};T.centros.forEach(r=>{const tp=inSet('centros',r,'tipo',['despesa','mao_obra','receita'],true),rt=rubT[vTxt(r.rubrica_id)];cenT[vTxt(r.id)]=tp;
  if(!rub.has(vTxt(r.rubrica_id)))E('centros',r._l,'rubrica_id "'+vTxt(r.rubrica_id)+'" não existe.');else if((tp==='receita')!==(rt==='receita'))E('centros',r._l,'Centro do tipo '+tp+' em rubrica de '+rt+'.');
  if(!vTxt(r.nome))E('centros',r._l,'Falta o nome.');inSet('centros',r,'recorrencia',['mensal','unico','pers'],true);nOk('centros',r,'valor',false,true);
  if(vTxt(r.mes_unico)&&!/^\d{4}-\d{2}$/.test(vMes(r.mes_unico)))E('centros',r._l,'mes_unico inválido (use AAAA-MM).');
  if(vBool(r.bloqueado)&&!vTxt(r.bloqueio_justificativa))E('centros',r._l,'Centro bloqueado sem justificativa.');
  if(vTxt(r.rendimento_modo))inSet('centros',r,'rendimento_modo',['soma','reserva'])});
 const vm=new Set();T.valores_mes.forEach(r=>{const c=vTxt(r.centro_id),m=vMes(r.mes);if(!cen.has(c))E('valores_mes',r._l,'centro_id "'+c+'" não existe.');if(!/^\d{4}-\d{2}$/.test(m))E('valores_mes',r._l,'mes inválido: '+vTxt(r.mes)+' (use AAAA-MM).');else if(pi&&pf&&(m<pi.slice(0,7)||m>pf.slice(0,7)))E('valores_mes',r._l,'Mês '+m+' fora do período do projeto.');if(vm.has(c+'|'+m))E('valores_mes',r._l,'Valor repetido para '+c+' em '+m+'.');vm.add(c+'|'+m);nOk('valores_mes',r,'valor',true,true)});
 const novosDoc=new Set();T.documentos_exigidos.forEach(r=>{const c=vTxt(r.centro_id);if(cenT[c]!=='despesa')E('documentos_exigidos',r._l,'centro_id "'+c+'" não é centro de custo comum.');const n=vTxt(r.documento);if(!n)E('documentos_exigidos',r._l,'Falta o documento.');else if(!DOCPAD.some(d=>d.k===vTxt(r.documento_id))&&!docCat(n)){if(has('catalogo_edit'))novosDoc.add(n);else E('documentos_exigidos',r._l,'Documento “'+n+'” não está no catálogo da empresa (só quem tem a função de catálogo inclui novos).')}});
 novosDoc.forEach(n=>A('documentos_exigidos','','“'+n+'” será incluído no catálogo de documentos.'));
 T.cotacoes_centro.forEach(r=>{if(!cen.has(vTxt(r.centro_id)))E('cotacoes_centro',r._l,'centro_id não existe.');nOk('cotacoes_centro',r,'valor',true,true)});
 T.metas.forEach(r=>{if(!aco.has(vTxt(r.acao_id)))E('metas',r._l,'acao_id "'+vTxt(r.acao_id)+'" não existe.')});
 const pesC={};T.pessoas.forEach(r=>pesC[vTxt(r.id)]=vTxt(r.centro_id));
 const lanM={};T.lancamentos.forEach(r=>{const c=vTxt(r.centro_id),d=dOk('lancamentos',r,'data',true),o=inSet('lancamentos',r,'origem',['manual','equipe','rescisao'],true);lanM[vTxt(r.id)]=d?d.slice(0,7):'';
  if(!cen.has(c))E('lancamentos',r._l,'centro_id "'+c+'" não existe.');else if(cenT[c]==='receita')E('lancamentos',r._l,'Lançamento de despesa em centro de receita (use a aba recebimentos).');
  else if(cenT[c]==='mao_obra'&&o==='manual')E('lancamentos',r._l,'Centro de mão de obra só recebe lançamento gerado pela equipe (origem equipe ou rescisao).');
  if(o!=='manual'){if(!pes.has(vTxt(r.pessoa_id)))E('lancamentos',r._l,'pessoa_id "'+vTxt(r.pessoa_id)+'" não existe.');else if(pesC[vTxt(r.pessoa_id)]!==c)A('lancamentos',r._l,'A pessoa '+vTxt(r.pessoa_id)+' está hoje em outro cargo (histórico mantido no centro informado).');if(o==='equipe'&&!/^\d{4}-\d{2}$/.test(vMes(r.mes_referencia)))E('lancamentos',r._l,'Falta mes_referencia (AAAA-MM).')}
  inSet('lancamentos',r,'tipo',Object.keys(TIPOL),true);inSet('lancamentos',r,'situacao',['rascunho','lancado','devolvido','aprovado'],true);const v=nOk('lancamentos',r,'valor',true,true);if(v===0&&vTxt(r.situacao)!=='rascunho')E('lancamentos',r._l,'Valor zerado (só é aceito em rascunho).');
  if(vTxt(r.fornecedor_id)&&!forn.has(vTxt(r.fornecedor_id)))E('lancamentos',r._l,'fornecedor_id "'+vTxt(r.fornecedor_id)+'" não existe.');
  if(vTxt(r.acao_id)&&!aco.has(vTxt(r.acao_id)))E('lancamentos',r._l,'acao_id "'+vTxt(r.acao_id)+'" não existe.');
  if(vTxt(r.conta_id)&&!ctas.has(vTxt(r.conta_id)))E('lancamentos',r._l,'conta_id "'+vTxt(r.conta_id)+'" não existe.')});
 T.cotacoes_lancamento.forEach(r=>{if(!lan.has(vTxt(r.lancamento_id)))E('cotacoes_lancamento',r._l,'lancamento_id não existe.');if(vTxt(r.fornecedor_id)&&!forn.has(vTxt(r.fornecedor_id)))E('cotacoes_lancamento',r._l,'fornecedor_id não existe.');nOk('cotacoes_lancamento',r,'valor',true,true)});
 T.documentos_lancamento.forEach(r=>{if(!lan.has(vTxt(r.lancamento_id)))E('documentos_lancamento',r._l,'lancamento_id não existe.')});
 T.recebimentos.forEach(r=>{const c=vTxt(r.centro_id);dOk('recebimentos',r,'data',true);if(cenT[c]!=='receita')E('recebimentos',r._l,'centro_id "'+c+'" não é centro de receita.');nOk('recebimentos',r,'valor',true,true)});
 const carg=new Set();T.cargos.forEach(r=>{const c=vTxt(r.centro_id);if(cenT[c]!=='mao_obra')E('cargos',r._l,'centro_id "'+c+'" não é centro de mão de obra.');if(carg.has(c))E('cargos',r._l,'Cargo repetido para '+c+'.');carg.add(c);if(!vTxt(r.cargo))E('cargos',r._l,'Falta o cargo.');const q=nOk('cargos',r,'vagas',true,true);if(q!==null&&q<1)E('cargos',r._l,'vagas deve ser 1 ou mais.')});
 Object.keys(cenT).filter(c=>cenT[c]==='mao_obra'&&!carg.has(c)).forEach(c=>E('cargos','','O centro de mão de obra '+c+' não tem linha na aba cargos.'));
 T.cargos_acoes.forEach(r=>{if(!carg.has(vTxt(r.centro_id)))E('cargos_acoes',r._l,'centro_id sem cargo.');if(!aco.has(vTxt(r.acao_id)))E('cargos_acoes',r._l,'acao_id não existe.')});
 const comp={};T.cargo_componentes.forEach(r=>{const c=vTxt(r.centro_id),g=inSet('cargo_componentes',r,'grupo',['mensal','rescisao'],true),tp=inSet('cargo_componentes',r,'tipo',['sal','enc','ben','doc'],true);if(!carg.has(c))E('cargo_componentes',r._l,'centro_id sem cargo.');
  const k=vTxt(r.componente_id);if(!k)E('cargo_componentes',r._l,'Falta componente_id.');(comp[c]=comp[c]||new Set());if(comp[c].has(k))E('cargo_componentes',r._l,'componente_id repetido no cargo: '+k+'.');comp[c].add(k);
  if(!vTxt(r.nome))E('cargo_componentes',r._l,'Falta o nome.');if(g==='mensal'&&(tp==='sal'||tp==='enc'||tp==='ben'))nOk('cargo_componentes',r,'valor',true,true);if(vBool(r.obrigatorio)&&!vTxt(r.documento))E('cargo_componentes',r._l,'Obrigatório sem documento.')});
 Object.keys(comp).forEach(c=>{if(!T.cargo_componentes.some(r=>vTxt(r.centro_id)===c&&vTxt(r.tipo)==='sal'&&vTxt(r.grupo)==='mensal'))E('cargo_componentes','','O cargo '+c+' não tem salário (tipo sal).')});
 T.pessoas.forEach(r=>{const c=vTxt(r.centro_id),a=dOk('pessoas',r,'admissao',true),dd=dOk('pessoas',r,'desligamento');if(!carg.has(c))E('pessoas',r._l,'centro_id "'+c+'" não é um cargo.');if(!vTxt(r.nome))E('pessoas',r._l,'Falta o nome.');if(a&&dd&&dd<a)E('pessoas',r._l,'Desligamento antes da admissão.');if(dd)inSet('pessoas',r,'desligamento_tipo',Object.keys(DESTIPO),true)});
 T.cargos.forEach(r=>{const c=vTxt(r.centro_id),q=vNum(r.vagas),at=T.pessoas.filter(p=>vTxt(p.centro_id)===c&&!(vData(p.desligamento)&&vData(p.desligamento)<=HOJE)).length;if(q>0&&at>q)E('cargos',r._l,'Há '+at+' pessoas ativas para '+q+' vaga(s) em '+c+'.')});
 T.pessoas_acoes.forEach(r=>{if(!pes.has(vTxt(r.pessoa_id)))E('pessoas_acoes',r._l,'pessoa_id não existe.');if(!aco.has(vTxt(r.acao_id)))E('pessoas_acoes',r._l,'acao_id não existe.')});
 const pe=new Set();T.prestacao_equipe.forEach(r=>{const p=vTxt(r.pessoa_id),m=vMes(r.mes);if(!pes.has(p))E('prestacao_equipe',r._l,'pessoa_id "'+p+'" não existe.');if(!/^\d{4}-\d{2}$/.test(m))E('prestacao_equipe',r._l,'mes inválido.');if(pe.has(m+'|'+p))E('prestacao_equipe',r._l,'Prestação repetida para '+p+' em '+m+'.');pe.add(m+'|'+p);inSet('prestacao_equipe',r,'situacao',Object.keys(SIT),true);dOk('prestacao_equipe',r,'data_pagamento');['liquido','outros_ganhos','encargos'].forEach(c=>nOk('prestacao_equipe',r,c,false,true))});
 T.prestacao_equipe_valores.forEach(r=>{const k=vMes(r.mes)+'|'+vTxt(r.pessoa_id);if(!pe.has(k))E('prestacao_equipe_valores',r._l,'Não há prestação para '+k+'.');const c=pesC[vTxt(r.pessoa_id)];if(c&&comp[c]&&!comp[c].has(vTxt(r.componente_id)))A('prestacao_equipe_valores',r._l,'Componente '+vTxt(r.componente_id)+' não existe no cargo atual da pessoa.');if(!vBool(r.nao_houve))nOk('prestacao_equipe_valores',r,'valor',true,true)});
 T.rescisoes.forEach(r=>{const p=vTxt(r.pessoa_id);if(!pes.has(p))E('rescisoes',r._l,'pessoa_id não existe.');else if(!vTxt((T.pessoas.find(x=>vTxt(x.id)===p)||{}).desligamento))E('rescisoes',r._l,'Rescisão de pessoa sem desligamento.');dOk('rescisoes',r,'data_pagamento')});
 T.anexos.forEach(r=>{const g=inSet('anexos',r,'registro',['lancamento','recebimento','prestacao_equipe','rescisao'],true),id=vTxt(r.registro_id);if(!vTxt(r.arquivo))E('anexos',r._l,'Falta o arquivo.');
  if(g==='lancamento'&&!lan.has(id)||g==='recebimento'&&!rcb.has(id)||g==='prestacao_equipe'&&!pe.has(id.split('|').map((x,i)=>i?x:vMes(x)).join('|'))||g==='rescisao'&&!T.rescisoes.some(x=>vTxt(x.pessoa_id)===id))E('anexos',r._l,'registro_id "'+id+'" não existe em '+g+'.')});
 T.meses_travados.forEach(r=>{if(!/^\d{4}-\d{2}$/.test(vMes(r.mes)))E('meses_travados',r._l,'mes inválido.')});
 const resumo=TB.filter(t=>t[0]!=='controle').map(t=>[t[0],T[t[0]].length]);
 return{er,av,T,ctl,resumo,nome:vTxt(pr.nome),arquivo,novosDoc:[...novosDoc]};
}
function impMontar(R,base){
 const T=R.T,pr=T.projeto[0],P=base||mkVazio(vTxt(pr.nome));
 Object.assign(P,{nome:vTxt(pr.nome),pat:vTxt(pr.parceiro),instr:vTxt(pr.instrumento),tipo:vTxt(pr.tipo_recurso),respElab:vTxt(pr.responsavel_elaboracao),objetivo:vTxt(pr.objetivo),ini:vData(pr.inicio),fim:vData(pr.fim),exIni:vData(pr.execucao_inicio),exFim:vData(pr.execucao_fim),etapa:vTxt(pr.etapa),minCot:isNaN(vNum(pr.cotacao_minima))?500:vNum(pr.cotacao_minima)});
 P.codigos=T.codigos.map(r=>({rot:vTxt(r.rotulo),v:vTxt(r.valor)}));
 P.contas=T.contas.map(r=>({id:vTxt(r.id),nome:vTxt(r.nome)}));
 P.prov=T.fornecedores.map(r=>({id:vTxt(r.id),nome:vTxt(r.nome),cat:vTxt(r.categoria),doc:vTxt(r.documento)||'—'}));
 P.trava={};T.meses_travados.forEach(r=>P.trava[vMes(r.mes)]={por:vTxt(r.travado_por)||'Importado',q:vData(r.travado_em)||HOJE});
 const rub={};P.verbas=[];P.receitas=[];
 T.rubricas.forEach(r=>{const g={id:vTxt(r.id),cod:vTxt(r.codigo)||undefined,nome:vTxt(r.nome),desc:vTxt(r.descricao),conta:vTxt(r.conta_id),itens:[]};if(vTxt(r.tipo)==='despesa'){g.foto=vBool(r.exige_foto);P.verbas.push(g)}else P.receitas.push(g);rub[g.id]=g});
 const cen={};
 T.centros.forEach(r=>{const g=rub[vTxt(r.rubrica_id)],tp=vTxt(r.tipo),i={id:vTxt(r.id),cod:vTxt(r.codigo)||undefined,nome:vTxt(r.nome),rec:vTxt(r.recorrencia),valor:vTxt(r.valor)===''?undefined:vNum(r.valor),nota:vTxt(r.observacao),conta:g.conta,cc:vTxt(r.id),mensal:{},cot:[]};
  if(vTxt(r.mes_unico))i.mes=vMes(r.mes_unico);
  if(vTxt(r.cotacao_justificativa))i.cotJust={txt:vTxt(r.cotacao_justificativa),st:vTxt(r.cotacao_justificativa_situacao)||'pendente',por:'Importado',data:HOJE};
  if(vBool(r.bloqueado))i.bloq={just:vTxt(r.bloqueio_justificativa),quem:vTxt(r.bloqueio_por)||who(),data:vData(r.bloqueio_em)||HOJE};
  if(tp==='receita'&&vBool(r.rendimento)){i.rend=true;i.rendMod=vTxt(r.rendimento_modo)||'soma'}
  g.itens.push(i);cen[i.id]=[i,g,tp]});
 T.valores_mes.forEach(r=>{cen[vTxt(r.centro_id)][0].mensal[vMes(r.mes)]=vNum(r.valor)});
 T.cotacoes_centro.forEach(r=>cen[vTxt(r.centro_id)][0].cot.push({forn:vTxt(r.fornecedor),valor:vNum(r.valor),txt:vTxt(r.observacao),arq:vTxt(r.arquivo)}));
 T.documentos_exigidos.forEach(r=>{const i=cen[vTxt(r.centro_id)][0],n=vTxt(r.documento);let k=vTxt(r.documento_id);const c=docCat(n);if(!k||!(DOCPAD.some(d=>d.k===k)||DOCCAT.some(d=>d.id===k)))k=c?c.id:k||('dc'+Date.now()%1000000);if(!c&&!DOCPAD.some(d=>d.k===k)){DOCCAT.push({id:k,nome:n,ativo:true});ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: documento incluído “'+n+'” (importação)'})}(i.docsReq=i.docsReq||[]).push({k,nome:n,obrig:vBool(r.obrigatorio)})});
 T.cargos.forEach(r=>{const i=cen[vTxt(r.centro_id)][0];i.mo={cargo:vTxt(r.cargo),regime:vTxt(r.regime),qtd:vNum(r.vagas),hd:vNum(r.horas_dia)||'',hs:vNum(r.horas_semana)||'',hm:vNum(r.horas_mes)||'',func:vTxt(r.funcoes),obs:vTxt(r.observacao),acoes:[],comp:[],resc:[]};i.docsReq=MODOCS();i.rec=i.rec||'mensal'});
 T.cargos_acoes.forEach(r=>cen[vTxt(r.centro_id)][0].mo.acoes.push(vTxt(r.acao_id)));
 T.cargo_componentes.forEach(r=>{const x=cen[vTxt(r.centro_id)][0].mo;if(vTxt(r.grupo)==='rescisao')x.resc.push({id:vTxt(r.componente_id),nome:vTxt(r.nome),obrig:vBool(r.obrigatorio)});
  else{const tp=vTxt(r.tipo);x.comp.push({id:vTxt(r.componente_id),tipo:tp,nome:vTxt(r.nome),valor:tp==='doc'?0:vNum(r.valor),pct:vBool(r.percentual),prest:vBool(r.presta_contas),doc:vTxt(r.documento),obrig:vBool(r.obrigatorio)})}});
 P.acoes=T.acoes.map(r=>{const a=(base&&base.acoes||[]).find(x=>x.id===vTxt(r.id));return Object.assign({},a||{},{id:vTxt(r.id),nome:vTxt(r.nome),tipo:vTxt(r.tipo),metas:[]})});
 T.metas.forEach(r=>{const a=P.acoes.find(x=>x.id===vTxt(r.acao_id)),al=vTxt(r.alvo);a.metas.push({id:vTxt(r.id),nome:vTxt(r.nome),ind:vTxt(r.indicador),alvo:al===''?null:vNum(al)})});
 P.equipe=T.pessoas.map(r=>({id:vTxt(r.id),item:vTxt(r.centro_id),nome:vTxt(r.nome),adm:vData(r.admissao),deslig:vData(r.desligamento),desTipo:vTxt(r.desligamento_tipo),desAviso:vTxt(r.aviso_previo),desMot:vTxt(r.desligamento_motivo),obs:vTxt(r.observacao),acoes:[],docsP:base?((base.equipe.find(p=>p.id===vTxt(r.id))||{}).docsP||[]):[]}));
 T.pessoas_acoes.forEach(r=>P.equipe.find(p=>p.id===vTxt(r.pessoa_id)).acoes.push(vTxt(r.acao_id)));
 P.staffPC={};T.prestacao_equipe.forEach(r=>{const n=c=>vTxt(r[c])===''?'':vNum(r[c]);P.staffPC[vMes(r.mes)+'|'+vTxt(r.pessoa_id)]={sit:vTxt(r.situacao),sitIni:vData(r.situacao_inicio),sitFim:vData(r.situacao_fim),sitMot:vTxt(r.situacao_motivo),data:vData(r.data_pagamento),val:{},arq:[],liq:n('liquido'),outros:n('outros_ganhos'),encT:n('encargos'),obs:vTxt(r.observacao)}});
 T.prestacao_equipe_valores.forEach(r=>{P.staffPC[vMes(r.mes)+'|'+vTxt(r.pessoa_id)].val[vTxt(r.componente_id)]=vBool(r.nao_houve)?{nd:true}:{v:vNum(r.valor)}});
 P.staffResc={};T.rescisoes.forEach(r=>{const n=c=>vTxt(r[c])===''?'':vNum(r[c]);P.staffResc[vTxt(r.pessoa_id)]={data:vData(r.data_pagamento),bruto:n('verbas'),desc:n('descontos'),liq:n('liquido'),fgts:n('fgts'),arq:[],obs:vTxt(r.observacao)}});
 const hist0=base?Object.fromEntries((base.lanc||[]).map(l=>[l.id,l.hist||[]])):{};
 P.lanc=T.lancamentos.map(r=>{const c=cen[vTxt(r.centro_id)],o=vTxt(r.origem),l={id:vTxt(r.id),data:vData(r.data),v:c[1].id,i:c[0].id,tipo:vTxt(r.tipo),desc:vTxt(r.descricao),forn:vTxt(r.fornecedor_id),valor:vNum(r.valor),cc:c[0].id,conta:vTxt(r.conta_id)||c[1].conta,st:vTxt(r.situacao),docs:{},arq:[],arqT:{},cot:null,parecer:vTxt(r.parecer)||undefined,hist:(hist0[vTxt(r.id)]||[]).concat([{q:HOJE,quem:who(),acao:'Importou',txt:'Planilha '+R.arquivo}])};
  if(vTxt(r.acao_id))l.acao=vTxt(r.acao_id);if(vTxt(r.avaliacao))l.aval=vNum(r.avaliacao);
  if(o!=='manual'){l.orig={pid:vTxt(r.pessoa_id),m:o==='equipe'?vMes(r.mes_referencia):vData(r.data).slice(0,7)};if(o==='rescisao')l.orig.resc=true;const pc=o==='equipe'&&P.staffPC[l.orig.m+'|'+l.orig.pid];if(pc)l.eq={outros:pc.outros||0,encT:pc.encT||0}}
  if(vTxt(r.cotacao_dispensa)!=='')l.cot={dispensa:vBool(r.cotacao_dispensa),just:vTxt(r.cotacao_justificativa),justSt:vTxt(r.cotacao_justificativa_situacao),itens:[]};return l});
 T.cotacoes_lancamento.forEach(r=>{const l=P.lanc.find(x=>x.id===vTxt(r.lancamento_id));l.cot=l.cot||{dispensa:false,just:'',justSt:'',itens:[]};l.cot.itens.push({f:vTxt(r.fornecedor_id),v:vNum(r.valor)})});
 T.documentos_lancamento.forEach(r=>{P.lanc.find(x=>x.id===vTxt(r.lancamento_id)).docs[vTxt(r.documento_id)]=vBool(r.presente)?1:0});
 P.rcb=T.recebimentos.map(r=>{const c=cen[vTxt(r.centro_id)];return{id:vTxt(r.id),i:c[0].id,data:vData(r.data),valor:vNum(r.valor),desc:vTxt(r.descricao),quem:vTxt(r.registrado_por)||who(),arq:[],conta:vTxt(r.conta_id)||c[1].conta,cc:c[0].id}});
 T.anexos.forEach(r=>{const g=vTxt(r.registro),id=vTxt(r.registro_id),a=vTxt(r.arquivo),t=vTxt(r.categoria);
  if(g==='lancamento'){const l=P.lanc.find(x=>x.id===id);l.arq.push(a);if(t)l.arqT[a]=t}
  else if(g==='recebimento')P.rcb.find(x=>x.id===id).arq.push(a);
  else if(g==='prestacao_equipe'){const[m,p]=id.split('|');P.staffPC[vMes(m)+'|'+p].arq.push({n:a,t:t||'outro'})}
  else if(g==='rescisao')P.staffResc[id].arq.push({n:a,t:t||'outro'})});
 return P;
}
/* proteções da atualização: o que está fechado no projeto atual não pode mudar pela planilha */
function impConflitos(R,P0){
 const er=[],L=R.T.lancamentos,byId=Object.fromEntries(L.map(r=>[vTxt(r.id),r])),tv=Object.keys(P0.trava||{});
 P0.lanc.filter(l=>l.st==='aprovado'||travadoP(P0,l.data.slice(0,7))).forEach(l=>{const r=byId[l.id],fecha=l.st==='aprovado'?'aprovado':'de mês travado';
  if(!r){er.push({t:'lancamentos',l:'',m:'O lançamento '+fecha+' '+l.id+' não está na planilha. Lançamentos fechados não podem ser removidos.'});return}
  const dif=[];if(vData(r.data)!==l.data)dif.push('data');if(Math.abs(vNum(r.valor)-l.valor)>0.004)dif.push('valor');if(vTxt(r.centro_id)!==l.i)dif.push('centro de custo');if(vTxt(r.situacao)!==l.st)dif.push('situação');
  if(dif.length)er.push({t:'lancamentos',l:r._l,m:'O lançamento '+fecha+' '+l.id+' foi alterado ('+dif.join(', ')+'). Lançamentos fechados não podem mudar por planilha.'})});
 L.forEach(r=>{const id=vTxt(r.id),m=vData(r.data).slice(0,7);if(!P0.lanc.some(l=>l.id===id)&&travadoP(P0,m))er.push({t:'lancamentos',l:r._l,m:'Lançamento novo '+id+' em mês travado ('+mesNome(m)+').'})});
 tv.forEach(m=>{if(!R.T.meses_travados.some(r=>vMes(r.mes)===m))er.push({t:'meses_travados',l:'',m:'O mês '+mesNome(m)+' está travado no projeto e não pode ser destravado por planilha.'})});
 return er;
}
const travadoP=(P,m)=>!!(P.trava&&P.trava[m]);
function impDuplicados(R){
 const uid=R.ctl.projeto_chave,cods=R.T.codigos.map(r=>nrm(r.valor)).filter(Boolean),n=nrm(R.nome),d=[];
 PROJ.forEach(p=>{const mot=[];if(uid&&p.uid===uid)mot.push('mesma chave (o arquivo foi exportado deste projeto)');const pc=(p.codigos||[]).filter(c=>c.v&&cods.includes(nrm(c.v))).map(c=>c.v);if(pc.length)mot.push('mesmo código ('+pc.join(', ')+')');if(nrm(p.nome)===n)mot.push('mesmo nome');if(mot.length)d.push({p,mot,uid:uid&&p.uid===uid})});
 return d;
}

/* ===== telas ===== */
let IMP=null;
function impForm(){
 if(!has('proj_importar'))return;IMP=null;
 const bk=IMPBK.slice().reverse().filter(b=>PROJ.includes(b.ref));
 modal('Importar projeto do Excel','<p style="margin-top:0">Use uma planilha exportada pelo sistema (layout '+LAYOUT+' v'+LAYOUT_V+'). Primeiro o arquivo é lido e conferido, <b>sem gravar nada</b>; depois você vê a prévia e decide.</p>'+
  '<label class="f" for="impf">Arquivo .xlsx</label><div class="row"><input type="file" id="impf" accept=".xlsx" style="flex:1;min-width:200px"><button class="btn p" data-a="imp-ler">Ler e conferir</button></div><div id="impr" style="margin-top:10px"></div>'+
  (bk.length?'<details style="margin-top:12px"><summary class="small">Cópias de segurança de atualizações anteriores ('+bk.length+')</summary><div class="tw"><table><tbody>'+bk.map(b=>'<tr><td>'+esc(b.ref.nome)+'<div class="small muted">'+fd(b.q)+' · '+esc(b.quem)+' · '+esc(b.arquivo)+'</div></td><td><button class="btn sm" data-a="imp-restaurar" data-id="'+IMPBK.indexOf(b)+'">Restaurar esta cópia</button></td></tr>').join('')+'</tbody></table></div></details>':''),
  '<button class="btn" data-a="fechar">Fechar</button>');
}
function impPrevia(){
 const R=IMP,el=$('#impr');
 const lst=(a,c)=>'<ul class="small" style="margin:4px 0 0;padding-left:18px">'+a.slice(0,25).map(x=>'<li><b>'+esc(x.t)+'</b>'+(x.l?' · linha '+x.l:'')+': '+esc(x.m)+'</li>').join('')+(a.length>25?'<li>… e mais '+(a.length-25)+'</li>':'')+'</ul>';
 if(R.er.length){el.innerHTML='<div class="alert bad"><b>'+R.er.length+' problema(s) impedem a importação.</b> Nada foi gravado. Corrija a planilha e leia de novo.'+lst(R.er)+'</div>'+(R.av.length?'<div class="alert warn">Avisos:'+lst(R.av)+'</div>':'');return}
 const dup=impDuplicados(R),mesma=dup.find(d=>d.uid),podeAt=mesma&&mesma.p.ativo!==false,nomeN=PROJ.some(p=>nrm(p.nome)===nrm(R.nome))?R.nome+' (importado '+fd(HOJE)+')':R.nome;
 el.innerHTML='<div class="alert ok">Arquivo conferido: <b>'+esc(R.nome)+'</b>. Nada foi gravado ainda.</div>'+(R.av.length?'<div class="alert warn">Avisos:'+lst(R.av)+'</div>':'')+
  '<details><summary class="small">O que a planilha contém</summary><div class="small" style="columns:2;margin-top:4px">'+R.resumo.map(x=>esc(x[0])+': <b>'+x[1]+'</b>').join('<br>')+'</div></details>'+
  (dup.length?'<div class="alert warn" style="margin-top:8px"><b>Já existe projeto parecido:</b><ul class="small" style="margin:4px 0 0;padding-left:18px">'+dup.map(d=>'<li>'+esc(d.p.nome)+' — '+d.mot.join('; ')+'</li>').join('')+'</ul></div>':'')+
  '<h3 style="margin-top:12px">Como importar</h3>'+
  '<label class="chk"><input type="radio" name="impm" value="novo" checked> <span><b>Criar um projeto novo</b> a partir da planilha (o projeto existente não é tocado)</span></label>'+
  '<div id="impnovo" style="margin-left:24px"><label class="f" for="impn">Nome do novo projeto</label><input id="impn" value="'+esc(nomeN)+'">'+(dup.length?'<label class="chk"><input type="checkbox" id="impc"> Entendo que já existe projeto parecido e quero criar outro mesmo assim</label>':'')+'</div>'+
  (mesma?'<label class="chk" style="margin-top:8px"><input type="radio" name="impm" value="atualizar"'+(podeAt?'':' disabled')+'> <span><b>Atualizar o projeto de origem</b> “'+esc(mesma.p.nome)+'”'+(podeAt?'':' (projeto encerrado: não pode ser atualizado)')+'</span></label>'+
   '<div id="impat" style="margin-left:24px;display:none"><div class="alert info small" style="margin:4px 0">Antes de aplicar, uma <b>cópia de segurança</b> do projeto atual é guardada (pode ser restaurada aqui). Nada fechado muda: lançamentos aprovados, meses travados e o histórico ficam como estão; as áreas que a planilha não traz (atendidos, calendário, auditoria, documentos…) são mantidas. O projeto ganha uma nova versão.</div>'+
   '<label class="f" for="impmot">Motivo da atualização *</label><input id="impmot" placeholder="Ex.: ajuste do orçamento enviado pelo parceiro"><label class="f" for="impconf">Para confirmar, digite o nome do projeto: <b>'+esc(mesma.p.nome)+'</b></label><input id="impconf" autocomplete="off"></div>':'')+
  '<div id="le"></div><div class="row" style="margin-top:10px"><span class="sp"></span><button class="btn p" data-a="imp-aplicar">Importar</button></div>';
}
function impAplicar(){
 const R=IMP;if(!R||R.er.length)return;const modo=(document.querySelector('[name=impm]:checked')||{}).value,er=[];
 if(modo==='novo'){
  const n=$('#impn').value.trim();if(!n)er.push('Informe o nome do novo projeto.');if($('#impc')&&!$('#impc').checked)er.push('Confirme que quer criar outro projeto mesmo existindo um parecido.');
  if(er.length){$('#le').innerHTML=errs(er);return}
  const P=impMontar(R);P.nome=n;P.id='P'+(PROJ.length+1);while(PROJ.some(p=>p.id===P.id))P.id='P'+(+P.id.slice(1)+1);P.uid=novoUid();P.ativo=true;P.ver=1;P.vers=[{v:1,q:HOJE,quem:who(),desc:'Projeto criado por importação de planilha'}];
  P.log=[{q:HOJE,quem:who(),tipo:'Planilha',txt:'Projeto criado a partir da planilha '+R.arquivo+(R.ctl.projeto_id?' (exportada do projeto '+R.ctl.projeto_id+')':''),ant:'',dep:''}];
  PROJ.push(P);D=P;S.view='proj';S.tab='resumo';fechar();toast('Projeto “'+n+'” criado a partir da planilha.');render();return}
 if(modo==='atualizar'){
  const alvo=PROJ.find(p=>p.uid===R.ctl.projeto_chave),mot=$('#impmot').value.trim();
  if(!alvo){er.push('O projeto de origem não existe mais.')}else{if(!mot)er.push('Informe o motivo da atualização.');if($('#impconf').value.trim()!==alvo.nome)er.push('Digite exatamente o nome do projeto para confirmar.')}
  if(!er.length){impConflitos(R,alvo).forEach(c=>er.push((c.t?c.t+(c.l?' · linha '+c.l:'')+': ':'')+c.m))}
  if(er.length){$('#le').innerHTML=errs(er.slice(0,15));return}
  IMPBK.push({ref:alvo,q:HOJE,quem:who(),arquivo:R.arquivo,copia:JSON.parse(JSON.stringify(alvo))});
  const ant={c:alvo.verbas.reduce((a,v)=>a+v.itens.length,0),l:alvo.lanc.length};
  impMontar(R,alvo);alvo.ver++;alvo.vers.push({v:alvo.ver,q:HOJE,quem:who(),desc:'Atualizado por planilha: '+mot});
  alvo.log.push({q:HOJE,quem:who(),tipo:'Planilha',txt:'v'+alvo.ver+': projeto atualizado pela planilha '+R.arquivo+' — '+mot+' (cópia de segurança guardada)',ant:ant.c+' centros de custo, '+ant.l+' lançamentos',dep:alvo.verbas.reduce((a,v)=>a+v.itens.length,0)+' centros de custo, '+alvo.lanc.length+' lançamentos'});
  D=alvo;S.view='proj';S.tab='resumo';fechar();toast('Projeto atualizado (v'+alvo.ver+'). Cópia de segurança guardada.');render();return}
 $('#le').innerHTML=errs(['Escolha como importar.']);
}

const PLAN_ACT={
 'exportar':()=>exportarProjeto(),
 'importar':()=>impForm(),
 'imp-ler':async()=>{const f=$('#impf').files[0];if(!f){$('#impr').innerHTML=errs(['Escolha o arquivo .xlsx.']);return}
  if(!/\.xlsx$/i.test(f.name)){$('#impr').innerHTML=errs(['Use um arquivo .xlsx (Excel).']);return}
  if(f.size>20*1024*1024){$('#impr').innerHTML=errs(['Arquivo maior que 20 MB.']);return}
  $('#impr').innerHTML='<div class="small muted">Lendo…</div>';
  try{const wb=await xlsxLer(await f.arrayBuffer());IMP=impValidar(wb,f.name)}catch(e){IMP=null;$('#impr').innerHTML=errs(['Não foi possível ler o arquivo: '+e.message+'.']);return}
  impPrevia()},
 'imp-aplicar':()=>impAplicar(),
 'imp-restaurar':id=>{const b=IMPBK[+id];if(!b)return;const atual=JSON.parse(JSON.stringify(b.ref));Object.keys(b.ref).forEach(k=>delete b.ref[k]);Object.assign(b.ref,JSON.parse(JSON.stringify(b.copia)));
  b.ref.ver=Math.max(b.ref.ver,atual.ver)+1;b.ref.vers=atual.vers.concat([{v:b.ref.ver,q:HOJE,quem:who(),desc:'Restaurada a cópia de segurança de '+fd(b.q)+' (anterior à planilha '+b.arquivo+')'}]);
  b.ref.log=atual.log.concat([{q:HOJE,quem:who(),tipo:'Planilha',txt:'Restaurada a cópia de segurança anterior à planilha '+b.arquivo,ant:'',dep:''}]);
  D=b.ref;S.view='proj';S.tab='resumo';fechar();toast('Cópia de segurança restaurada (v'+b.ref.ver+').');render()}
};
document.addEventListener('change',e=>{if(e.target.name==='impm'){const at=e.target.value==='atualizar';if($('#impat'))$('#impat').style.display=at?'':'none';if($('#impnovo'))$('#impnovo').style.display=at?'none':''}});
