/* ---------- desligamento e prestação de contas da rescisão ----------
   Desligar registra data, tipo, aviso prévio e motivo. A vaga fica livre depois da data; a pessoa ainda presta contas do
   mês do desligamento (salário proporcional) e, à parte, da RESCISÃO: valores, documentos conforme o contrato e o
   líquido, que vira um lançamento no centro de custo do cargo (l.orig.resc) e segue o mesmo fluxo de análise. */
const DESTIPO={sjc:'Dispensa sem justa causa',pedido:'Pedido de demissão',jc:'Dispensa por justa causa',acordo:'Acordo entre as partes (CLT, art. 484-A)',termino:'Término do contrato (prazo ou experiência)',encerr:'Encerramento de contrato PJ, autônomo, bolsa ou estágio',outro:'Outro'};
const AVISO={trab:'Trabalhado',inden:'Indenizado',disp:'Dispensado',na:'Não se aplica'};
const ehCLT=p=>moDe(p).regime==='CLT';
const docNome=k=>(DOCCAT.find(d=>d.id===k)||{nome:k}).nome;
const rsDocs=p=>{const x=moDe(p);return(x.resc||resPadrao(x.regime)).map(r=>({k:r.id,nome:r.nome,obrig:!!r.obrig}))};
const rsReg=pid=>(D.staffResc&&D.staffResc[pid])||{data:'',bruto:'',desc:'',liq:'',fgts:'',arq:[],obs:''};
function rsFaltas(p,r){
 r=r||rsReg(p.id);const f=[];
 if(!r.data)f.push('data do pagamento');if(!temNum(r.bruto))f.push('total das verbas rescisórias');if(!temNum(r.desc))f.push('total de descontos');
 if(!(parseFloat(r.liq)>0))f.push('líquido da rescisão');if(ehCLT(p)&&!temNum(r.fgts))f.push('FGTS rescisório e multa');
 rsDocs(p).forEach(d=>{if(d.obrig&&!r.arq.some(a=>a.t===d.k))f.push(d.nome)});
 return f;
}
const rsMes=(p,r)=>((r&&r.data)||p.deslig).slice(0,7);
const rsPode=p=>{const l=stRescL(p.id);return !!(p.deslig&&has('staff_prest')&&!trancado()&&(!l||l.st==='rascunho'||l.st==='devolvido')&&!travado(l?l.orig.m:rsMes(p,rsReg(p.id))))};
const rsCat=p=>{const l=stRescL(p.id);if(l)return l.st;if(!(D.staffResc&&D.staffResc[p.id]))return'sem';return rsFaltas(p).length?'pre':'pro'};
const RSCAT={sem:['Sem prestação',''],pre:['Em preenchimento','warn'],pro:['Pronta para enviar','info'],rascunho:['Pronta para enviar','info'],lancado:['Em análise','warn'],devolvido:['Devolvida','bad'],aprovado:['Aprovada','ok']};

function stRescSync(p,novoSt,acao,txt){
 const r=rsReg(p.id),it=itemDe(p.item);if(!it)return null;const m=rsMes(p,r);
 let l=stRescL(p.id);if(!l){l={id:nidL(),hist:[],st:'rascunho',orig:{pid:p.id,m,resc:true},tipo:'folha',forn:'',cot:null};D.lanc.push(l)}
 l.orig.m=m;
 Object.assign(l,{v:it.vid,i:it.id,data:r.data||p.deslig,desc:'Equipe · '+p.nome+' ('+it.mo.cargo+') · rescisão — '+(DESTIPO[p.desTipo]||'desligamento')+' · líquido',valor:Math.round((parseFloat(r.liq)||0)*100)/100,conta:contaDe(it,verbaDe(it.vid)),cc:ccDe(it,verbaDe(it.vid)),docs:{hol:r.arq.length?1:0},arq:r.arq.map(a=>a.n),arqT:Object.fromEntries(r.arq.map(a=>[a.n,a.t])),eq:{resc:true,bruto:parseFloat(r.bruto)||0,desc:parseFloat(r.desc)||0,fgts:parseFloat(r.fgts)||0}});
 if(novoSt&&novoSt!==l.st)l.st=novoSt;if(acao)lg(l,acao,txt);return l;
}

/* ---------- desligar ---------- */
function stDesForm(pid){
 const p=D.equipe.find(x=>x.id===pid),c=ehCLT(p);
 modal('Desligar — '+p.nome,'<p class="small muted" style="margin-top:0">'+esc(moDe(p).cargo)+' · '+esc(moDe(p).regime)+' · admitido(a) em '+fd(p.adm)+'. Depois da data a vaga fica livre. A pessoa ainda presta contas do mês do desligamento (salário proporcional) e, à parte, da <b>rescisão</b>, na lista de desligados no fim da aba.</p>'+
  '<div class="row"><div style="flex:1;min-width:150px"><label class="f" for="dsd">Data do desligamento *</label><input type="date" id="dsd" value="'+HOJE+'"></div><div style="flex:2;min-width:220px"><label class="f" for="dst">Tipo de desligamento *</label><select id="dst"><option value="">Escolha…</option>'+Object.keys(DESTIPO).filter(k=>c?k!=='encerr':['encerr','termino','outro'].includes(k)).map(k=>'<option value="'+k+'">'+DESTIPO[k]+'</option>').join('')+'</select></div>'+
  (c?'<div style="flex:1;min-width:150px"><label class="f" for="dsa">Aviso prévio</label><select id="dsa">'+Object.keys(AVISO).map(k=>'<option value="'+k+'">'+AVISO[k]+'</option>').join('')+'</select></div>':'')+'</div>'+
  '<label class="f" for="dsm">Motivo / observação *</label><textarea id="dsm" rows="2"></textarea><div id="le"></div>',
  '<button class="btn" data-a="fechar">Cancelar</button><button class="btn d" data-a="st-des-ok" data-id="'+pid+'">Registrar desligamento</button>');
}
function stDesfForm(pid){
 const p=D.equipe.find(x=>x.id===pid);
 modal('Desfazer desligamento — '+p.nome,'<p style="margin-top:0">Use quando o desligamento foi registrado por engano. A pessoa volta a ocupar a vaga, se houver vaga livre no cargo. A prestação da rescisão em preenchimento é descartada (fica no histórico).</p><label class="f" for="dsm">Motivo *</label><textarea id="dsm" rows="2"></textarea><div id="le"></div>',
  '<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="st-desf-ok" data-id="'+pid+'">Desfazer</button>');
}

/* ---------- prestação da rescisão ---------- */
function stRescForm(pid){
 const p=D.equipe.find(x=>x.id===pid),r=rsReg(pid),l=stRescL(pid),ed=rsPode(p),an=has('staff_analisa')&&l&&l.st==='lancado',ds=rsDocs(p),c=ehCLT(p),dis=ed?'':' disabled';
 M={rs:{pid},arq:r.arq.map(a=>Object.assign({},a)),ed};
 const nf=(id,lb,v,h)=>'<div style="flex:1;min-width:150px"><label class="f" for="'+id+'">'+lb+' *</label><input class="rsx" type="number" step="0.01" min="0" id="'+id+'" value="'+(v!==''&&v!=null?v:'')+'"'+dis+'>'+(h?'<div class="small muted">'+h+'</div>':'')+'</div>';
 modal('Rescisão — '+p.nome,'<div class="row"><span class="small">'+esc(moDe(p).cargo)+' · '+esc(moDe(p).regime)+' · admissão '+fd(p.adm)+' · desligamento '+fd(p.deslig)+' · '+esc(DESTIPO[p.desTipo]||'—')+(p.desAviso&&p.desAviso!=='na'?' · aviso '+AVISO[p.desAviso].toLowerCase():'')+'</span><span class="sp"></span>'+(l?'<span class="small">Lançamento <b>'+l.id+'</b></span>'+pill(ST[l.st][0],ST[l.st][1]):'')+'</div>'+
  (l&&l.parecer&&l.st!=='aprovado'?'<div class="alert '+(l.st==='devolvido'?'bad':'info')+'">Parecer do analista: '+esc(l.parecer)+'</div>':'')+
  (ed?'':'<div class="alert info">'+(l&&travado(l.orig.m)?'Mês travado: não aceita alterações.':l&&l.st==='lancado'?'Em análise: aguarde o parecer do analista.':l&&l.st==='aprovado'?'Rescisão aprovada.':'Seu perfil só consulta esta tela.')+'</div>')+
  '<div class="row"><div style="flex:1;min-width:150px"><label class="f" for="rsd">Data do pagamento *</label><input type="date" id="rsd" class="rsx" value="'+(r.data||'')+'"'+dis+'></div>'+nf('rsb','Total das verbas rescisórias (R$)',r.bruto,'saldo de salário, férias, 13º, aviso…')+nf('rsx','Total de descontos (R$)',r.desc)+'</div>'+
  '<div class="row">'+nf('rsl','Líquido da rescisão (R$)',r.liq,'é o valor levado ao orçamento')+(c?nf('rsf','FGTS rescisório e multa (R$)',r.fgts,'recolhido em guia própria'):'')+'</div>'+
  '<h3 style="margin-top:12px">Documentos da rescisão</h3>'+ds.map(d=>'<div class="chk"><span id="rsdc_'+d.k+'"></span>'+esc(d.nome)+' <i class="small muted">'+(d.obrig?'obrigatório':'opcional')+'</i></div>').join('')+
  (ed?'<label class="f">Anexar</label><div class="row"><select id="rst" style="width:auto;max-width:100%">'+ds.map(d=>'<option value="'+d.k+'">'+esc(d.nome)+'</option>').join('')+'<option value="outro">Outro documento</option></select><input type="file" id="rsfi" multiple style="flex:1;min-width:150px"></div>':'')+'<div id="rsal" style="margin-top:6px"></div>'+
  '<label class="f" for="rso">Observação</label><textarea id="rso" rows="2"'+dis+'>'+esc(r.obs||'')+'</textarea><div id="rsfalta" class="small" style="margin-top:6px"></div>'+
  (an?'<label class="f" for="rspar">Parecer do analista</label><textarea id="rspar" rows="2" placeholder="Obrigatório para devolver"></textarea>':'')+'<div id="le"></div>',
  '<button class="btn" data-a="fechar">'+(ed?'Cancelar':'Fechar')+'</button>'+(ed?'<button class="btn" data-a="rs-salvar" data-id="'+pid+'">'+(l&&l.st==='devolvido'?'Salvar e reenviar':'Salvar')+'</button>'+(!l||l.st!=='devolvido'?'<button class="btn p" data-a="rs-salvar" data-id="'+pid+'" data-env="1">Salvar e enviar ao analista</button>':''):'')+
  (an?'<button class="btn d" data-a="rs-devolver" data-id="'+pid+'">Devolver</button><button class="btn p" data-a="rs-aprovar" data-id="'+pid+'">Aprovar</button>':'')+
  (l&&stRecPode(l,l.orig.m)?'<button class="btn" data-a="rs-recolher" data-id="'+pid+'">Recolher para correção</button>':'')+(l&&stReabPode(l,l.orig.m)?'<button class="btn" data-a="rs-reabrir" data-id="'+pid+'">Reabrir para correção</button>':''));
 rsLive();
}
function rsLer(){return{data:$('#rsd').value,bruto:$('#rsb').value,desc:$('#rsx').value,liq:$('#rsl').value,fgts:$('#rsf')?$('#rsf').value:'',arq:M.arq.map(a=>Object.assign({},a)),obs:$('#rso').value.trim()}}
function rsLive(){
 const p=D.equipe.find(x=>x.id===M.rs.pid);if(!p||!$('#rsfalta'))return;const r=rsLer();
 rsDocs(p).forEach(d=>{const el=$('#rsdc_'+d.k);if(el)el.innerHTML=r.arq.some(a=>a.t===d.k)?'<span class="ok">✓</span>':(d.obrig?'<span class="bad">✗</span>':'<span class="muted">○</span>')});
 $('#rsal').innerHTML=M.arq.map((a,i)=>'<span class="chip">📎 '+esc(a.n)+' <small>('+esc(a.t==='outro'?'Outro documento':((rsDocs(D.equipe.find(x=>x.id===M.rs.pid)).find(d=>d.k===a.t)||{nome:docNome(a.t)}).nome))+')</small>'+(M.ed?' <button class="crumb" data-a="srs-arq" data-id="'+i+'" aria-label="Remover">×</button>':'')+'</span>').join('');
 const f=rsFaltas(p,r);$('#rsfalta').innerHTML=f.length?'<span style="color:var(--warn)">Para ficar completa, falta: '+esc(f.join(', '))+'.</span>':'<span class="ok">✓ Prestação da rescisão completa.</span>';
}

/* ---------- lista de desligados (fim da aba Equipe) ---------- */
function vDesligados(){
 const ds=D.equipe.filter(p=>p.deslig).sort((a,b)=>b.deslig.localeCompare(a.deslig)),ger=has('staff_gerir')&&!trancado();
 const pend=ds.filter(p=>!['aprovado'].includes(rsCat(p))).length;
 return'<div class="card"><div class="row"><h2 style="margin:0">Desligados</h2><span class="sp"></span>'+(ds.length?pill(pend?pend+' rescisão(ões) pendente(s)':'Todas as rescisões aprovadas',pend?'warn':'ok'):'')+'</div><p class="small muted" style="margin-top:4px">Pessoas desligadas e a prestação de contas da rescisão. O líquido da rescisão vai ao orçamento no centro de custo do cargo. Para desligar alguém, use “Desligar” na linha da pessoa.</p>'+
  (ds.length?'<div class="tw"><table><thead><tr><th>Pessoa</th><th>Cargo</th><th>Admissão</th><th>Desligamento</th><th>Tipo</th><th>Rescisão</th><th class="n">Líquido</th><th></th></tr></thead><tbody>'+ds.map(p=>{const k=rsCat(p),l=stRescL(p.id),r=rsReg(p.id),pode=rsPode(p);
   return'<tr><td><b>'+esc(p.nome)+'</b>'+(p.desMot?'<div class="small muted">'+esc(p.desMot)+'</div>':'')+'</td><td>'+esc(moDe(p).cargo)+'<div class="small muted">'+esc(moDe(p).regime)+'</div></td><td>'+fd(p.adm)+'</td><td>'+fd(p.deslig)+(p.deslig>HOJE?' '+pill('programado','info'):'')+'</td><td class="small">'+esc(DESTIPO[p.desTipo]||'—')+(p.desAviso&&p.desAviso!=='na'?'<div class="muted">aviso '+AVISO[p.desAviso].toLowerCase()+'</div>':'')+'</td><td>'+pill(RSCAT[k][0],RSCAT[k][1])+(l?' <span class="small">'+l.id+'</span>':'')+'</td><td class="n">'+(parseFloat(r.liq)>0?stMv(parseFloat(r.liq)):'—')+'</td>'+
    '<td style="white-space:nowrap"><button class="btn sm'+(pode&&k!=='rascunho'?' p':'')+'" data-a="rs-abrir" data-id="'+p.id+'">'+(pode?'Prestar contas da rescisão':has('staff_analisa')&&l&&l.st==='lancado'?'Analisar':'Ver')+'</button>'+(ger&&(!l||l.st==='rascunho')?' <button class="btn sm" data-a="st-desfazer" data-id="'+p.id+'">Desfazer</button>':'')+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="alert info">Nenhum desligamento.</div>')+'</div>';
}

Object.assign(STAFF_ACT,{
 'st-desligar':id=>stDesForm(id),
 'st-des-ok':id=>{
  const p=D.equipe.find(x=>x.id===id),d=$('#dsd').value,tp=$('#dst').value,av=$('#dsa')?$('#dsa').value:'na',mot=$('#dsm').value.trim(),er=[];
  if(!d)er.push('Informe a data do desligamento.');else if(d<p.adm)er.push('O desligamento não pode ser antes da admissão ('+fd(p.adm)+').');
  if(!tp)er.push('Escolha o tipo de desligamento.');if(!mot)er.push('Informe o motivo.');
  const dep=D.lanc.filter(l=>l.orig&&!l.orig.resc&&l.orig.pid===id&&d&&l.orig.m>d.slice(0,7)&&l.st!=='rascunho');if(dep.length)er.push('Há prestação mensal enviada depois desta data ('+dep.map(l=>mesNome(l.orig.m)).join(', ')+'). Recolha ou corrija antes.');
  if(er.length){$('#le').innerHTML=errs(er);return}
  Object.assign(p,{deslig:d,desTipo:tp,desAviso:av,desMot:mot});
  D.lanc.filter(l=>l.orig&&!l.orig.resc&&l.orig.pid===id&&l.orig.m>d.slice(0,7)&&l.st==='rascunho').forEach(l=>{D.lanc.splice(D.lanc.indexOf(l),1);reg('Lançamento',l.id+' excluído (rascunho de mês posterior ao desligamento de '+p.nome+')',brl(l.valor),'—')});
  reg('Equipe','Desligamento de '+p.nome+' em '+fd(d)+' ('+DESTIPO[tp]+'): '+mot);fechar();toast(p.nome+' desligado(a). Preste contas da rescisão na lista de desligados.');render()},
 'st-desfazer':id=>stDesfForm(id),
 'st-desf-ok':id=>{
  const p=D.equipe.find(x=>x.id===id),mot=$('#dsm').value.trim(),l=stRescL(id),er=[];
  if(!mot)er.push('Informe o motivo.');if(l&&l.st!=='rascunho')er.push('A rescisão já foi enviada: recolha antes.');
  if(itemDe(p.item)&&itemDe(p.item).mo.qtd-stOcupI(p.item,id)<=0&&p.deslig<=HOJE)er.push('Não há vaga livre no cargo para a pessoa voltar.');
  if(er.length){$('#le').innerHTML=errs(er);return}
  const ant=fd(p.deslig);if(l){D.lanc.splice(D.lanc.indexOf(l),1);reg('Lançamento',l.id+' excluído (rascunho da rescisão; desligamento desfeito)',brl(l.valor),'—')}if(D.staffResc)delete D.staffResc[id];
  Object.assign(p,{deslig:'',desTipo:'',desAviso:'',desMot:''});reg('Equipe','Desligamento de '+p.nome+' desfeito','desligado em '+ant,mot);fechar();toast('Desligamento desfeito.');render()},
 'rs-abrir':id=>stRescForm(id),
 'srs-arq':id=>{M.arq.splice(+id,1);rsLive()},
 'rs-salvar':(id,t)=>{
  const env=!!t.dataset.env,p=D.equipe.find(x=>x.id===id),r=rsLer(),er=[],l0=stRescL(id),dev=l0&&l0.st==='devolvido';
  if(r.data&&r.data>HOJE)er.push('A data do pagamento não pode ser futura.');if(r.data&&r.data<p.adm)er.push('A data do pagamento é antes da admissão.');
  if(['bruto','desc','liq','fgts'].some(k=>r[k]!==''&&parseFloat(r[k])<0))er.push('Os valores não podem ser negativos.');
  if(temNum(r.bruto)&&temNum(r.desc)&&temNum(r.liq)&&Math.abs(parseFloat(r.bruto)-parseFloat(r.desc)-parseFloat(r.liq))>0.01)er.push('O líquido deve ser o total das verbas menos os descontos ('+brl(parseFloat(r.bruto)-parseFloat(r.desc))+').');
  if(travado(rsMes(p,r)))er.push('O mês '+mesNome(rsMes(p,r))+' está travado.');
  if($('#rsfi')&&$('#rsfi').files.length)er.push('Há arquivo escolhido e não enviado: confira a categoria e clique em “Enviar” (ou cancele).');
  if(er.length){$('#le').innerHTML=errs(er);return}
  D.staffResc=D.staffResc||{};D.staffResc[id]=r;const full=!rsFaltas(p,r).length;
  if(env&&!full){stRescSync(p,null,'Atualizou a prestação da rescisão','incompleta');$('#le').innerHTML=errs(['Salvo, mas para enviar falta: '+rsFaltas(p,r).join(', ')+'.']);return}
  const l=stRescSync(p,(dev||env)&&full?'lancado':null,dev&&full?'Corrigiu e reenviou':env?'Lançou':'Atualizou a prestação da rescisão',full?'completa':'incompleta');
  reg('Equipe','Rescisão de '+p.nome+' salva → lançamento '+l.id+' (líquido '+brl(l.valor)+')'+(l.st==='lancado'?' e enviada ao analista':''));
  fechar();toast(l.st==='lancado'?'Rescisão enviada ao analista (lançamento '+l.id+').':'Rescisão salva. Lançamento '+l.id+' em rascunho.');render()},
 'rs-aprovar':id=>{const l=stRescL(id);l.st='aprovado';l.parecer=$('#rspar').value.trim();lg(l,'Aprovou',l.parecer);reg('Equipe','Rescisão de '+D.equipe.find(x=>x.id===id).nome+' aprovada');fechar();toast('Rescisão aprovada.');render()},
 'rs-devolver':id=>{const tx=$('#rspar').value.trim();if(!tx){$('#le').innerHTML=errs(['Escreva no parecer o que deve ser corrigido.']);return}const l=stRescL(id);l.st='devolvido';l.parecer=tx;lg(l,'Devolveu',tx);reg('Equipe','Rescisão de '+D.equipe.find(x=>x.id===id).nome+' devolvida: '+tx);fechar();toast('Rescisão devolvida para correção.');render()},
 'rs-recolher':id=>{const l=stRescL(id);stRecForm(id,l.orig.m,'rec');$('[data-a=stp-recolher-ok]').dataset.r='1'},
 'rs-reabrir':id=>{const l=stRescL(id);stRecForm(id,l.orig.m,'reab');$('[data-a=stp-recolher-ok]').dataset.r='1'}
});
{const lancOrig=STAFF_ACT.lanc,editOrig=STAFF_ACT['lanc-edit'];
 const abre=f=>(id,t)=>{const l=D.lanc.find(x=>x.id===id);if(l&&l.orig&&l.orig.resc){fechar();stRescForm(l.orig.pid);return}return f(id,t)};
 STAFF_ACT.lanc=abre(lancOrig);STAFF_ACT['lanc-edit']=abre(editOrig);}
document.addEventListener('change',e=>{const t=e.target;if(t.id==='rsfi'&&t._go){const tp=$('#rst').value;[...t.files].forEach(f=>M.arq.push({n:FN(f),t:tp}));t.value='';rsLive()}});
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('.mb')&&$('#rsfalta')&&(e.target.classList.contains('rsx')||e.target.id==='rso'))rsLive()});
