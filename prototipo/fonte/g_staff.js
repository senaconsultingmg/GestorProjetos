/* ===== Equipe (staff) ligada ao orçamento =====
   O cargo nasce como ITEM DE MÃO DE OBRA no orçamento (item.mo), com rubrica, tipo de contrato, carga horária e a lista
   de componentes (salário, encargos, benefícios, documentos). Cada componente diz se é prestado mensalmente, qual
   documento deve ser anexado e se ele é obrigatório. As pessoas ocupam as vagas do item; a prestação mensal por pessoa
   (situação, valores, documentos, salário líquido, outros ganhos, encargos e despesas) gera um lançamento no item com
   o SALÁRIO LÍQUIDO (l.orig={pid,m}), que segue o fluxo normal de análise. */
const SIT={trab:['Trabalhando','ok'],ferias:['Férias','info'],afast:['Afastado (atestado)','warn'],inss:['Afastado pelo INSS','bad'],lic:['Licença (maternidade, paternidade etc.)','warn'],outro:['Outra situação','']};
const SITDOC={ferias:'aviso / recibo de férias',afast:'atestado médico',inss:'comunicação do INSS',lic:'documento da licença',outro:'documento que comprova'};
const VINC=['CLT','Diarista','PJ','Autônomo (RPA)','Bolsista','Estagiário','Outro'];
const CTIPO={sal:'Salário',enc:'Encargo',ben:'Benefício',doc:'Documento',res:'Rescisão'};
const APLICA={todos:'Todos os contratos',clt:'CLT',outros:'Demais contratos (PJ, autônomo, bolsa…)'};
const resRow=c=>'<tr class="rrow" data-id="'+c.id+'"><td><input class="rn" list="docl" value="'+esc(c.nome||'')+'" placeholder="Escolha do catálogo ou digite" style="min-width:260px"><div class="mnv small"></div></td><td style="text-align:center"><input type="checkbox" class="rob"'+(c.obrig?' checked':'')+' aria-label="Obrigatório"></td><td><button class="crumb" data-a="mo-res-rm" aria-label="Remover">×</button></td></tr>';
const PDOCT=['Documento de identidade / CPF','Comprovante de endereço','Comprovante de escolaridade','Contrato / CTPS','Certificados e registros profissionais','Outro'];
const STM={aberta:['Em preparação',''],em_analise:['Em análise','warn'],aprovada:['Aprovada','ok'],devolvida:['Devolvida','bad']};
const MODOCS=()=>[{k:'hol',nome:'Comprovantes da equipe (tela Equipe)',obrig:true}];
const moRaw=id=>{for(const v of D.verbas){const i=v.itens.find(x=>x.id===id);if(i)return i}return null};
const moItens=()=>itens().filter(i=>i.mo);
const salDe=x=>((x.comp||[]).find(c=>c.tipo==='sal')||{valor:0}).valor;
const compVal=(c,sal)=>c.tipo==='doc'?0:c.pct?Math.round(sal*c.valor)/100:c.valor;
const custoUnit=x=>{const s=salDe(x);return sum((x.comp||[]).map(c=>compVal(c,s)))};
const custoG=(x,t)=>{const s=salDe(x);return sum((x.comp||[]).filter(c=>c.tipo===t).map(c=>compVal(c,s)))};
const chTxt=x=>[x.hd?x.hd+' h/dia':'',x.hs?x.hs+' h/semana':'',x.hm?x.hm+' h/mês':''].filter(Boolean).join(' · ');
const stAtivaHoje=p=>!p.deslig||p.deslig>HOJE;
const stAtiva=(p,m)=>p.adm.slice(0,7)<=m&&(!p.deslig||p.deslig.slice(0,7)>=m);
const stOcupI=(iid,ign)=>D.equipe.filter(p=>p.item===iid&&stAtivaHoje(p)&&p.id!==ign).length;
const stMax=()=>sum(moItens().map(i=>i.mo.qtd));
const stOcup=()=>D.equipe.filter(stAtivaHoje).length;
const stMv=v=>veTotal()?brl(v):MK;
const moDe=p=>(itemDe(p.item)||{mo:{comp:[]}}).mo;
const prestVal=p=>moDe(p).comp.filter(c=>c.prest&&c.tipo!=='doc');
const prestDoc=p=>moDe(p).comp.filter(c=>c.prest&&c.doc);
const stReg=(pid,m)=>(D.staffPC&&D.staffPC[m+'|'+pid])||{sit:'trab',data:'',val:{},arq:[],liq:'',outros:'',encT:'',obs:''};
const stLanc=(pid,m)=>D.lanc.find(l=>l.orig&&!l.orig.resc&&l.orig.pid===pid&&l.orig.m===m);
const stRescL=pid=>D.lanc.find(l=>l.orig&&l.orig.resc&&l.orig.pid===pid);
const nidL=()=>'L'+(Math.max(0,...D.lanc.map(l=>parseInt(l.id.slice(1),10)||0))+1);
const stMeses=()=>{if(!D.exIni)return[];const a=D.exIni.slice(0,7),h=HOJE.slice(0,7),f=D.exFim?D.exFim.slice(0,7):h;return mesesDe(a,h<f?h:f)};
const stMesSel=()=>{const ms=stMeses();return ms.includes(S.mes)?S.mes:(ms.slice(-1)[0]||S.mes)};
const temNum=v=>v!==''&&v!=null&&!isNaN(parseFloat(v));
function stSitOk(r){return r.sit==='trab'||!!(r.sitIni&&r.sitFim&&r.arq.some(a=>a.t==='sit')&&(r.sit!=='outro'||r.sitMot))}
function stFaltas(p,m,r){
 r=r||stReg(p.id,m);const f=[];
 if(!stSitOk(r))f.push('situação no mês');
 if(!r.data)f.push('data do pagamento');
 prestVal(p).forEach(c=>{const x=r.val[c.id]||{};if(!x.nd&&!(x.v>0))f.push('valor de '+c.nome)});
 prestDoc(p).forEach(c=>{const x=r.val[c.id]||{};if(c.obrig&&!x.nd&&!r.arq.some(a=>a.t===c.id))f.push(c.doc)});
 if(!(parseFloat(r.liq)>0))f.push('salário líquido');if(!temNum(r.outros))f.push('total de outros ganhos');if(!temNum(r.encT))f.push('total de encargos e despesas');
 return f;
}
const stFull=(p,m)=>!stFaltas(p,m).length;
const docsOk=(p,r)=>{const ob=prestDoc(p).filter(c=>c.obrig&&!(r.val[c.id]||{}).nd);return[ob.filter(c=>r.arq.some(a=>a.t===c.id)).length,ob.length]};
const stPode=(p,m)=>{const l=stLanc(p.id,m);return has('staff_prest')&&!trancado()&&!travado(m)&&(!l||l.st==='rascunho'||l.st==='devolvido')};
const stEnvPode=(p,m)=>{const l=stLanc(p.id,m);return !!(l&&l.st==='rascunho'&&stFull(p,m)&&has('staff_prest')&&!trancado()&&!travado(m))};
const stRecPode=(l,m)=>!!(l&&l.st==='lancado'&&has('staff_prest')&&!trancado()&&!travado(m));
const stReabPode=(l,m)=>!!(l&&l.st==='aprovado'&&has('staff_analisa')&&!trancado()&&!travado(m));
/* recolher (em análise → rascunho) ou reabrir (aprovado → devolvido) para correção, sempre com motivo */
function stRecForm(pid,m,k){
 const p=pid?D.equipe.find(x=>x.id===pid):null,rec=k==='rec';
 M={rm:{m}};
 modal((rec?'Recolher para correção':'Reabrir para correção')+(p?' — '+p.nome:' — equipe de '+mesNome(m)),'<p style="margin-top:0">'+(rec?'A prestação '+(p?'de <b>'+esc(p.nome)+'</b>':'de todas as pessoas em análise')+' em '+mesNome(m)+' sai da análise e volta a <b>rascunho</b>. O lançamento deixa de contar como “em análise” no orçamento até ser enviado de novo.':'A prestação aprovada de <b>'+esc(p.nome)+'</b> em '+mesNome(m)+' volta como <b>devolvida</b> para quem presta contas corrigir. O valor sai do realizado aprovado até nova aprovação.')+'</p><p class="small muted">Use para corrigir cargo, rubrica, valores ou anexos. Depois de corrigir, '+(rec?'salve a prestação e envie a equipe do mês de novo.':'quem presta contas salva e o lançamento volta para análise.')+' Fica registrado no histórico do lançamento e do projeto.</p><label class="f" for="srm">Motivo *</label><textarea id="srm" rows="2" placeholder="Ex.: pessoa cadastrada no cargo errado"></textarea><div id="le"></div>',
  '<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="stp-recolher-ok" data-id="'+(pid||'')+'" data-k="'+k+'">'+(rec?'Recolher':'Reabrir')+'</button>');
}
/* ao trocar a pessoa de cargo, a prestação em aberto acompanha: valores e anexos são levados pelo nome do componente */
function stRemap(p,oldIt,newIt,m){
 const r=D.staffPC&&D.staffPC[m+'|'+p.id];if(!r||!oldIt||!oldIt.mo)return;
 const mp={};oldIt.mo.comp.forEach(c=>{const n=newIt.mo.comp.find(x=>x.id===c.id&&c.tipo==='sal'||x.tipo===c.tipo&&nrm(x.nome)===nrm(c.nome)||(c.doc&&x.doc&&nrm(x.doc)===nrm(c.doc)));if(n)mp[c.id]=n.id});
 const v={};Object.keys(r.val||{}).forEach(k=>{if(mp[k])v[mp[k]]=r.val[k]});r.val=v;
 r.arq.forEach(a=>{if(a.t!=='sit'&&a.t!=='outro')a.t=mp[a.t]||'outro'});
}
/* situação de cada pessoa no ciclo do mês */
const CICLO=[['sem','Sem prestação','#c9d2dc'],['pre','Em preenchimento','#d99a00'],['pro','Pronta para enviar','#7aa7d6'],['env','Enviada (em análise)','#004791'],['dev','Devolvida','#c0392b'],['apr','Aprovada','#2e9e57']];
function stCat(p,m){const l=stLanc(p.id,m);if(l&&l.st==='aprovado')return'apr';if(l&&l.st==='lancado')return'env';if(l&&l.st==='devolvido')return'dev';if(!l&&!(D.staffPC&&D.staffPC[m+'|'+p.id]))return'sem';return stFull(p,m)?'pro':'pre'}
function stCicloHtml(m){
 const ps=D.equipe.filter(p=>stAtiva(p,m)),n=ps.length,c={};CICLO.forEach(x=>c[x[0]]=0);ps.forEach(p=>c[stCat(p,m)]++);
 if(!n)return'<div class="small muted">Nenhuma pessoa ativa no mês.</div>';
 return'<div class="ciclo" aria-label="Ciclo da prestação do mês"><div class="row" style="justify-content:space-between;margin-bottom:4px"><b class="small">Ciclo de '+mesNome(m)+': '+n+' pessoa(s)</b><span class="small muted">'+c.apr+' de '+n+' aprovada(s)</span></div><div class="cbar">'+CICLO.filter(x=>c[x[0]]).map(x=>'<i style="width:'+(c[x[0]]*100/n)+'%;background:'+x[2]+'" title="'+x[1]+': '+c[x[0]]+'"></i>').join('')+'</div><div class="cleg">'+CICLO.map(x=>'<span class="small'+(c[x[0]]?'':' muted')+'" data-ciclo="'+x[0]+'"><i style="background:'+x[2]+'"></i>'+x[1]+' <b>'+c[x[0]]+'</b></span>').join('')+'</div></div>';
}
function stMesSt(m){const ls=D.equipe.filter(p=>stAtiva(p,m)).map(p=>stLanc(p.id,m));if(ls.some(l=>l&&l.st==='devolvido'))return'devolvida';if(!ls.length||ls.some(l=>!l||l.st==='rascunho'))return'aberta';if(ls.every(l=>l.st==='aprovado'))return'aprovada';return'em_analise'}
function stNomeIt(p,k){if(k==='sit')return'Situação no mês';if(k==='outro')return'Outro documento';const c=moDe(p).comp.find(x=>x.id===k);return c?c.doc||c.nome:k}

/* gera ou atualiza o lançamento: o valor levado ao orçamento é o salário líquido */
function stSync(p,m,novoSt,acao,txt){
 const r=stReg(p.id,m),it=itemDe(p.item);if(!it)return null;
 let l=stLanc(p.id,m);const fim=new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
 if(!l){l={id:nidL(),hist:[],st:'rascunho',orig:{pid:p.id,m},tipo:'folha',forn:'',cot:null};D.lanc.push(l)}
 Object.assign(l,{v:it.vid,i:it.id,data:r.data&&r.data.slice(0,7)===m?r.data:fim,desc:'Equipe · '+p.nome+' ('+it.mo.cargo+') · '+mesNome(m)+' · salário líquido',valor:Math.round((parseFloat(r.liq)||0)*100)/100,conta:contaDe(it,verbaDe(it.vid)),cc:ccDe(it,verbaDe(it.vid)),docs:{hol:r.arq.length?1:0},arq:r.arq.map(a=>a.n),arqT:Object.fromEntries(r.arq.map(a=>[a.n,a.t])),eq:{outros:parseFloat(r.outros)||0,encT:parseFloat(r.encT)||0}});
 if(novoSt&&novoSt!==l.st)l.st=novoSt;
 if(acao)lg(l,acao,txt);
 return l;
}

/* ---------- tela Equipe: mês → cargos → pessoas ---------- */
function vStaff(){
 const m=stMesSel(),ms=stMeses(),ger=has('staff_gerir')&&!trancado(),mx=stMax(),oc=stOcup(),its=moItens(),sm=stMesSt(m);
 const ativos=D.equipe.filter(p=>stAtiva(p,m)),afast=ativos.filter(p=>stReg(p.id,m).sit!=='trab').length;
 const prevMes=sum(its.map(i=>mOrc(i,m))),liq=sum(ativos.map(p=>{const l=stLanc(p.id,m);return l&&l.st!=='rascunho'?l.valor:0}));
 const kpi=(l,v,c)=>'<div class="card kpi" style="margin:0"><div class="l">'+l+'</div><div class="v"'+(c?' style="color:'+c+'"':'')+'>'+v+'</div></div>';
 const cab='<div class="card"><div class="row"><h2 style="margin:0">Prestação de contas da equipe</h2><span class="sp"></span><label class="small" for="mes">Mês</label><select id="mes" data-a="mes" style="width:auto">'+ms.map(x=>'<option value="'+x+'"'+(x===m?' selected':'')+'>'+mesNome(x)+'</option>').join('')+'</select>'+pill(STM[sm][0],STM[sm][1])+(travado(m)?pill('🔒 Mês travado'):'')+'</div>'+stCicloHtml(m)+'<p class="muted small" style="margin-bottom:0">Os cargos vêm dos centros de custo de <b>mão de obra</b> do orçamento. Para cada pessoa, informe a situação no mês, os valores e documentos programados no centro de custo, a data do pagamento e, ao fim, o salário líquido, os outros ganhos e os encargos e despesas. <b>O salário líquido de cada pessoa é levado ao orçamento</b>, no centro de custo do cargo.</p></div>';
 const topo='<div class="grid g4" style="margin-bottom:12px">'+kpi('Vagas ocupadas',oc+' / '+mx,oc>mx?'var(--bad)':'')+kpi('Afastados em '+mCurto(m),afast,afast?'var(--warn)':'')+kpi('Previsto no orçamento',stMv(prevMes))+kpi('Líquido enviado ao orçamento',stMv(liq))+'</div>';
 const cargos=its.length?its.map(i=>{const x=i.mo,pes=D.equipe.filter(p=>p.item===i.id),o=stOcupI(i.id),pm=pes.filter(p=>stAtiva(p,m));
  const lin=pm.map(p=>{const r=stReg(p.id,m),l=stLanc(p.id,m),f=stFaltas(p,m),dk=docsOk(p,r);return'<tr><td><b>'+esc(p.nome)+'</b><div class="small muted">desde '+fd(p.adm)+(p.deslig?' · até '+fd(p.deslig):'')+'</div></td><td>'+pill(SIT[r.sit][0].split(' (')[0],SIT[r.sit][1])+(r.sit!=='trab'&&r.sitIni?'<div class="small muted">'+fd(r.sitIni)+' a '+fd(r.sitFim)+'</div>':'')+'</td><td class="small">'+(dk[1]?(dk[0]===dk[1]?'<span class="ok">✓</span>':'<span class="bad">'+dk[0]+'/'+dk[1]+'</span>')+' obrigatórios':'<span class="muted">—</span>')+'<div>'+(f.length?'<span style="color:var(--warn)" title="Falta: '+esc(f.join(', '))+'">falta '+f.length+' pendência(s)</span>':'<span class="ok">✓ completo</span>')+'</div></td><td class="n">'+(parseFloat(r.liq)>0?stMv(parseFloat(r.liq)):'<span class="muted">—</span>')+'</td><td style="white-space:nowrap">'+(l?'<b>'+l.id+'</b> '+pill(ST[l.st][0],ST[l.st][1]):'<span class="muted small">não gerado</span>')+'</td><td><div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end;min-width:150px"><button class="btn sm" data-a="stp-abrir" data-id="'+p.id+'">'+(stPode(p,m)?'Prestar contas':has('staff_analisa')&&l&&l.st==='lancado'?'Analisar':'Ver')+'</button>'+(stEnvPode(p,m)?' <button class="btn sm p" data-a="st-enviar-um" data-id="'+p.id+'">Enviar</button>':'')+(ger?' <button class="btn sm" data-a="st-edit" data-id="'+p.id+'" title="Cadastro da pessoa">✎</button>':'')+(ger&&!p.deslig?' <button class="btn sm" data-a="st-desligar" data-id="'+p.id+'">Desligar</button>':'')+'</div></td></tr>'}).join('');
  const docs=x.comp.filter(c=>c.prest&&c.doc);
  return'<div class="card"><div class="row"><h2 style="margin:0">'+esc(x.cargo)+'</h2>'+pill(esc(x.regime))+pill(o+' de '+x.qtd+' vaga(s)',o>=x.qtd?'ok':'warn')+pill('Rubrica '+esc((itens().find(y=>y.id===i.id)||{}).vnome||''),'info')+'<span class="sp"></span>'+(ger&&o<x.qtd?'<button class="btn sm p" data-a="st-nova" data-id="'+i.id+'">+ Pessoa</button>':'')+(has('ver_orc')?'<button class="btn sm" data-a="tab" data-id="orc">Ver no orçamento</button>':'')+'</div>'+
  '<div class="small muted" style="margin-top:2px">Orçamento: '+esc(i.vnome.replace('Rubrica ',''))+' › '+esc(i.nome)+(chTxt(x)?' · '+chTxt(x):'')+' · previsto por pessoa '+stMv(custoUnit(x))+' (salário '+stMv(salDe(x))+(custoG(x,'enc')?' + encargos '+stMv(custoG(x,'enc')):'')+(custoG(x,'ben')?' + benefícios '+stMv(custoG(x,'ben')):'')+')</div>'+
  (docs.length?'<div class="small" style="margin-top:4px"><span class="muted">Documentos mensais:</span> '+docs.map(c=>'<span class="chip">📎 '+esc(c.doc)+' <small>'+(c.obrig?'obrigatório':'opcional')+'</small></span>').join('')+'</div>':'')+
  (x.func?'<div class="small" style="margin-top:2px"><span class="muted">Funções:</span> '+esc(x.func)+'</div>':'')+
  '<div class="tw" style="margin-top:8px"><table><thead><tr><th>Pessoa</th><th>Situação</th><th>Documentos</th><th class="n">Salário líquido</th><th>Lançamento</th><th></th></tr></thead><tbody>'+(lin||'<tr><td colspan="6" class="muted">Nenhuma pessoa ativa neste cargo em '+mesNome(m)+'.</td></tr>')+'</tbody></table></div>'+
  (pes.filter(p=>!stAtiva(p,m)).length?'<div class="small muted" style="margin-top:4px">Fora deste mês: '+pes.filter(p=>!stAtiva(p,m)).map(p=>esc(p.nome)+(ger?' <button class="crumb" data-a="st-edit" data-id="'+p.id+'">editar</button>':'')).join(', ')+'</div>':'')+'</div>'}).join(''):'<div class="alert warn">Nenhum cargo de equipe. Os cargos são criados no <b>Orçamento</b>, como centro de custo do tipo <b>mão de obra</b>.</div>';
 const prontos=ativos.length>0&&ativos.every(p=>stFull(p,m)),aEnviar=ativos.filter(p=>{const l=stLanc(p.id,m);return l&&l.st==='rascunho'}),emAn=ativos.filter(p=>{const l=stLanc(p.id,m);return l&&l.st==='lancado'});
 let acao='';
 const prontas=aEnviar.filter(p=>stFull(p,m));
 if(has('staff_prest')&&!travado(m)&&aEnviar.length)acao+='<button class="btn p" data-a="st-enviar"'+(prontas.length?'':' disabled')+'>Enviar as prontas ao analista ('+prontas.length+')</button>'+(prontas.length<aEnviar.length?'<span class="small muted">'+(aEnviar.length-prontas.length)+' ainda incompleta(s): ficam em preenchimento. Também é possível enviar uma por uma.</span>':'');
 if(has('staff_prest')&&!travado(m)&&!trancado()&&emAn.length)acao+='<button class="btn" data-a="st-recolher">Recolher envio para correção</button>';
 if(has('staff_analisa')&&emAn.length)acao+='<button class="btn p" data-a="st-aprovar-todos">Aprovar todas em análise ('+emAn.length+')</button><span class="small muted">Para devolver uma pessoa, abra-a em “Analisar”.</span>';
 if(!acao)acao='<span class="small muted">'+(sm==='aprovada'?'Prestação da equipe aprovada.':sm==='em_analise'?'Prestação em análise pelo analista.':'Preencha a prestação de cada pessoa.')+'</span>';
 return cab+topo+cargos+'<div class="card row">'+acao+'</div>'+vDesligados();
}

/* ---------- cadastro: resumo dos cargos ---------- */
function stCadHtml(){
 const its=moItens();
 return'<h3 style="margin-top:12px">Equipe (staff)</h3>'+(its.length?'<div class="tw"><table><thead><tr><th>Cargo</th><th>Rubrica</th><th class="n">Vagas</th><th>Contrato</th><th>Carga horária</th><th class="n">Custo / pessoa</th></tr></thead><tbody>'+its.map(i=>'<tr><td><b>'+esc(i.mo.cargo)+'</b><div class="small muted">'+esc(i.nome)+'</div></td><td>'+esc(i.vnome)+'</td><td class="n">'+stOcupI(i.id)+' / '+i.mo.qtd+'</td><td>'+esc(i.mo.regime)+'</td><td class="small">'+(chTxt(i.mo)||'—')+'</td><td class="n">'+stMv(custoUnit(i.mo))+'</td></tr>').join('')+'<tr><td><b>Total</b></td><td></td><td class="n"><b>'+stOcup()+' / '+stMax()+'</b></td><td colspan="3"></td></tr></tbody></table></div>':'<span class="muted small">Nenhum cargo.</span>')+'<p class="small muted" style="margin:4px 0 0">Os cargos são centros de custo do tipo <b>mão de obra</b> no Orçamento: lá se definem rubrica, quantidade, contrato, carga horária, salário, encargos, benefícios e os documentos da prestação mensal.</p>';
}

/* ---------- formulário do item do orçamento: rubrica e mão de obra ---------- */
function moRow(c){
 const sal=c.tipo==='sal',doc=c.tipo==='doc';
 return'<tr class="mrow" data-id="'+c.id+'"><td>'+(sal?'<b>Salário</b><input type="hidden" class="mt" value="sal">':'<select class="mt" style="min-width:110px">'+['enc','ben','doc'].map(t=>'<option value="'+t+'"'+(t===c.tipo?' selected':'')+'>'+CTIPO[t]+'</option>').join('')+'</select>')+'</td>'+
 '<td>'+(sal?'<input type="hidden" class="mn" value="Salário">':'<input class="mn" value="'+esc(c.nome||'')+'" placeholder="'+(doc?'Ex.: Folha de ponto':'Ex.: FGTS / Vale-transporte')+'" style="min-width:140px">')+'<div class="mnv small"></div></td>'+
 '<td style="white-space:nowrap"><input class="mv" type="number" min="0" step="0.01" value="'+(c.valor!==''&&c.valor!=null&&!doc?c.valor:'')+'" style="width:95px'+(doc?';display:none':'')+'"> <label class="small mpw" style="'+(c.tipo==='enc'?'':'display:none')+'"><input type="checkbox" class="mp"'+(c.pct?' checked':'')+'> %</label></td>'+
 '<td style="text-align:center"><input type="checkbox" class="mpr"'+(c.prest||sal||doc?' checked':'')+(sal||doc?' disabled':'')+' title="Prestar contas mensalmente"></td>'+
 '<td><input class="md" list="docl" value="'+esc(doc?'':(c.doc||''))+'" placeholder="Ex.: Holerite / guia" style="min-width:150px'+(doc?';display:none':'')+'"></td>'+
 '<td style="text-align:center"><input type="checkbox" class="mob"'+(c.obrig?' checked':'')+'></td>'+
 '<td>'+(sal?'':'<button class="crumb" data-a="mo-rm" aria-label="Remover">×</button>')+'</td></tr>';
}
function moCampos(it){
 const x=it&&it.mo||{cargo:'',qtd:1,regime:'CLT',hd:'',hs:'',hm:'',comp:[{id:'sal',tipo:'sal',nome:'Salário',valor:'',prest:true,doc:'Holerite / recibo de pagamento',obrig:true}],func:'',acoes:[],obs:''};
 return'<label class="chk" style="margin-top:8px"><input type="checkbox" id="imo"'+(it&&it.mo?' checked':'')+'> <span><b>Centro de custo de mão de obra (equipe / staff)</b> — o valor mensal é calculado pelo cargo; as pessoas e a prestação mensal ficam na aba Equipe.</span></label>'+
 '<div id="mow" style="display:none;border:1px solid var(--line);border-radius:10px;padding:4px 12px 10px;margin-top:4px">'+modCampo()+'<div class="row"><div style="flex:2;min-width:180px"><label class="f" for="mc">Cargo / função</label><input id="mc" value="'+esc(x.cargo)+'" placeholder="Ex.: Instrutor(a) de futebol"></div><div style="flex:1;min-width:80px"><label class="f" for="mq">Quantidade</label><input id="mq" type="number" min="1" step="1" value="'+x.qtd+'"></div><div style="flex:1;min-width:140px"><label class="f" for="mr">Tipo de contrato</label><select id="mr">'+VINC.map(v=>'<option'+(v===x.regime?' selected':'')+'>'+v+'</option>').join('')+'</select></div></div>'+
 '<div class="row"><div style="flex:1;min-width:110px"><label class="f" for="mhd">Carga horária diária (h)</label><input id="mhd" type="number" min="0" step="0.5" value="'+(x.hd||'')+'"></div><div style="flex:1;min-width:110px"><label class="f" for="mhs">Semanal (h)</label><input id="mhs" type="number" min="0" step="0.5" value="'+(x.hs||'')+'"></div><div style="flex:1;min-width:110px"><label class="f" for="mhm">Mensal (h)</label><input id="mhm" type="number" min="0" step="0.5" value="'+(x.hm||'')+'"></div></div>'+
 '<label class="f">Salário, encargos, benefícios e documentos da prestação mensal</label><div class="tw"><table style="font-size:13px"><thead><tr><th>Tipo</th><th>Nome</th><th>Valor mensal (R$ ou %)</th><th title="Prestar contas mensalmente">Presta contas?</th><th>Documento a anexar</th><th>Obrigatório</th><th></th></tr></thead><tbody id="mrows">'+x.comp.map(moRow).join('')+'</tbody></table></div><button class="btn sm" data-a="mo-add" style="margin-top:4px">+ Encargo, benefício ou documento</button><div class="small muted" style="margin-top:4px">Marque “Presta contas?” quando o valor precisa ser demonstrado todo mês e informe o documento que comprova. Use o tipo <b>Documento</b> para exigências sem valor (ex.: folha de ponto, relatório de atividades). Encargos podem ser % do salário. Os nomes e documentos vêm dos <b>catálogos da empresa</b>: escolha da lista'+(has('catalogo_edit')?' ou digite um novo, que entra no catálogo ao salvar':'')+'.</div>'+
 '<label class="f">Prestação de contas da rescisão <span class="muted small" style="font-weight:400">(só aparece se a pessoa for desligada)</span></label><div class="tw"><table style="font-size:13px"><thead><tr><th>Documento</th><th>Obrigatório</th><th></th></tr></thead><tbody id="mrres"'+(x.resc?' data-tocado="1"':'')+'>'+(x.resc||resPadrao(x.regime)).map(resRow).join('')+'</tbody></table></div><div class="row" style="margin-top:4px"><button class="btn sm" data-a="mo-res-add">+ Item de rescisão</button><button class="btn sm" data-a="mo-res-pad">Usar o padrão do catálogo para o contrato</button></div><div class="small muted" style="margin-top:4px">Vem do modelo de cargo ou da categoria <b>Rescisão</b> do catálogo, conforme o tipo de contrato. Acrescente ou retire o que este cargo exige (ex.: termos de rescisão de convênio médico, odontológico ou seguro).</div>'+
 '<label class="f" for="mfu">Funções / atribuições</label><textarea id="mfu" rows="2">'+esc(x.func)+'</textarea>'+
 '<label class="f">Ações do plano de trabalho que este cargo realiza</label><div>'+(D.acoes.map(a=>'<label class="chk" style="border:0;padding:2px 0"><input type="checkbox" class="mac" value="'+a.id+'"'+((x.acoes||[]).includes(a.id)?' checked':'')+'> '+esc(a.nome)+'</label>').join('')||'<span class="small muted">Nenhuma ação no plano.</span>')+'</div>'+
 '<label class="f" for="mobs">Observações</label><textarea id="mobs" rows="2" placeholder="Formação exigida, atribuições específicas…">'+esc(x.obs)+'</textarea><div id="mcalc" class="small" style="margin-top:6px"></div>'+modSalvarCampo()+'</div>';
}
function moLerRows(er){
 const o=[];document.querySelectorAll('#mrows .mrow').forEach((tr,ix)=>{const q=s=>tr.querySelector(s),t=q('.mt').value,doc=t==='doc',nm=q('.mn').value.trim(),v=parseFloat(q('.mv').value),pct=t==='enc'&&q('.mp').checked,prest=doc||t==='sal'||q('.mpr').checked,dc=doc?nm:q('.md').value.trim(),ob=q('.mob').checked;
  if(!nm)er.push('Informe o nome de cada encargo, benefício ou documento.');
  if(!doc&&!(v>0))er.push(t==='sal'?'Informe o salário.':'Informe o valor de “'+(nm||CTIPO[t])+'”.');
  if(ob&&!dc)er.push('“'+(nm||CTIPO[t])+'” está marcado como obrigatório: informe o documento a anexar.');
  if(ob&&!prest)er.push('“'+nm+'” está marcado como obrigatório: marque também “Presta contas?”.');
  const row={id:tr.dataset.id||('c'+Date.now()%100000+'_'+ix),tipo:t,nome:nm,valor:doc?0:(v||0),pct,prest,doc:dc,obrig:ob};catComp(row,er);o.push(row)});
 return o;
}
function resLer(er){
 const o=[],vis=new Set();document.querySelectorAll('#mrres .rrow').forEach((tr,i)=>{const n=tr.querySelector('.rn').value.trim();if(!n)return;const k=nrm(n);if(vis.has(k)){er.push('Item de rescisão repetido: “'+n+'”.');return}vis.add(k);
  const c={id:tr.dataset.id||('r'+Date.now()%100000+'_'+i),tipo:'res',nome:n,obrig:tr.querySelector('.rob').checked};catComp(c,er);o.push({id:c.id,nome:c.nome,obrig:c.obrig})});
 return o;
}
function resPreenche(lst){const tb=$('#mrres');if(!tb)return;tb.innerHTML=lst.map(resRow).join('');catMarca()}
function moCalc(){
 const on=$('#imo')&&$('#imo').checked;if(!$('#mow'))return false;
 $('#mow').style.display=on?'':'none';const cw=$('#icw');if(cw)cw.style.display=on?'none':'';
 $('#io').readOnly=!!on;$('#im').disabled=!!on;
 document.querySelectorAll('#mrows .mrow').forEach(tr=>{const t=tr.querySelector('.mt').value,doc=t==='doc';tr.querySelector('.mpw').style.display=t==='enc'?'':'none';tr.querySelector('.mv').style.display=doc?'none':'';tr.querySelector('.md').style.display=doc?'none':'';const pr=tr.querySelector('.mpr');if(doc||t==='sal'){pr.checked=true;pr.disabled=true}else pr.disabled=false});
 catMarca();
 if(!on)return false;
 $('#im').value='mensal';
 const er=[],x={comp:moLerRows(er)},q=parseInt($('#mq').value,10)||0,u=custoUnit(x);
 $('#io').value=q&&u?Math.round(q*u*100)/100:'';
 $('#mcalc').innerHTML='Por pessoa: <b>'+brl(u)+'</b> (salário '+brl(salDe(x))+' + encargos '+brl(custoG(x,'enc'))+' + benefícios '+brl(custoG(x,'ben'))+') × '+q+' = <b>'+brl(q*u)+' por mês</b>';
 return true;
}
function moLer(er,id){
 const c=$('#mc').value.trim(),q=parseInt($('#mq').value,10);
 if(!c)er.push('Informe o cargo / função do centro de custo de mão de obra.');if(!(q>=1))er.push('Informe a quantidade (1 ou mais).');
 if(id&&q<stOcupI(id))er.push('Há '+stOcupI(id)+' pessoa(s) ativa(s) neste cargo: registre desligamentos antes de reduzir a quantidade para '+q+'.');
 const comp=moLerRows(er),resc=resLer(er);
 return{resc,cargo:c,qtd:q,regime:$('#mr').value,hd:parseFloat($('#mhd').value)||'',hs:parseFloat($('#mhs').value)||'',hm:parseFloat($('#mhm').value)||'',comp,func:$('#mfu').value.trim(),acoes:[...document.querySelectorAll('.mac:checked')].map(x=>x.value),obs:$('#mobs').value.trim()};
}

/* ---------- pessoa: cadastro e documentos pessoais (protegidos) ---------- */
function stForm(id,iid){
 const p=id?D.equipe.find(x=>x.id===id):null,its=moItens(),sel=p?p.item:iid,ac=p?p.acoes:(itemDe(sel)?itemDe(sel).mo.acoes:[]);
 M={pdocs:[]};
 modal(p?'Cadastro da pessoa':'Nova pessoa da equipe','<div id="le"></div><label class="f" for="sn">Nome completo</label><input id="sn" value="'+esc(p?p.nome:'')+'"><label class="f" for="sg">Cargo (centro de custo de mão de obra)</label><select id="sg">'+(sel?'':'<option value="">Selecione…</option>')+its.map(i=>{const l=i.mo.qtd-stOcupI(i.id,id),meu=p&&p.item===i.id;return'<option value="'+i.id+'"'+(i.id===sel?' selected':'')+(l<=0&&!meu?' disabled':'')+'>'+esc(i.mo.cargo)+' — '+(meu?'cargo atual':l>0?l+' vaga(s) livre(s)':'sem vaga')+'</option>'}).join('')+'</select>'+
 '<div class="row"><div style="flex:1;min-width:130px"><label class="f" for="sa">Admissão</label><input type="date" id="sa" value="'+(p?p.adm:'')+'"></div>'+(p&&p.deslig?'<div style="flex:1;min-width:130px"><label class="f" for="sd">Desligamento</label><input type="date" id="sd" value="'+p.deslig+'"><div class="small muted">'+esc(DESTIPO[p.desTipo]||'')+'</div></div>':'')+'</div>'+
 '<label class="f">Ações que esta pessoa pode realizar</label><div>'+D.acoes.map(a=>'<label class="chk" style="border:0;padding:2px 0"><input type="checkbox" class="sac" value="'+a.id+'"'+((ac||[]).includes(a.id)?' checked':'')+'> '+esc(a.nome)+'</label>').join('')+'</div>'+
 '<h3 style="margin-top:12px">🔒 Documentos pessoais</h3><p class="small muted" style="margin-top:0">Identidade, comprovante de endereço, escolaridade, contrato e outros. Ficam em área protegida: só quem tem a função “Vê os documentos protegidos da equipe” consulta, com senha, e cada consulta é registrada.</p>'+
 (p?'<div class="small">'+(p.docsP||[]).length+' documento(s) guardado(s). '+(has('staff_dados')?'<button class="btn sm" data-a="stdoc-senha" data-id="'+p.id+'">🔒 Abrir documentos pessoais</button>':'<span class="muted">Você não tem acesso a eles.</span>')+'</div>':'')+
 '<label class="f">Anexar documento pessoal</label><div class="row"><select id="sdt" style="width:auto">'+PDOCT.map(t=>'<option>'+t+'</option>').join('')+'</select><input type="file" id="sdi" multiple style="flex:1;min-width:150px"></div><div id="sdl" class="small" style="margin-top:4px"></div>'+
 '<label class="f" for="so">Observações</label><textarea id="so" rows="2">'+esc(p?p.obs||'':'')+'</textarea>','<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="st-salvar" data-id="'+(id||'')+'">Salvar</button>');
}
function stPdocList(){const el=$('#sdl');if(el)el.innerHTML=M.pdocs.map((d,i)=>'<span class="chip">🔒 '+esc(d.tipo)+' <small>(será guardado ao salvar)</small> <button class="crumb" data-a="spd-rm" data-id="'+i+'">×</button></span>').join('')}
function stPdocAdd(t){const tp=$('#sdt').value;[...t.files].forEach(f=>M.pdocs.push({nome:FN(f),tipo:tp}));t.value='';stPdocList()}
const stLog=(p,txt)=>D.logAcesso.push({q:fd(HOJE)+' '+new Date().toTimeString().slice(0,5),quem:who(),aluno:'Equipe · '+p.nome+(txt?' ('+txt+')':'')});
function stDocsModal(pid){
 const p=D.equipe.find(x=>x.id===pid),pode=has('staff_gerir')&&!trancado();
 modal('🔒 Documentos pessoais — '+p.nome,'<p class="small muted" style="margin-top:0">Consulta registrada em '+fd(HOJE)+' por '+esc(who())+'. Cada arquivo aberto também é registrado.</p>'+((p.docsP||[]).length?'<table><thead><tr><th>Documento</th><th>Arquivo</th><th>Incluído</th><th></th></tr></thead><tbody>'+p.docsP.map((d,i)=>'<tr><td>'+esc(d.tipo)+'</td><td class="small">'+esc(d.nome)+'</td><td class="small">'+fd(d.q)+' · '+esc(d.quem)+'</td><td><button class="btn sm" data-a="stdoc-ver" data-id="'+pid+'" data-i="'+i+'">Abrir</button></td></tr>').join('')+'</tbody></table>':'<p class="muted">Nenhum documento.</p>'),'<button class="btn p" data-a="fechar">Fechar</button>'+(pode?'<button class="btn" data-a="st-edit" data-id="'+pid+'">Incluir documento</button>':''));
}

/* ---------- prestação mensal da pessoa ---------- */
function stpForm(pid,m){
 {const p0=D.equipe.find(x=>x.id===pid),l0=stLanc(pid,m);if(p0&&l0&&l0.i!==p0.item&&stPode(p0,m))stRemap(p0,itemDe(l0.i),itemDe(p0.item),m)}
 const p=D.equipe.find(x=>x.id===pid),r=stReg(pid,m),l=stLanc(pid,m),ed=stPode(p,m),an=has('staff_analisa')&&l&&l.st==='lancado',x=moDe(p),it0=itemDe(p.item),sal=salDe(x);
 M={sp:{pid,m},arq:r.arq.map(a=>Object.assign({},a)),ed};
 const dis=ed?'':' disabled',vs=prestVal(p),ds=prestDoc(p).filter(c=>c.tipo==='doc');
 const docCel=c=>c.doc?'<span class="small">'+esc(c.doc)+' <i class="muted">'+(c.obrig?'obrigatório':'opcional')+'</i></span> <span id="sdc_'+c.id+'"></span>':'<span class="small muted">sem documento</span>';
 const linha=c=>{const v=r.val[c.id]||{};return'<tr><td><b>'+esc(c.nome)+'</b><div class="small muted">'+CTIPO[c.tipo]+' · previsto '+stMv(compVal(c,sal))+'</div></td><td><input class="spx" type="number" step="0.01" min="0" id="spv_'+c.id+'" value="'+(v.v!=null&&!v.nd?v.v:'')+'"'+dis+' style="width:105px"></td><td><label class="small" style="white-space:nowrap"><input type="checkbox" class="spx" id="spn_'+c.id+'"'+(v.nd?' checked':'')+dis+'> não houve</label></td><td>'+docCel(c)+'</td></tr>'};
 const sitSel='<div class="row"><div style="flex:2;min-width:200px"><label class="f" for="sit">Situação no mês</label><select id="sit" class="spx"'+dis+'>'+Object.keys(SIT).map(k=>'<option value="'+k+'"'+(k===r.sit?' selected':'')+'>'+SIT[k][0]+'</option>').join('')+'</select></div><div style="flex:1;min-width:130px" class="sitw"><label class="f" for="sit1">De</label><input type="date" id="sit1" class="spx" value="'+(r.sitIni||'')+'"'+dis+'></div><div style="flex:1;min-width:130px" class="sitw"><label class="f" for="sit2">Até</label><input type="date" id="sit2" class="spx" value="'+(r.sitFim||'')+'"'+dis+'></div></div><div class="sitw"><label class="f" for="sitm">Motivo / detalhes</label><input id="sitm" class="spx" value="'+esc(r.sitMot||'')+'"'+dis+'></div><div id="sst_sit" class="small" style="margin-top:4px"></div>';
 const opts='<option value="sit">Situação no mês — atestado, aviso de férias…</option>'+prestDoc(p).map(c=>'<option value="'+c.id+'">'+esc(c.doc)+(c.obrig?' (obrigatório)':' (opcional)')+'</option>').join('')+'<option value="outro">Outro documento</option>';
 const nf=(id,lb,v)=>'<div style="flex:1;min-width:150px"><label class="f" for="'+id+'">'+lb+' *</label><input class="spx" type="number" step="0.01" min="0" id="'+id+'" value="'+(v!==''&&v!=null?v:'')+'"'+dis+'></div>';
 modal(p.nome+' · '+mesNome(m),'<div class="row"><span class="small">'+esc(x.cargo)+' · '+esc(x.regime)+(chTxt(x)?' · '+chTxt(x):'')+' · rubrica '+esc((itens().find(y=>y.id===it0.id)||{}).vnome||'')+'</span><span class="sp"></span>'+(l?'<span class="small">Lançamento <b>'+l.id+'</b></span>'+pill(ST[l.st][0],ST[l.st][1]):'')+'</div>'+
 (l&&l.parecer&&l.st!=='aprovado'?'<div class="alert '+(l.st==='devolvido'?'bad':'info')+'">Parecer do analista: '+esc(l.parecer)+'</div>':'')+
 (ed?'':'<div class="alert info">'+(travado(m)?'Mês travado: não aceita alterações.':l&&l.st==='lancado'?'Em análise: aguarde o parecer do analista.'+(stRecPode(l,m)?' Precisa corrigir? Use “Recolher para correção”.':''):l&&l.st==='aprovado'?'Prestação aprovada.':'Seu perfil só consulta esta tela.')+'</div>')+'<div id="le"></div>'+sitSel+
 '<div class="row"><div style="flex:1;min-width:150px"><label class="f" for="spdt">Data do pagamento *</label><input type="date" id="spdt" class="spx" value="'+(r.data||'')+'"'+dis+'></div><div style="flex:2"></div></div>'+
 (vs.length?'<h3 style="margin-top:12px">Valores do mês</h3><div class="tw"><table><thead><tr><th>Componente</th><th>Valor pago (R$)</th><th></th><th>Documento</th></tr></thead><tbody>'+vs.map(linha).join('')+'</tbody></table></div><div class="small muted">Marque “não houve” quando não há pagamento no mês (ex.: afastado pelo INSS, benefício suspenso) e explique na observação.</div>':'')+
 (ds.length?'<h3 style="margin-top:12px">Documentos do mês</h3>'+ds.map(c=>'<div class="chk">'+docCel(c)+'</div>').join(''):'')+
 (ed?'<label class="f">Anexar documentos comprobatórios</label><div class="row"><select id="sft" style="width:auto;max-width:100%">'+opts+'</select><input type="file" id="sfi" multiple style="flex:1;min-width:150px"></div>':'')+'<div id="sfl" style="margin-top:6px"></div>'+
 '<h3 style="margin-top:14px">Fechamento da folha do mês</h3><div class="row">'+nf('spliq','Salário líquido (R$)',r.liq)+nf('spout','Total de outros ganhos (R$)',r.outros)+nf('spenc','Total de encargos e despesas (R$)',r.encT)+'</div><div class="small muted">O <b>salário líquido</b> é o valor levado ao orçamento, no centro de custo “'+esc(it0.nome)+'” de '+mesNome(m)+'. Use 0 quando não houver outros ganhos ou encargos.</div>'+
 '<label class="f" for="sob">Observação</label><textarea id="sob" rows="2"'+dis+'>'+esc(r.obs||'')+'</textarea><div id="sfalta" class="small" style="margin-top:6px"></div>'+
 (an?'<label class="f" for="spar">Parecer do analista</label><textarea id="spar" rows="2" placeholder="Obrigatório para devolver"></textarea>':''),
 '<button class="btn" data-a="fechar">'+(ed?'Cancelar':'Fechar')+'</button>'+(ed?'<button class="btn" data-a="stp-salvar">'+(l&&l.st==='devolvido'?'Salvar e reenviar':'Salvar')+'</button>'+(!l||l.st!=='devolvido'?'<button class="btn p" data-a="stp-salvar" data-env="1">Salvar e enviar ao analista</button>':''):'')+(an?'<button class="btn d" data-a="stp-devolver">Devolver</button><button class="btn p" data-a="stp-aprovar">Aprovar</button>':'')+(stRecPode(l,m)?'<button class="btn" data-a="stp-recolher" data-id="'+pid+'">Recolher para correção</button>':'')+(stReabPode(l,m)?'<button class="btn" data-a="stp-reabrir" data-id="'+pid+'">Reabrir para correção</button>':''));
 stLive();stFileList();
}
function stLeitura(){const p=D.equipe.find(x=>x.id===M.sp.pid),val={};prestVal(p).forEach(c=>{const nd=$('#spn_'+c.id).checked;val[c.id]=nd?{nd:true}:{v:parseFloat($('#spv_'+c.id).value)||0}});return{sit:$('#sit').value,sitIni:$('#sit1').value,sitFim:$('#sit2').value,sitMot:$('#sitm').value.trim(),data:$('#spdt').value,val,arq:M.arq,liq:$('#spliq').value,outros:$('#spout').value,encT:$('#spenc').value,obs:$('#sob').value.trim()}}
function stLive(){
 if(!M.sp||!$('#sit'))return;const p=D.equipe.find(x=>x.id===M.sp.pid),r=stLeitura(),trab=r.sit==='trab';
 document.querySelectorAll('.sitw').forEach(e=>e.style.display=trab?'none':'');
 const sf=[];if(!trab){if(!r.sitIni||!r.sitFim)sf.push('período');if(!M.arq.some(a=>a.t==='sit'))sf.push(SITDOC[r.sit]);if(r.sit==='outro'&&!r.sitMot)sf.push('motivo')}
 $('#sst_sit').innerHTML=trab?'':sf.length?'<span class="bad">Falta: '+sf.join(', ')+'.</span>':'<span class="ok">✓ situação comprovada</span>';
 prestVal(p).forEach(c=>{const e=$('#spv_'+c.id);if(e&&M.ed)e.disabled=!!r.val[c.id].nd});
 prestDoc(p).forEach(c=>{const el=$('#sdc_'+c.id);if(!el)return;const nd=(r.val[c.id]||{}).nd,tem=M.arq.some(a=>a.t===c.id);el.innerHTML=nd?'<span class="muted small">— sem pagamento</span>':tem?'<span class="ok">✓</span>':c.obrig?'<span class="bad">✗</span>':'<span class="muted small">—</span>'});
 const f=stFaltas(p,M.sp.m,r);$('#sfalta').innerHTML=f.length?'<span style="color:var(--warn)">Para ficar completa, falta: '+esc(f.join(', '))+'.</span>':'<span class="ok">✓ Prestação completa.</span>';
}
function stFileList(){const el=$('#sfl');if(!el)return;const p=D.equipe.find(x=>x.id===M.sp.pid);el.innerHTML=M.arq.map((x,i)=>'<span class="chip">📎 '+esc(x.n)+' <small>('+esc(stNomeIt(p,x.t))+')</small>'+(M.ed?' <button class="crumb" data-a="srm-arq" data-id="'+i+'" aria-label="Remover">×</button>':'')+'</span>').join('')||'<span class="muted small">Nenhum documento anexado.</span>'}
function stAnexa(t){const tp=$('#sft').value;[...t.files].forEach(f=>M.arq.push({n:FN(f),t:tp}));t.value='';stFileList();stLive()}

const STAFF_ACT={
 'st-nova':id=>stForm(null,id),
 'st-edit':id=>stForm(id),
 'spd-rm':id=>{M.pdocs.splice(+id,1);stPdocList()},
 'st-salvar':id=>{
  const n=$('#sn').value.trim(),it=itemDe($('#sg').value),a=$('#sa').value,dd=$('#sd')?$('#sd').value:'',er=[],p0=id?D.equipe.find(x=>x.id===id):null;
  if(!n)er.push('Informe o nome.');if(!it)er.push('Escolha o cargo.');if(!a)er.push('Informe a data de admissão.');
  if(dd&&a&&dd<a)er.push('O desligamento não pode ser antes da admissão.');
  if(it&&!(p0&&p0.item===it.id)&&it.mo.qtd-stOcupI(it.id,id)<=0)er.push('Não há vaga livre neste cargo.');
  if($('#sdi')&&$('#sdi').files.length)er.push('Há documento pessoal escolhido e não enviado: clique em “Enviar” ou cancele.');
  const troca=p0&&it&&p0.item!==it.id,lsP=p0?D.lanc.filter(l=>l.orig&&l.orig.pid===p0.id):[];
  if(troca){const emA=lsP.filter(l=>l.st==='lancado');if(emA.length)er.push(p0.nome+' tem prestação em análise em '+emA.map(l=>mesNome(l.orig.m)).join(', ')+'. Abra a prestação e use “Recolher para correção” antes de trocar o cargo.')}
  if(er.length){$('#le').innerHTML=errs(er);return}
  const itAnt=troca?itemDe(p0.item):null;
  const dado={nome:n,item:it.id,adm:a,deslig:dd||'',acoes:[...document.querySelectorAll('.sac:checked')].map(x=>x.value),obs:$('#so').value.trim()};
  let p=p0;if(p0){const ant=p0.nome+(p0.deslig?' · desligado em '+fd(p0.deslig):'');Object.assign(p0,dado);reg('Equipe','Pessoa da equipe alterada: '+n,ant,n+(dd?' · desligado em '+fd(dd):''))}
  else{p=Object.assign({id:'E'+(D.equipe.length+1)+'_'+Date.now()%1000,docsP:[]},dado);D.equipe.push(p);reg('Equipe','Pessoa incluída na equipe: '+n+' ('+it.mo.cargo+')')}
  let msgT='';
  if(troca){const mov=lsP.filter(l=>l.st==='rascunho'||l.st==='devolvido'),apr=lsP.filter(l=>l.st==='aprovado');
   mov.forEach(l=>{stRemap(p,itAnt,it,l.orig.m);stSync(p,l.orig.m,null,'Cargo alterado','de '+(itAnt?itAnt.mo.cargo:'—')+' para '+it.mo.cargo+' (centro de custo e rubrica atualizados)')});
   reg('Equipe','Cargo de '+n+' alterado: '+(itAnt?itAnt.mo.cargo:'—')+' → '+it.mo.cargo+(mov.length?' · '+mov.length+' prestação(ões) em aberto levada(s) ao novo cargo':''));
   msgT=(mov.length?' A prestação em aberto foi levada ao novo cargo; confira os valores.':'')+(apr.length?' Meses já aprovados ('+apr.map(l=>mesNome(l.orig.m)).join(', ')+') continuam no cargo anterior; para corrigir, o analista reabre cada um.':'')}
  if(M.pdocs.length){p.docsP=p.docsP||[];M.pdocs.forEach(d=>p.docsP.push(Object.assign({q:HOJE,quem:who()},d)));reg('Equipe','Documentos pessoais incluídos para '+n+': '+M.pdocs.map(d=>d.tipo).join(', '))}
  fechar();toast('Equipe atualizada.'+msgT);render()},
 'stdoc-senha':id=>{const p=D.equipe.find(x=>x.id===id);modal('Acesso protegido','<p class="muted small" style="margin-top:0">Documentos pessoais de '+esc(p.nome)+'. Digite a senha de acesso. A consulta será registrada com seu nome e a data.</p><div id="le"></div><label class="f" for="ssn">Senha</label><input type="password" id="ssn">','<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="stdoc-abrir" data-id="'+id+'">Abrir</button>')},
 'stdoc-abrir':id=>{if(!has('staff_dados'))return;if($('#ssn').value!==SENHA){$('#le').innerHTML=errs(['Senha incorreta.']);return}const p=D.equipe.find(x=>x.id===id);stLog(p,'documentos pessoais');stDocsModal(id)},
 'stdoc-ver':(id,t)=>{const p=D.equipe.find(x=>x.id===id),d=p.docsP[+t.dataset.i];stLog(p,'abriu '+d.tipo);toast('Abertura registrada: '+d.tipo+' — '+d.nome)},
 'stp-abrir':id=>stpForm(id,stMesSel()),
 'srm-arq':id=>{M.arq.splice(+id,1);stFileList();stLive()},
 'stp-salvar':(id,t)=>{const env=!!(t&&t.dataset.env);
  const {pid,m}=M.sp,p=D.equipe.find(x=>x.id===pid),r=stLeitura(),er=[];
  if(r.sit!=='trab'&&r.sitIni&&r.sitFim&&r.sitFim<r.sitIni)er.push('O fim da situação é antes do início.');
  if(r.data&&r.data>HOJE)er.push('A data do pagamento não pode ser futura.');
  const nd=prestVal(p).filter(c=>r.val[c.id].nd);if(nd.length&&!r.obs)er.push('Explique na observação por que não houve pagamento de: '+nd.map(c=>c.nome).join(', ')+'.');
  if(['liq','outros','encT'].some(k=>r[k]!==''&&parseFloat(r[k])<0))er.push('Os totais não podem ser negativos.');
  if($('#sfi')&&$('#sfi').files.length)er.push('Há arquivo escolhido e não enviado: confira a categoria e clique em “Enviar” (ou cancele).');
  if(er.length){$('#le').innerHTML=errs(er);return}
  D.staffPC[m+'|'+pid]=r;
  const l0=stLanc(pid,m),dev=l0&&l0.st==='devolvido',full=stFull(p,m);
  if(env&&!full){$('#le').innerHTML=errs(['Para enviar, complete: '+stFaltas(p,m).join(', ')+'. Ou use “Salvar” para continuar depois.']);D.staffPC[m+'|'+pid]=r;stSync(p,m,null,'Atualizou a prestação da equipe','incompleta');return}
  const l=stSync(p,m,(dev||env)&&full?'lancado':null,dev&&full?'Corrigiu e reenviou':env?'Lançou':'Atualizou a prestação da equipe',env?'Prestação enviada individualmente':full?'completa':'incompleta');
  reg('Equipe','Prestação de '+p.nome+' em '+mesNome(m)+' salva → lançamento '+l.id+' (líquido '+brl(l.valor)+')');
  fechar();toast(dev&&full?'Corrigido e reenviado ao analista.':env?'Salvo e enviado ao analista (lançamento '+l.id+').':'Salvo. Lançamento '+l.id+' com o líquido de '+brl(l.valor)+'.');render()},
 'stp-recolher':id=>stRecForm(id,M.sp.m,'rec'),
 'stp-reabrir':id=>stRecForm(id,M.sp.m,'reab'),
 'st-recolher':()=>stRecForm('',stMesSel(),'rec'),
 'stp-recolher-ok':(id,t)=>{
  const mot=$('#srm').value.trim(),k=t.dataset.k,m=M.rm.m;if(!mot){$('#le').innerHTML=errs(['Informe o motivo.']);return}
  const ps=id?[D.equipe.find(x=>x.id===id)]:D.equipe.filter(p=>stAtiva(p,m));let n=0;
  const rs=!!t.dataset.r;ps.forEach(p=>{const l=rs?stRescL(p.id):stLanc(p.id,m);if(!l)return;
   if(k==='rec'&&stRecPode(l,m)){l.st='rascunho';lg(l,'Recolheu para correção',mot);n++}
   else if(k==='reab'&&stReabPode(l,m)){l.st='devolvido';l.parecer='Reaberto para correção: '+mot;lg(l,'Reabriu para correção',mot);n++}});
  reg('Equipe',(k==='rec'?'Prestação recolhida para correção':'Prestação aprovada reaberta para correção')+' em '+mesNome(m)+': '+ps.filter(Boolean).map(p=>p.nome).join(', ')+' — '+mot);
  fechar();toast(n+(k==='rec'?' prestação(ões) recolhida(s). Corrija, salve e envie de novo.':' prestação reaberta para correção.'));render();if(rs&&id&&n&&rsPode(D.equipe.find(x=>x.id===id)))stRescForm(id);else if(!rs&&id&&n&&stPode(D.equipe.find(x=>x.id===id),m))stpForm(id,m)},
 'st-enviar-um':id=>{const m=stMesSel(),p=D.equipe.find(x=>x.id===id),l=stLanc(id,m);if(!stEnvPode(p,m))return;l.st='lancado';lg(l,'Lançou','Prestação enviada individualmente');reg('Equipe','Prestação de '+p.nome+' em '+mesNome(m)+' enviada ao analista');toast(p.nome+': enviada ao analista.');render()},
 'st-enviar':()=>{const m=stMesSel();let n=0;D.equipe.filter(p=>stAtiva(p,m)).forEach(p=>{const l=stLanc(p.id,m);if(l&&l.st==='rascunho'&&stFull(p,m)){l.st='lancado';lg(l,'Lançou','Prestação da equipe enviada');n++}});reg('Equipe','Prestação da equipe de '+mesNome(m)+' enviada ao analista ('+n+' pessoa(s))');toast('Enviada: '+n+' lançamento(s) em análise no orçamento.');render()},
 'stp-aprovar':()=>{const {pid,m}=M.sp,l=stLanc(pid,m);l.st='aprovado';l.parecer=$('#spar').value.trim();lg(l,'Aprovou',l.parecer);reg('Equipe','Prestação de '+D.equipe.find(x=>x.id===pid).nome+' em '+mesNome(m)+' aprovada');fechar();toast('Aprovado.');render()},
 'stp-devolver':()=>{const t=$('#spar').value.trim();if(!t){$('#le').innerHTML=errs(['Escreva no parecer o que deve ser corrigido.']);return}const {pid,m}=M.sp,l=stLanc(pid,m);l.st='devolvido';l.parecer=t;lg(l,'Devolveu',t);reg('Equipe','Prestação de '+D.equipe.find(x=>x.id===pid).nome+' em '+mesNome(m)+' devolvida: '+t);fechar();toast('Devolvido para correção.');render()},
 'st-aprovar-todos':()=>{const m=stMesSel();let n=0;D.equipe.filter(p=>stAtiva(p,m)).forEach(p=>{const l=stLanc(p.id,m);if(l&&l.st==='lancado'){l.st='aprovado';lg(l,'Aprovou','Aprovação da equipe do mês');n++}});reg('Equipe','Prestação da equipe de '+mesNome(m)+': '+n+' aprovação(ões)');toast(n+' aprovado(s).');render()},
 'mo-add':()=>{$('#mrows').insertAdjacentHTML('beforeend',moRow({id:'c'+Date.now()%100000,tipo:'enc',nome:'',valor:'',prest:true,doc:'',obrig:true}));itemForm.calc()},
 'mo-rm':(id,t)=>{t.closest('tr').remove();itemForm.calc()},
 'mo-res-add':()=>{$('#mrres').insertAdjacentHTML('beforeend',resRow({id:'r'+Date.now()%100000,nome:'',obrig:true}));$('#mrres').dataset.tocado='1';$('#mrres .rrow:last-child .rn').focus()},
 'mo-res-rm':(id,t)=>{t.closest('tr').remove();$('#mrres').dataset.tocado='1'},
 'mo-res-pad':()=>{resPreenche(resPadrao($('#mr').value));$('#mrres').dataset.tocado='1';toast('Itens de rescisão do catálogo para o contrato '+$('#mr').value+'.')},
 'lanc':id=>{const l=D.lanc.find(x=>x.id===id);if(!l||!l.orig)return'pass';fechar();stpForm(l.orig.pid,l.orig.m)},
 'lanc-edit':id=>{const l=D.lanc.find(x=>x.id===id);if(!l||!l.orig)return'pass';fechar();stpForm(l.orig.pid,l.orig.m)},
 'mais':(id,t)=>{const i=itemDe(id);if(!i||!i.mo)return'pass';fechar();S.mes=t.dataset.m;S.tab='staff';S.orcFull=false;render();window.scrollTo(0,0);toast('Mão de obra: preste contas de cada pessoa na Equipe; o lançamento é gerado com o salário líquido.')},
 'st-ir':()=>{S.tab='staff';S.orcFull=false;render();window.scrollTo(0,0)}
};
function stBadge(i){const o=stOcupI(i.id);return' <button class="ed" data-a="st-ir" title="Mão de obra: '+esc(i.mo.cargo)+' — '+o+' de '+i.mo.qtd+' vaga(s) ocupada(s). Abrir a Equipe" style="opacity:1">👥'+o+'/'+i.mo.qtd+'</button>'}

/* ---------- dados de exemplo ---------- */
function stSeed(P){
 const D0=D;D=P;
 const i6=moRaw('I6'),i7=moRaw('I7');
 i6.nome='Instrutores de futebol';i6.docsReq=MODOCS();
 i6.mo={cargo:'Instrutor(a) de futebol',qtd:2,regime:'PJ',hd:4,hs:12,hm:48,comp:[{id:'sal',tipo:'sal',nome:'Salário',valor:1500,prest:true,doc:'Nota fiscal de serviço (MEI)',obrig:true},{id:'d1',tipo:'doc',nome:'Relatório mensal de atividades',valor:0,prest:true,doc:'Relatório mensal de atividades',obrig:true},{id:'d2',tipo:'doc',nome:'Comprovante de pagamento (PIX/TED)',valor:0,prest:true,doc:'Comprovante de pagamento (PIX/TED)',obrig:true}],func:'Planejar e conduzir as aulas, registrar presença e notas, acompanhar o desenvolvimento dos alunos.',acoes:['AC1','AC2','AC3'],obs:'Prestação de serviço (MEI); cada instrutor conduz uma turma.'};
 i7.nome='Gestor(a) do núcleo';i7.docsReq=MODOCS();
 i7.mo={cargo:'Gestor(a) do núcleo',qtd:1,regime:'CLT',hd:4,hs:20,hm:100,comp:[{id:'sal',tipo:'sal',nome:'Salário',valor:760,prest:true,doc:'Holerite assinado',obrig:true},{id:'e1',tipo:'enc',nome:'FGTS',valor:8,pct:true,prest:true,doc:'Guia do FGTS paga',obrig:true},{id:'e2',tipo:'enc',nome:'PIS sobre folha',valor:1,pct:true,prest:false,doc:'',obrig:false},{id:'b1',tipo:'ben',nome:'Vale-transporte',valor:171.6,prest:true,doc:'Comprovante de recarga do VT',obrig:false},{id:'d1',tipo:'doc',nome:'Folha de ponto assinada',valor:0,prest:true,doc:'Folha de ponto assinada',obrig:true}],func:'Coordenar a rotina do núcleo, as famílias e a documentação.',acoes:['AC0','AC4'],obs:'Meio período.'};
 P.lanc=P.lanc.filter(l=>l.id!=='L3'&&l.id!=='L6');
 const pd=(tp,n)=>({tipo:tp,nome:n,q:'2026-09-08',quem:'Renata Moura (coordenadora)'});
 P.equipe=[{id:'E1',item:'I6',nome:'Rodrigo Pires',adm:'2026-09-10',deslig:'',acoes:['AC1','AC3'],obs:'',docsP:[pd('Documento de identidade / CPF','rg_cpf_rodrigo.pdf'),pd('Comprovante de endereço','endereco_rodrigo.pdf'),pd('Comprovante de escolaridade','diploma_ed_fisica_rodrigo.pdf')]},
  {id:'E2',item:'I6',nome:'Juliana Castro',adm:'2026-09-10',deslig:'',acoes:['AC2','AC3'],obs:'',docsP:[pd('Documento de identidade / CPF','rg_cpf_juliana.pdf'),pd('Comprovante de endereço','endereco_juliana.pdf')]},
  {id:'E3',item:'I7',nome:'Marta Nogueira',adm:'2026-09-10',deslig:'',acoes:['AC0','AC4'],obs:'',docsP:[pd('Contrato / CTPS','ctps_marta.pdf'),pd('Comprovante de escolaridade','certificado_marta.pdf')]}];
 P.staffPC={};
 const arqN=(p,m,nm)=>'004512_05'+m.slice(5)+m.slice(0,4)+'0900_'+nm.toLowerCase().normalize('NFD').replace(/[^a-z]+/g,'_').replace(/^_|_$/g,'').slice(0,30)+'_'+p.nome.split(' ')[0].toLowerCase()+'.pdf';
 const fol={E1:[1500,0,0],E2:[1500,0,0],E3:[653.6,171.6,128.4]};
 const mk=(p,m,o)=>{o=o||{};const x=moDe(p),s=salDe(x),r={sit:o.sit||'trab',sitIni:o.ini||'',sitFim:o.fim||'',sitMot:o.mot||'',data:m+'-05',val:{},arq:[],liq:fol[p.id][0],outros:fol[p.id][1],encT:fol[p.id][2],obs:''};
  x.comp.filter(c=>c.prest).forEach(c=>{if(c.tipo!=='doc')r.val[c.id]={v:compVal(c,s)};if(c.doc&&!(o.semDoc||[]).includes(c.id))r.arq.push({n:arqN(p,m,c.doc),t:c.id})});
  if(o.sit)r.arq.push({n:arqN(p,m,o.doc),t:'sit'});if(o.parcial){r.liq='';r.outros='';r.encT=''}return r};
 const ids={'E1|2026-09':'L3','E1|2026-10':'L6'};
 [['2026-09','aprovado'],['2026-10','aprovado'],['2026-11',null]].forEach(([m,st])=>P.equipe.forEach(p=>{
  let o=null;if(m==='2026-11'&&p.id==='E2')o={sit:'afast',ini:'2026-11-03',fim:'2026-11-07',mot:'Atestado médico de 5 dias',doc:'atestado'};if(m==='2026-11'&&p.id==='E3')o={semDoc:['e1','d1'],parcial:true};
  P.staffPC[m+'|'+p.id]=mk(p,m,o);
  const l=stSync(p,m,st,st?'Lançou':'Atualizou a prestação da equipe');if(ids[p.id+'|'+m])l.id=ids[p.id+'|'+m];
  if(st){l.hist=[{q:m+'-05',quem:'Carlos Dias (assistente)',acao:'Lançou',txt:'Prestação da equipe'},{q:m+'-08',quem:'Paula Reis (analista)',acao:'Aprovou',txt:''}];l.parecer='Conferido.'}
 }));
 stLanc('E1','2026-11').st='lancado';
 P.lanc.sort((a,b)=>(parseInt(a.id.slice(1))||0)-(parseInt(b.id.slice(1))||0));
 D=D0;
}
stSeed(PROJ[0]);
