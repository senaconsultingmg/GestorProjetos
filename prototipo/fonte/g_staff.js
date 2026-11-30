/* ===== Equipe (staff) ligada ao orçamento =====
   O cargo nasce como ITEM DE MÃO DE OBRA no orçamento (item.mo). As pessoas ocupam as vagas desse item.
   A prestação mensal por pessoa (situação + salário + encargos + benefícios, com comprovantes) gera um
   lançamento no próprio item do orçamento (l.orig={pid,m}), que segue o fluxo normal de análise. */
const SIT={trab:['Trabalhando','ok'],ferias:['Férias','info'],afast:['Afastado (atestado)','warn'],inss:['Afastado pelo INSS','bad'],lic:['Licença (maternidade, paternidade etc.)','warn'],outro:['Outra situação','']};
const SITDOC={ferias:'aviso / recibo de férias',afast:'atestado médico',inss:'comunicação do INSS',lic:'documento da licença',outro:'documento que comprova'};
const VINC=['CLT','PJ','Bolsista','Estagiário','Autônomo (RPA)','Outro'];
const STM={aberta:['Em preparação',''],em_analise:['Em análise','warn'],aprovada:['Aprovada','ok'],devolvida:['Devolvida','bad']};
const MODOCS=()=>[{k:'hol',nome:'Comprovantes da equipe (tela Equipe)',obrig:true}];
const moRaw=id=>{for(const v of D.verbas){const i=v.itens.find(x=>x.id===id);if(i)return i}return null};
const moItens=()=>itens().filter(i=>i.mo);
const encVal=(e,sal)=>e.pct?Math.round(sal*e.valor)/100:e.valor;
const custoUnit=x=>x.sal+sum((x.enc||[]).map(e=>encVal(e,x.sal)))+sum((x.ben||[]).map(b=>b.valor));
const stAtivaHoje=p=>!p.deslig||p.deslig>HOJE;
const stAtiva=(p,m)=>p.adm.slice(0,7)<=m&&(!p.deslig||p.deslig.slice(0,7)>=m);
const stOcupI=(iid,ign)=>D.equipe.filter(p=>p.item===iid&&stAtivaHoje(p)&&p.id!==ign).length;
const stMax=()=>sum(moItens().map(i=>i.mo.qtd));
const stOcup=()=>D.equipe.filter(stAtivaHoje).length;
const stMv=v=>veTotal()?brl(v):MK;
const pesItens=p=>[{k:'sal',g:'Salário',nome:'Salário',prev:p.sal}].concat((p.enc||[]).map(e=>({k:e.id,g:'Encargos',nome:e.nome+(e.pct?' ('+String(e.valor).replace('.',',')+'%)':''),prev:encVal(e,p.sal)})),(p.ben||[]).map(b=>({k:b.id,g:'Benefícios',nome:b.nome,prev:b.valor})));
const stReg=(pid,m)=>(D.staffPC&&D.staffPC[m+'|'+pid])||{sit:'trab',pago:{},arq:[],obs:''};
const stLanc=(pid,m)=>D.lanc.find(l=>l.orig&&l.orig.pid===pid&&l.orig.m===m);
const nidL=()=>'L'+(Math.max(0,...D.lanc.map(l=>parseInt(l.id.slice(1),10)||0))+1);
const stMeses=()=>{if(!D.exIni)return[];const a=D.exIni.slice(0,7),h=HOJE.slice(0,7),f=D.exFim?D.exFim.slice(0,7):h;return mesesDe(a,h<f?h:f)};
const stMesSel=()=>{const ms=stMeses();return ms.includes(S.mes)?S.mes:(ms.slice(-1)[0]||S.mes)};
function stItOk(r,k){const x=r.pago[k];return!!(x&&(x.nd||(x.v>0&&x.d&&r.arq.some(a=>a.t===k))))}
function stSitOk(r){return r.sit==='trab'||!!(r.sitIni&&r.sitFim&&r.arq.some(a=>a.t==='sit')&&(r.sit!=='outro'||r.sitMot))}
function stComp(p,m){const r=stReg(p.id,m),it=pesItens(p),ok=it.filter(i=>stItOk(r,i.k)).length,sit=stSitOk(r);return{ok,tot:it.length,sit,full:ok===it.length&&sit}}
const stPago=r=>sum(Object.values(r.pago).filter(x=>!x.nd).map(x=>x.v||0));
const stPode=(p,m)=>{const l=stLanc(p.id,m);return has('staff_prest')&&!trancado()&&!travado(m)&&(!l||l.st==='rascunho'||l.st==='devolvido')};
function stMesSt(m){const ls=D.equipe.filter(p=>stAtiva(p,m)).map(p=>stLanc(p.id,m));if(ls.some(l=>l&&l.st==='devolvido'))return'devolvida';if(!ls.length||ls.some(l=>!l||l.st==='rascunho'))return'aberta';if(ls.every(l=>l.st==='aprovado'))return'aprovada';if(ls.some(l=>l.st==='lancado'))return'em_analise';return'aberta'}
function stNomeIt(p,k){if(k==='sit')return'Situação no mês';const i=pesItens(p).find(x=>x.k===k);return i?i.g+' · '+i.nome:k}

/* gera ou atualiza o lançamento do item de mão de obra */
function stSync(p,m,novoSt,acao,txt){
 const r=stReg(p.id,m),it=itemDe(p.item);if(!it)return null;
 let l=stLanc(p.id,m);
 const datas=Object.values(r.pago).filter(x=>!x.nd&&x.d).map(x=>x.d).sort(),fim=new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
 if(!l){l={id:nidL(),hist:[],st:'rascunho',orig:{pid:p.id,m},tipo:'folha',forn:'',cot:null};D.lanc.push(l)}
 Object.assign(l,{v:it.vid,i:it.id,data:(datas.length?datas[datas.length-1]:fim).slice(0,7)===m?(datas.length?datas[datas.length-1]:fim):fim,desc:'Equipe · '+p.nome+' ('+it.mo.cargo+') · '+mesNome(m),valor:Math.round(stPago(r)*100)/100,conta:contaDe(it,verbaDe(it.vid)),cc:ccDe(it,verbaDe(it.vid)),docs:{hol:r.arq.length?1:0},arq:r.arq.map(a=>a.n),arqT:Object.fromEntries(r.arq.map(a=>[a.n,a.t]))});
 if(novoSt&&novoSt!==l.st)l.st=novoSt;
 if(acao)lg(l,acao,txt);
 return l;
}

/* ---------- tela Equipe ---------- */
function vStaff(){
 const m=stMesSel(),ms=stMeses(),ger=has('staff_gerir')&&!trancado(),mx=stMax(),oc=stOcup(),its=moItens(),sm=stMesSt(m);
 const ativos=D.equipe.filter(p=>stAtiva(p,m));
 const afast=ativos.filter(p=>stReg(p.id,m).sit!=='trab').length;
 const prevMes=sum(its.map(i=>mOrc(i,m))),comp=sum(ativos.map(p=>{const l=stLanc(p.id,m);return l&&l.st!=='rascunho'?l.valor:0}));
 const kpi=(l,v,c)=>'<div class="card kpi" style="margin:0"><div class="l">'+l+'</div><div class="v"'+(c?' style="color:'+c+'"':'')+'>'+v+'</div></div>';
 const topo='<div class="grid g4" style="margin-bottom:12px">'+kpi('Vagas ocupadas',oc+' / '+mx,oc>mx?'var(--bad)':'')+kpi('Afastados em '+mCurto(m),afast,afast?'var(--warn)':'')+kpi('Previsto no orçamento ('+mCurto(m)+')',stMv(prevMes))+kpi('Comprovado e enviado ('+mCurto(m)+')',stMv(comp))+'</div>';
 const cargos=its.length?its.map(i=>{const pes=D.equipe.filter(p=>p.item===i.id),o=stOcupI(i.id),x=i.mo;
  return'<div class="item"><div class="row"><b style="font-size:15.5px">'+esc(x.cargo)+'</b>'+pill(esc(x.regime))+pill(o+' de '+x.qtd+' vaga(s)',o>=x.qtd?'ok':'warn')+'<span class="sp"></span><span class="small muted">Orçamento: '+esc(i.vnome.replace('Verba ',''))+' › '+esc(i.nome)+'</span>'+(has('ver_orc')?'<button class="btn sm" data-a="tab" data-id="orc">Ver no orçamento</button>':'')+'</div>'+
  '<div class="small" style="margin-top:4px">Custo mensal por pessoa: <b>'+stMv(custoUnit(x))+'</b> = salário '+stMv(x.sal)+((x.enc||[]).length?' + encargos '+stMv(sum(x.enc.map(e=>encVal(e,x.sal)))):'')+((x.ben||[]).length?' + benefícios '+stMv(sum(x.ben.map(b=>b.valor))):'')+'</div>'+
  (x.func?'<div class="small" style="margin-top:4px"><span class="muted">Funções:</span> '+esc(x.func)+'</div>':'')+
  ((x.acoes||[]).length?'<div class="small" style="margin-top:4px"><span class="muted">Ações que realiza:</span> '+x.acoes.map(a=>'<span class="chip">'+esc(acaoDe(a).nome)+'</span>').join('')+'</div>':'')+
  '<div style="margin-top:6px">'+(pes.map(p=>{const des=!stAtivaHoje(p),st=stReg(p.id,m).sit;return'<span class="chip" style="'+(des?'opacity:.55':'')+'">👤 <b>'+esc(p.nome)+'</b> · desde '+fd(p.adm)+(des?' · desligado em '+fd(p.deslig):(st!=='trab'&&stAtiva(p,m)?' · '+SIT[st][0].toLowerCase():''))+(ger?' <button class="crumb" data-a="st-edit" data-id="'+p.id+'">editar</button>':'')+'</span>'}).join('')||'<span class="small muted">Nenhuma pessoa neste cargo.</span>')+(ger&&o<x.qtd?' <button class="btn sm p" data-a="st-nova" data-id="'+i.id+'">+ Pessoa</button>':'')+'</div></div>'}).join(''):'<div class="alert warn">Nenhum cargo de equipe. Os cargos são criados no <b>Orçamento</b>, como item do tipo <b>mão de obra</b> (cargo, vagas, regime, salário, encargos, benefícios, funções e ações).</div>';
 const linhas=ativos.map(p=>{const r=stReg(p.id,m),c=stComp(p,m),l=stLanc(p.id,m),it=pesItens(p),g=k=>{const a=it.filter(i=>i.g===k);return a.length?a.filter(i=>stItOk(r,i.k)).length+' de '+a.length:'—'};
  const gp=k=>{const a=it.filter(i=>i.g===k);if(!a.length)return'';const o=a.filter(i=>stItOk(r,i.k)).length;return'<span style="white-space:nowrap">'+(o===a.length?'<span class="ok">✓</span>':'<span class="bad">'+o+'/'+a.length+'</span>')+' '+k+'</span>'};
  return'<tr><td><b>'+esc(p.nome)+'</b><div class="small muted">'+esc((itemDe(p.item)||{mo:{cargo:''}}).mo.cargo)+'</div></td><td>'+pill(SIT[r.sit][0].split(' (')[0],SIT[r.sit][1])+(r.sit!=='trab'&&r.sitIni?'<div class="small muted">'+fd(r.sitIni)+' a '+fd(r.sitFim)+'</div>':'')+'</td><td class="small">'+['Salário','Encargos','Benefícios'].map(gp).filter(Boolean).join(' · ')+'<div>'+(c.full?'<span class="ok">✓ completo</span>':'<span style="color:var(--warn)">falta comprovar</span>')+'</div></td><td class="n">'+stMv(stPago(r))+'</td><td style="white-space:nowrap">'+(l?'<b>'+l.id+'</b> '+pill(ST[l.st][0],ST[l.st][1]):'<span class="muted small">não gerado</span>')+'</td><td><button class="btn sm" data-a="stp-abrir" data-id="'+p.id+'">'+(stPode(p,m)?'Comprovar':has('staff_analisa')&&l&&l.st==='lancado'?'Analisar':'Ver')+'</button></td></tr>'}).join('');
 const prontos=ativos.length>0&&ativos.every(p=>stComp(p,m).full),aEnviar=ativos.filter(p=>{const l=stLanc(p.id,m);return l&&l.st==='rascunho'}),emAn=ativos.filter(p=>{const l=stLanc(p.id,m);return l&&l.st==='lancado'});
 let acao='';
 if(has('staff_prest')&&!travado(m)&&aEnviar.length)acao+='<button class="btn p" data-a="st-enviar"'+(prontos?'':' disabled')+'>Enviar prestação da equipe ao analista</button>'+(prontos?'':'<span class="small bad">Complete a situação, o salário, os encargos e os benefícios de todas as pessoas antes de enviar.</span>');
 if(has('staff_analisa')&&emAn.length)acao+='<button class="btn p" data-a="st-aprovar-todos">Aprovar todas em análise ('+emAn.length+')</button><span class="small muted">Para devolver uma pessoa, abra-a em “Analisar”.</span>';
 if(!acao)acao='<span class="small muted">'+(sm==='aprovada'?'Prestação da equipe aprovada.':sm==='em_analise'?'Prestação em análise pelo analista.':'Comprove cada pessoa em “Comprovar”.')+'</span>';
 return topo+'<div class="card"><div class="row"><h2 style="margin:0">Cargos e pessoas</h2></div><p class="muted small" style="margin-top:2px">Cada cargo é um item de mão de obra do orçamento. As pessoas ocupam as vagas do cargo e são os profissionais que podem realizar as ações indicadas.</p>'+cargos+'</div>'+
 '<div class="card"><div class="row"><h2 style="margin:0">Prestação de contas da equipe</h2><span class="sp"></span><label class="small" for="mes">Mês</label><select id="mes" data-a="mes" style="width:auto">'+ms.map(x=>'<option value="'+x+'"'+(x===m?' selected':'')+'>'+mesNome(x)+'</option>').join('')+'</select>'+pill(STM[sm][0],STM[sm][1])+(travado(m)?pill('🔒 Mês travado'):'')+'</div><p class="muted small">Para cada pessoa: a situação no mês (trabalhando, férias, afastada…) e o pagamento do salário, de cada encargo e de cada benefício, com os comprovantes. Ao salvar, o valor pago vira um lançamento no item de mão de obra do orçamento; ao enviar, ele entra em análise e aparece no realizado do mês.</p>'+
 '<div class="tw"><table><thead><tr><th>Pessoa</th><th>Situação no mês</th><th>Pagamentos comprovados</th><th class="n">Pago</th><th>Lançamento no orçamento</th><th></th></tr></thead><tbody>'+(linhas||'<tr><td colspan="6" class="muted">Nenhuma pessoa ativa neste mês.</td></tr>')+'</tbody></table></div><div class="row" style="margin-top:10px">'+acao+'</div></div>';
}

/* ---------- cadastro: resumo dos cargos ---------- */
function stCadHtml(){
 const its=moItens();
 return'<h3 style="margin-top:12px">Equipe (staff)</h3>'+(its.length?'<div class="tw"><table><thead><tr><th>Cargo</th><th class="n">Vagas</th><th>Regime</th><th class="n">Custo mensal / pessoa</th><th>Funções</th></tr></thead><tbody>'+its.map(i=>'<tr><td><b>'+esc(i.mo.cargo)+'</b><div class="small muted">'+esc(i.nome)+'</div></td><td class="n">'+stOcupI(i.id)+' / '+i.mo.qtd+'</td><td>'+esc(i.mo.regime)+'</td><td class="n">'+stMv(custoUnit(i.mo))+'</td><td class="small">'+(esc(i.mo.func)||'—')+'</td></tr>').join('')+'<tr><td><b>Total</b></td><td class="n"><b>'+stOcup()+' / '+stMax()+'</b></td><td colspan="3"></td></tr></tbody></table></div>':'<span class="muted small">Nenhum cargo.</span>')+'<p class="small muted" style="margin:4px 0 0">Os cargos são itens do tipo <b>mão de obra</b> no Orçamento: lá se definem vagas, regime, salário, encargos, benefícios, funções e ações.</p>';
}

/* ---------- campos de mão de obra no formulário do item do orçamento ---------- */
function listaTxt(a){return(a||[]).map(x=>x.nome+': '+(x.pct?String(x.valor).replace('.',',')+'%':String(x.valor).replace('.',','))).join('\n')}
function parseLista(txt,er,rot,pctOk,old){const o=[];txt.split('\n').map(x=>x.trim()).filter(Boolean).forEach((l,ix)=>{const k=l.lastIndexOf(':'),nm=(k>0?l.slice(0,k):l).trim(),raw=(k>0?l.slice(k+1):'').trim(),pct=pctOk&&/%$/.test(raw),v=parseFloat(raw.replace('%','').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'))||0;if(!nm||!(v>0))er.push(rot+' inválido: “'+l+'”. Use “nome: valor”'+(pctOk?' ou “nome: 8%”':'')+'.');else{const ant=(old||[]).find(x=>x.nome.toLowerCase()===nm.toLowerCase());o.push({id:ant?ant.id:rot[0].toLowerCase()+Date.now()%100000+'_'+ix,nome:nm,valor:v,pct})}});return o}
function moCampos(it){
 const x=it&&it.mo||{cargo:'',qtd:1,regime:'CLT',sal:'',enc:[],ben:[],func:'',acoes:[],obs:''};
 return'<label class="chk" style="margin-top:8px"><input type="checkbox" id="imo"'+(it&&it.mo?' checked':'')+'> <span><b>Item de mão de obra (equipe / staff)</b> — o valor mensal é calculado pelo cargo; as pessoas e a prestação mensal ficam na aba Equipe.</span></label>'+
 '<div id="mow" style="display:none;border:1px solid var(--line);border-radius:10px;padding:4px 12px 10px;margin-top:4px"><div class="row"><div style="flex:2;min-width:180px"><label class="f" for="mc">Cargo / função</label><input id="mc" value="'+esc(x.cargo)+'" placeholder="Ex.: Instrutor(a) de futebol"></div><div style="flex:1;min-width:90px"><label class="f" for="mq">Vagas</label><input id="mq" type="number" min="1" step="1" value="'+x.qtd+'"></div><div style="flex:1;min-width:130px"><label class="f" for="mr">Regime</label><select id="mr">'+VINC.map(v=>'<option'+(v===x.regime?' selected':'')+'>'+v+'</option>').join('')+'</select></div><div style="flex:1;min-width:120px"><label class="f" for="msl">Salário (R$)</label><input id="msl" type="number" min="0" step="0.01" value="'+x.sal+'"></div></div>'+
 '<div class="row"><div style="flex:1;min-width:200px"><label class="f" for="me">Encargos (um por linha)</label><textarea id="me" rows="3" placeholder="FGTS: 8%&#10;INSS patronal: 20%">'+esc(listaTxt(x.enc))+'</textarea></div><div style="flex:1;min-width:200px"><label class="f" for="mb">Benefícios (um por linha)</label><textarea id="mb" rows="3" placeholder="Vale-transporte: 220&#10;Vale-refeição: 660">'+esc(listaTxt(x.ben))+'</textarea></div></div><div class="small muted">Encargos aceitam percentual sobre o salário (“FGTS: 8%”) ou valor fixo.</div>'+
 '<label class="f" for="mfu">Funções / atribuições</label><textarea id="mfu" rows="2">'+esc(x.func)+'</textarea>'+
 '<label class="f">Ações do plano de trabalho que este cargo realiza</label><div>'+(D.acoes.map(a=>'<label class="chk" style="border:0;padding:2px 0"><input type="checkbox" class="mac" value="'+a.id+'"'+((x.acoes||[]).includes(a.id)?' checked':'')+'> '+esc(a.nome)+'</label>').join('')||'<span class="small muted">Nenhuma ação no plano.</span>')+'</div>'+
 '<label class="f" for="mob">Observações</label><textarea id="mob" rows="2" placeholder="Formação exigida, jornada…">'+esc(x.obs)+'</textarea><div id="mcalc" class="small" style="margin-top:6px"></div></div>';
}
function moCalc(){
 const on=$('#imo')&&$('#imo').checked;if(!$('#mow'))return false;
 $('#mow').style.display=on?'':'none';const cw=$('#icw');if(cw)cw.style.display=on?'none':'';
 $('#io').readOnly=!!on;$('#im').disabled=!!on;
 if(!on)return false;
 $('#im').value='mensal';
 const er=[],sal=parseFloat($('#msl').value)||0,q=parseInt($('#mq').value,10)||0,enc=parseLista($('#me').value,er,'Encargo',true),ben=parseLista($('#mb').value,er,'Benefício',false),u=custoUnit({sal,enc,ben});
 $('#io').value=q&&u?Math.round(q*u*100)/100:'';
 $('#mcalc').innerHTML=er.length?'<span class="bad">'+esc(er[0])+'</span>':'Por pessoa: <b>'+brl(u)+'</b> (salário '+brl(sal)+' + encargos '+brl(sum(enc.map(e=>encVal(e,sal))))+' + benefícios '+brl(sum(ben.map(b=>b.valor)))+') × '+q+' vaga(s) = <b>'+brl(q*u)+' por mês</b>';
 return true;
}
function moLer(er,id){
 const ex=id?moRaw(id):null,old=ex&&ex.mo||{},c=$('#mc').value.trim(),q=parseInt($('#mq').value,10),sal=parseFloat($('#msl').value)||0;
 if(!c)er.push('Informe o cargo / função do item de mão de obra.');if(!(q>=1))er.push('Informe o número de vagas (1 ou mais).');if(!(sal>0))er.push('Informe o salário do cargo.');
 if(id&&q<stOcupI(id))er.push('Há '+stOcupI(id)+' pessoa(s) ativa(s) neste cargo: registre desligamentos antes de reduzir as vagas para '+q+'.');
 const enc=parseLista($('#me').value,er,'Encargo',true,old.enc),ben=parseLista($('#mb').value,er,'Benefício',false,old.ben);
 return{cargo:c,qtd:q,regime:$('#mr').value,sal,enc,ben,func:$('#mfu').value.trim(),acoes:[...document.querySelectorAll('.mac:checked')].map(x=>x.value),obs:$('#mob').value.trim()};
}

/* ---------- pessoa ---------- */
function stForm(id,iid){
 const p=id?D.equipe.find(x=>x.id===id):null,its=moItens(),sel=p?p.item:iid;
 const base=p||(itemDe(sel)?Object.assign({},itemDe(sel).mo,{acoes:itemDe(sel).mo.acoes}):{sal:'',enc:[],ben:[],acoes:[]});
 modal(p?'Editar pessoa da equipe':'Nova pessoa da equipe','<div id="le"></div><label class="f" for="sn">Nome completo</label><input id="sn" value="'+esc(p?p.nome:'')+'"><label class="f" for="sg">Cargo (item de mão de obra)</label><select id="sg">'+(sel?'':'<option value="">Selecione…</option>')+its.map(i=>{const l=i.mo.qtd-stOcupI(i.id,id),meu=p&&p.item===i.id;return'<option value="'+i.id+'"'+(i.id===sel?' selected':'')+(l<=0&&!meu?' disabled':'')+'>'+esc(i.mo.cargo)+' — '+(meu?'cargo atual':l>0?l+' vaga(s) livre(s)':'sem vaga')+'</option>'}).join('')+'</select><div class="small muted">Ao trocar o cargo, salário, encargos, benefícios e ações vêm do previsto no orçamento e podem ser ajustados ao contrato real.</div>'+
 '<div class="row"><div style="flex:1;min-width:130px"><label class="f" for="sa">Admissão</label><input type="date" id="sa" value="'+(p?p.adm:'')+'"></div>'+(p?'<div style="flex:1;min-width:130px"><label class="f" for="sd">Desligamento (se houver)</label><input type="date" id="sd" value="'+(p.deslig||'')+'"></div>':'')+'<div style="flex:1;min-width:130px"><label class="f" for="ss">Salário (R$)</label><input type="number" step="0.01" min="0" id="ss" value="'+base.sal+'"></div></div>'+
 '<div class="row"><div style="flex:1;min-width:200px"><label class="f" for="se">Encargos</label><textarea id="se" rows="3">'+esc(listaTxt(base.enc))+'</textarea></div><div style="flex:1;min-width:200px"><label class="f" for="sb">Benefícios</label><textarea id="sb" rows="3">'+esc(listaTxt(base.ben))+'</textarea></div></div><div class="small muted">Cada salário, encargo e benefício vira um item a comprovar todo mês.</div>'+
 '<label class="f">Ações que esta pessoa pode realizar</label><div id="sac">'+D.acoes.map(a=>'<label class="chk" style="border:0;padding:2px 0"><input type="checkbox" class="sac" value="'+a.id+'"'+((base.acoes||[]).includes(a.id)?' checked':'')+'> '+esc(a.nome)+'</label>').join('')+'</div>'+
 '<label class="f" for="so">Observações</label><textarea id="so" rows="2">'+esc(p?p.obs||'':'')+'</textarea><div class="small muted">CPF, endereço e dados bancários não ficam neste cadastro.</div>','<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="st-salvar" data-id="'+(id||'')+'">Salvar</button>');
}
function stCargoPre(){const i=itemDe($('#sg').value);if(!i)return;$('#ss').value=i.mo.sal;$('#se').value=listaTxt(i.mo.enc);$('#sb').value=listaTxt(i.mo.ben);document.querySelectorAll('.sac').forEach(c=>c.checked=(i.mo.acoes||[]).includes(c.value))}

/* ---------- prestação mensal da pessoa ---------- */
function stpForm(pid,m){
 const p=D.equipe.find(x=>x.id===pid),r=stReg(pid,m),l=stLanc(pid,m),ed=stPode(p,m),an=has('staff_analisa')&&l&&l.st==='lancado',it=pesItens(p);
 M={sp:{pid,m},arq:r.arq.map(a=>Object.assign({},a)),ed};
 const dis=ed?'':' disabled';
 const linha=i=>{const x=r.pago[i.k]||{};return'<tr><td>'+esc(i.nome)+'<div class="small muted">previsto '+stMv(i.prev)+'</div></td><td><input class="spx" type="number" step="0.01" min="0" id="spv_'+i.k+'" value="'+(x.v!=null&&!x.nd?x.v:'')+'"'+dis+' style="min-width:95px"></td><td><input class="spx" type="date" id="spd_'+i.k+'" value="'+(x.nd?'':x.d||'')+'"'+dis+'></td><td><label class="small" style="white-space:nowrap"><input type="checkbox" class="spx" id="spn_'+i.k+'"'+(x.nd?' checked':'')+dis+'> não houve</label></td><td id="sst_'+i.k+'"></td></tr>'};
 const grupo=g=>{const a=it.filter(i=>i.g===g);return a.length?'<tr><td colspan="5" style="background:var(--surface2);font-weight:700;font-size:12px;text-transform:uppercase;letter-spacing:.04em">'+g+'</td></tr>'+a.map(linha).join(''):''};
 const sitSel='<div class="row"><div style="flex:2;min-width:200px"><label class="f" for="sit">Situação no mês</label><select id="sit" class="spx"'+dis+'>'+Object.keys(SIT).map(k=>'<option value="'+k+'"'+(k===r.sit?' selected':'')+'>'+SIT[k][0]+'</option>').join('')+'</select></div><div style="flex:1;min-width:130px" class="sitw"><label class="f" for="sit1">De</label><input type="date" id="sit1" class="spx" value="'+(r.sitIni||'')+'"'+dis+'></div><div style="flex:1;min-width:130px" class="sitw"><label class="f" for="sit2">Até</label><input type="date" id="sit2" class="spx" value="'+(r.sitFim||'')+'"'+dis+'></div></div><div class="sitw"><label class="f" for="sitm">Motivo / detalhes</label><input id="sitm" class="spx" value="'+esc(r.sitMot||'')+'"'+dis+' placeholder="Ex.: atestado de 5 dias; CID não é necessário"></div><div id="sst_sit" class="small" style="margin-top:4px"></div>';
 const it0=itemDe(p.item);
 modal(p.nome+' · '+mesNome(m),'<div class="row">'+(l?'<span class="small">Lançamento <b>'+l.id+'</b> no orçamento ('+esc(it0.vnome.replace('Verba ',''))+' › '+esc(it0.nome)+')</span>'+pill(ST[l.st][0],ST[l.st][1]):'<span class="small muted">O lançamento no orçamento ('+esc(it0.vnome.replace('Verba ',''))+' › '+esc(it0.nome)+') é gerado ao salvar.</span>')+'<span class="sp"></span><span class="small muted">'+esc(it0.mo.cargo)+' · '+esc(it0.mo.regime)+'</span></div>'+
 (l&&l.parecer?'<div class="alert '+(l.st==='devolvido'?'bad':'info')+'">Parecer do analista: '+esc(l.parecer)+'</div>':'')+
 (ed?'':'<div class="alert info">'+(travado(m)?'Mês travado: não aceita alterações.':l&&l.st==='lancado'?'Em análise: aguarde o parecer do analista.':l&&l.st==='aprovado'?'Prestação aprovada.':'Seu perfil só consulta esta tela.')+'</div>')+'<div id="le"></div>'+sitSel+
 '<div class="tw" style="margin-top:10px"><table><thead><tr><th>Item</th><th>Valor pago (R$)</th><th>Data do pagamento</th><th></th><th>Situação</th></tr></thead><tbody>'+grupo('Salário')+grupo('Encargos')+grupo('Benefícios')+'</tbody></table></div><div class="small muted">Marque “não houve” quando não há pagamento no mês (ex.: afastado pelo INSS, benefício suspenso); explique na observação.</div>'+
 (ed?'<label class="f">Anexar comprovantes</label><div class="row"><select id="sft" style="width:auto"><option value="sit">Situação no mês — atestado, aviso de férias…</option>'+it.map(i=>'<option value="'+i.k+'">'+esc(i.g+' · '+i.nome+(i.k==='sal'?' — holerite / comprovante':' — comprovante / guia'))+'</option>').join('')+'</select><input type="file" id="sfi" multiple style="flex:1;min-width:150px"></div>':'')+'<div id="sfl" style="margin-top:6px"></div>'+
 '<label class="f" for="sob">Observação</label><textarea id="sob" rows="2"'+dis+'>'+esc(r.obs||'')+'</textarea>'+
 (an?'<label class="f" for="spar">Parecer do analista</label><textarea id="spar" rows="2" placeholder="Obrigatório para devolver"></textarea>':''),
 '<button class="btn" data-a="fechar">'+(ed?'Cancelar':'Fechar')+'</button>'+(ed?'<button class="btn p" data-a="stp-salvar">'+(l&&l.st==='devolvido'?'Salvar e reenviar':'Salvar')+'</button>':'')+(an?'<button class="btn d" data-a="stp-devolver">Devolver</button><button class="btn p" data-a="stp-aprovar">Aprovar</button>':''));
 stLive();stFileList();
}
function stLeitura(){const p=D.equipe.find(x=>x.id===M.sp.pid),o={};pesItens(p).forEach(i=>{const nd=$('#spn_'+i.k).checked;o[i.k]=nd?{nd:true}:{v:parseFloat($('#spv_'+i.k).value)||0,d:$('#spd_'+i.k).value}});return{sit:$('#sit').value,sitIni:$('#sit1').value,sitFim:$('#sit2').value,sitMot:$('#sitm').value.trim(),pago:o,arq:M.arq,obs:$('#sob').value.trim()}}
function stLive(){
 if(!M.sp||!$('#sit'))return;const p=D.equipe.find(x=>x.id===M.sp.pid),r=stLeitura(),trab=r.sit==='trab';
 document.querySelectorAll('.sitw').forEach(e=>e.style.display=trab?'none':'');
 const sf=[];if(!trab){if(!r.sitIni||!r.sitFim)sf.push('período');if(!M.arq.some(a=>a.t==='sit'))sf.push(SITDOC[r.sit]);if(r.sit==='outro'&&!r.sitMot)sf.push('motivo')}
 $('#sst_sit').innerHTML=trab?'':sf.length?'<span class="bad">Falta: '+sf.join(', ')+'.</span>':'<span class="ok">✓ situação comprovada</span>';
 pesItens(p).forEach(i=>{const x=r.pago[i.k],el=$('#sst_'+i.k);if(!el)return;['spv_','spd_'].forEach(k=>{const e=$('#'+k+i.k);if(e&&M.ed)e.disabled=!!x.nd});
  if(x.nd){el.innerHTML='<span class="small muted">sem pagamento</span>';return}
  const f=[];if(!(x.v>0))f.push('valor');if(!x.d)f.push('data');if(!M.arq.some(a=>a.t===i.k))f.push('arquivo');
  el.innerHTML=f.length?'<span class="small bad">falta '+f.join(', ')+'</span>':Math.abs(x.v-i.prev)>0.004?'<span class="small" style="color:var(--warn)">✓ difere do previsto</span>':'<span class="ok">✓</span>'});
}
function stFileList(){const el=$('#sfl');if(!el)return;const p=D.equipe.find(x=>x.id===M.sp.pid);el.innerHTML=M.arq.map((x,i)=>'<span class="chip">📎 '+esc(x.n)+' <small>('+esc(stNomeIt(p,x.t))+')</small>'+(M.ed?' <button class="crumb" data-a="srm-arq" data-id="'+i+'" aria-label="Remover">×</button>':'')+'</span>').join('')||'<span class="muted small">Nenhum comprovante anexado.</span>'}
function stAnexa(t){const tp=$('#sft').value;[...t.files].forEach(f=>M.arq.push({n:FN(f),t:tp}));t.value='';stFileList();stLive()}

const STAFF_ACT={
 'st-nova':id=>stForm(null,id),
 'st-edit':id=>stForm(id),
 'st-salvar':id=>{
  const n=$('#sn').value.trim(),it=itemDe($('#sg').value),a=$('#sa').value,s=parseFloat($('#ss').value),dd=$('#sd')?$('#sd').value:'',er=[],p0=id?D.equipe.find(x=>x.id===id):null;
  if(!n)er.push('Informe o nome.');if(!it)er.push('Escolha o cargo.');if(!a)er.push('Informe a data de admissão.');if(!(s>0))er.push('Informe o salário.');
  if(dd&&a&&dd<a)er.push('O desligamento não pode ser antes da admissão.');
  if(it&&!(p0&&p0.item===it.id)&&it.mo.qtd-stOcupI(it.id,id)<=0)er.push('Não há vaga livre neste cargo.');
  const enc=parseLista($('#se').value,er,'Encargo',true,p0&&p0.enc),ben=parseLista($('#sb').value,er,'Benefício',false,p0&&p0.ben);
  if(er.length){$('#le').innerHTML=errs(er);return}
  const dado={nome:n,item:it.id,adm:a,deslig:dd||'',sal:s,enc,ben,acoes:[...document.querySelectorAll('.sac:checked')].map(x=>x.value),obs:$('#so').value.trim()};
  if(p0){const ant=p0.nome+' · '+brl(p0.sal)+(p0.deslig?' · desligado em '+fd(p0.deslig):'');Object.assign(p0,dado);reg('Equipe','Pessoa da equipe alterada: '+n,ant,n+' · '+brl(s)+(dd?' · desligado em '+fd(dd):''))}
  else{D.equipe.push(Object.assign({id:'E'+(D.equipe.length+1)+'_'+Date.now()%1000},dado));reg('Equipe','Pessoa incluída na equipe: '+n+' ('+it.mo.cargo+')')}
  fechar();toast('Equipe atualizada.');render()},
 'stp-abrir':id=>stpForm(id,stMesSel()),
 'srm-arq':id=>{M.arq.splice(+id,1);stFileList();stLive()},
 'stp-salvar':()=>{
  const {pid,m}=M.sp,p=D.equipe.find(x=>x.id===pid),r=stLeitura(),er=[],it=pesItens(p);
  if(r.sit!=='trab'&&r.sitIni&&r.sitFim&&r.sitFim<r.sitIni)er.push('O fim da situação é antes do início.');
  const dif=it.filter(i=>!r.pago[i.k].nd&&r.pago[i.k].v>0&&Math.abs(r.pago[i.k].v-i.prev)>0.004),nd=it.filter(i=>r.pago[i.k].nd);
  if((dif.length||nd.length)&&!r.obs)er.push('Explique na observação: '+dif.map(i=>i.nome+' difere do previsto').concat(nd.map(i=>i.nome+' sem pagamento')).join('; ')+'.');
  it.forEach(i=>{const x=r.pago[i.k];if(!x.nd&&x.d&&x.d>HOJE)er.push(i.nome+': a data do pagamento não pode ser futura.')});
  if(er.length){$('#le').innerHTML=errs(er);return}
  D.staffPC[m+'|'+pid]=r;
  const l0=stLanc(pid,m),dev=l0&&l0.st==='devolvido',full=stComp(p,m).full;
  const l=stSync(p,m,dev&&full?'lancado':null,dev&&full?'Corrigiu e reenviou':'Atualizou comprovantes da equipe',stComp(p,m).ok+' de '+stComp(p,m).tot+' itens');
  reg('Equipe','Prestação de '+p.nome+' em '+mesNome(m)+' salva → lançamento '+l.id+' ('+brl(l.valor)+')');
  fechar();toast(dev&&full?'Corrigido e reenviado ao analista.':'Salvo. Lançamento '+l.id+' atualizado no orçamento.');render()},
 'st-enviar':()=>{const m=stMesSel(),ps=D.equipe.filter(p=>stAtiva(p,m));let n=0;ps.forEach(p=>{const l=stLanc(p.id,m);if(l&&l.st==='rascunho'){l.st='lancado';lg(l,'Lançou','Prestação da equipe enviada');n++}});reg('Equipe','Prestação da equipe de '+mesNome(m)+' enviada ao analista ('+n+' pessoa(s))');toast('Enviada: '+n+' lançamento(s) em análise no orçamento.');render()},
 'stp-aprovar':()=>{const {pid,m}=M.sp,l=stLanc(pid,m);l.st='aprovado';l.parecer=$('#spar').value.trim();lg(l,'Aprovou',l.parecer);reg('Equipe','Prestação de '+D.equipe.find(x=>x.id===pid).nome+' em '+mesNome(m)+' aprovada');fechar();toast('Aprovado.');render()},
 'stp-devolver':()=>{const t=$('#spar').value.trim();if(!t){$('#le').innerHTML=errs(['Escreva no parecer o que deve ser corrigido.']);return}const {pid,m}=M.sp,l=stLanc(pid,m);l.st='devolvido';l.parecer=t;lg(l,'Devolveu',t);reg('Equipe','Prestação de '+D.equipe.find(x=>x.id===pid).nome+' em '+mesNome(m)+' devolvida: '+t);fechar();toast('Devolvido para correção.');render()},
 'st-aprovar-todos':()=>{const m=stMesSel();let n=0;D.equipe.filter(p=>stAtiva(p,m)).forEach(p=>{const l=stLanc(p.id,m);if(l&&l.st==='lancado'){l.st='aprovado';lg(l,'Aprovou','Aprovação da equipe do mês');n++}});reg('Equipe','Prestação da equipe de '+mesNome(m)+': '+n+' aprovação(ões)');toast(n+' aprovado(s).');render()},
 /* integração com outras telas */
 'lanc':id=>{const l=D.lanc.find(x=>x.id===id);if(!l||!l.orig)return'pass';fechar();stpForm(l.orig.pid,l.orig.m)},
 'lanc-edit':id=>{const l=D.lanc.find(x=>x.id===id);if(!l||!l.orig)return'pass';fechar();stpForm(l.orig.pid,l.orig.m)},
 'mais':(id,t)=>{const i=itemDe(id);if(!i||!i.mo)return'pass';fechar();S.mes=t.dataset.m;S.tab='staff';S.orcFull=false;render();window.scrollTo(0,0);toast('Mão de obra: comprove cada pessoa na Equipe; o lançamento é gerado automaticamente.')},
 'st-ir':()=>{S.tab='staff';S.orcFull=false;render();window.scrollTo(0,0)}
};
function stBadge(i){const o=stOcupI(i.id);return' <button class="ed" data-a="st-ir" title="Mão de obra: '+esc(i.mo.cargo)+' — '+o+' de '+i.mo.qtd+' vaga(s) ocupada(s). Abrir a Equipe" style="opacity:1">👥'+o+'/'+i.mo.qtd+'</button>'}

/* ---------- dados de exemplo ---------- */
function stSeed(P){
 const D0=D;D=P;
 const i6=moRaw('I6'),i7=moRaw('I7');
 i6.nome='Instrutores de futebol';i6.docsReq=MODOCS();i6.mo={cargo:'Instrutor(a) de futebol',qtd:2,regime:'PJ',sal:1500,enc:[],ben:[],func:'Planejar e conduzir as aulas, registrar presença e notas, acompanhar o desenvolvimento dos alunos.',acoes:['AC1','AC2','AC3'],obs:'Prestação de serviço (MEI); cada instrutor conduz uma turma.'};
 i7.nome='Gestor(a) do núcleo';i7.docsReq=MODOCS();i7.mo={cargo:'Gestor(a) do núcleo',qtd:1,regime:'CLT',sal:760,enc:[{id:'e1',nome:'FGTS',valor:8,pct:true},{id:'e2',nome:'PIS sobre folha',valor:1,pct:true}],ben:[{id:'b1',nome:'Vale-transporte',valor:171.6}],func:'Coordenar a rotina do núcleo, as famílias e a documentação; 20 horas semanais.',acoes:['AC0','AC4'],obs:'Meio período.'};
 P.lanc=P.lanc.filter(l=>l.id!=='L3'&&l.id!=='L6');
 const cp=x=>JSON.parse(JSON.stringify(x));
 P.equipe=[{id:'E1',item:'I6',nome:'Rodrigo Pires',adm:'2026-09-10',deslig:'',sal:1500,enc:[],ben:[],acoes:['AC1','AC3'],obs:''},
  {id:'E2',item:'I6',nome:'Juliana Castro',adm:'2026-09-10',deslig:'',sal:1500,enc:[],ben:[],acoes:['AC2','AC3'],obs:''},
  {id:'E3',item:'I7',nome:'Marta Nogueira',adm:'2026-09-10',deslig:'',sal:760,enc:cp(i7.mo.enc),ben:cp(i7.mo.ben),acoes:['AC0','AC4'],obs:''}];
 P.staffPC={};
 const arqN=(p,m,nm)=>'004512_05'+m.slice(5)+m.slice(0,4)+'0900_'+nm+'_'+p.nome.split(' ')[0].toLowerCase()+'.pdf';
 const mk=(p,m,o)=>{o=o||{};const r={sit:o.sit||'trab',sitIni:o.ini||'',sitFim:o.fim||'',sitMot:o.mot||'',pago:{},arq:[],obs:o.obs||''};pesItens(p).forEach((i,ix)=>{if(o.so!=null&&ix>=o.so)return;r.pago[i.k]={v:i.prev,d:m+'-05'};r.arq.push({n:arqN(p,m,i.k==='sal'?(p.enc.length?'holerite':'nota_fiscal_servico'):i.nome.toLowerCase().normalize('NFD').replace(/[^a-z]/g,'')),t:i.k})});if(o.sit)r.arq.push({n:arqN(p,m,o.doc),t:'sit'});return r};
 const ids={'E1|2026-09':'L3','E1|2026-10':'L6'};
 [['2026-09','aprovado'],['2026-10','aprovado'],['2026-11',null]].forEach(([m,st])=>P.equipe.forEach(p=>{
  let o=null;if(m==='2026-11'&&p.id==='E2')o={sit:'afast',ini:'2026-11-03',fim:'2026-11-07',mot:'Atestado médico de 5 dias',doc:'atestado'};if(m==='2026-11'&&p.id==='E3')o={so:2};
  P.staffPC[m+'|'+p.id]=mk(p,m,o);
  const l=stSync(p,m,st,st?'Lançou':'Atualizou comprovantes da equipe');if(ids[p.id+'|'+m])l.id=ids[p.id+'|'+m];
  if(st){l.hist=[{q:m+'-05',quem:'Carlos Dias (assistente)',acao:'Lançou',txt:'Prestação da equipe'},{q:m+'-08',quem:'Paula Reis (analista)',acao:'Aprovou',txt:''}];l.parecer='Conferido.'}
 }));
 /* novembro: Rodrigo completo e já enviado (em análise) */
 const lr=stLanc('E1','2026-11');lr.st='lancado';
 P.lanc.sort((a,b)=>(parseInt(a.id.slice(1))||0)-(parseInt(b.id.slice(1))||0));
 D=D0;
}
stSeed(PROJ[0]);
