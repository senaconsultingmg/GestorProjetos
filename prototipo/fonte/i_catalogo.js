/* ---------- catálogos da empresa ----------
   Valem para todos os projetos. Só quem tem a função catalogo_edit (inicialmente só o administrador; pode ser dada a outros perfis) inclui ou altera.
   O centro de custo guarda uma CÓPIA do que escolheu: mudar o catálogo depois não altera itens nem prestações já feitos.
   Nada é apagado: o que não se usa mais é inativado e some das sugestões. */
const nrm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ');
const docCat=n=>DOCCAT.find(d=>nrm(d.nome)===nrm(n));
const compCat=n=>COMPCAT.find(c=>c.tipo!=='res'&&nrm(c.nome)===nrm(n));
const CATP={c:[],d:[]};
const catIni=()=>{CATP.c=[];CATP.d=[]};
const catMsg=n=>'“'+n+'” não está no catálogo da empresa. Escolha um da lista; só quem tem a função de catálogo (inicialmente o administrador) cadastra novos.';
function catDoc(nome,er){
 nome=String(nome||'').trim();if(!nome)return null;
 const x=docCat(nome);if(x)return x;
 if(!has('catalogo_edit')){er.push(catMsg(nome));return null}
 let p=CATP.d.find(d=>nrm(d.nome)===nrm(nome));
 if(!p){p={id:'dc'+Date.now()%1000000+'_'+CATP.d.length,nome,ativo:true};CATP.d.push(p)}
 return p;
}
function catComp(c,er){
 if(c.tipo==='sal'){if(c.doc)catDoc(c.doc,er);return}
 if(!c.nome)return;
 if(c.tipo==='doc'){catDoc(c.nome,er);return}
 if(c.tipo==='res'){catDoc(c.nome,er);if(!COMPCAT.some(x=>x.tipo==='res'&&nrm(x.nome)===nrm(c.nome))&&has('catalogo_edit')&&!CATP.c.some(x=>nrm(x.nome)===nrm(c.nome)))CATP.c.push({id:'rs'+Date.now()%1000000+'_'+CATP.c.length,tipo:'res',nome:c.nome,doc:c.nome,aplica:'todos',obrig:!!c.obrig,prest:true,pct:false,valor:'',ativo:true});return}
 if(c.doc)catDoc(c.doc,er);
 if(COMPCAT.some(x=>x.tipo!=='res'&&nrm(x.nome)===nrm(c.nome)))return;
 if(!has('catalogo_edit')){er.push(catMsg(c.nome));return}
 if(!CATP.c.some(x=>nrm(x.nome)===nrm(c.nome)))CATP.c.push({id:'cp'+Date.now()%1000000+'_'+CATP.c.length,tipo:c.tipo,nome:c.nome,pct:!!c.pct,valor:c.valor||'',prest:!!c.prest,doc:c.doc||'',obrig:!!c.obrig,ativo:true});
}
function catCommit(){
 CATP.d.forEach(d=>{if(!docCat(d.nome)){DOCCAT.push(d);ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: documento incluído “'+d.nome+'”'})}});
 CATP.c.forEach(c=>{if(!compCat(c.nome)){COMPCAT.push(c);ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: '+CTIPO[c.tipo].toLowerCase()+' incluído “'+c.nome+'”'})}});
 catIni();
}
const catListas=()=>'<datalist id="docl">'+DOCCAT.filter(d=>d.ativo!==false).map(d=>'<option value="'+esc(d.nome)+'">').join('')+'</datalist><datalist id="cmpl">'+COMPCAT.filter(c=>c.ativo!==false).map(c=>'<option value="'+esc(c.nome)+'">'+CTIPO[c.tipo]+'</option>').join('')+'</datalist>';
const calcTxt=c=>c.pct?String(c.valor).replace('.',',')+'% do salário':c.valor?brl(c.valor):'valor do cargo';

/* marca, na linha, o que ainda não existe no catálogo (será incluído ao salvar) */
function catMarca(){
 const ed=has('catalogo_edit');
 document.querySelectorAll('#mrows .mrow').forEach(tr=>{const t=tr.querySelector('.mt').value,n=tr.querySelector('.mn'),d=tr.querySelector('.md'),k=tr.querySelector('.mnv');
  n.setAttribute('list',t==='doc'?'docl':'cmpl');
  const nv=t!=='sal'&&n.value.trim()&&!(t==='doc'?docCat(n.value):compCat(n.value)),dv=t!=='doc'&&d.value.trim()&&!docCat(d.value);
  if(k)k.textContent=nv||dv?(ed?'novo: entra no catálogo ao salvar':'fora do catálogo'):'';if(k)k.className='mnv small '+(nv||dv?(ed?'warn':'bad'):'')});
 document.querySelectorAll('#mrres .rrow').forEach(tr=>{const n=tr.querySelector('.rn'),k=tr.querySelector('.mnv'),nv=n.value.trim()&&!docCat(n.value);k.textContent=nv?(ed?'novo: entra no catálogo ao salvar':'fora do catálogo'):'';k.className='mnv small '+(nv?(ed?'warn':'bad'):'')});
 document.querySelectorAll('#idl .idr').forEach(r=>{const n=r.querySelector('.idn'),k=r.querySelector('.mnv');if(!k)return;const nv=n.value.trim()&&!docCat(n.value);k.textContent=nv?(ed?'novo: entra no catálogo ao salvar':'fora do catálogo'):'';k.className='mnv small '+(nv?(ed?'warn':'bad'):'')});
}

/* modelo de cargo: escolher preenche o centro de custo de mão de obra */
const modCampo=()=>{const ms=MODCAT.filter(m=>m.ativo!==false);return'<div class="row" style="margin-top:6px;align-items:flex-end"><div style="flex:1;min-width:220px"><label class="f" for="mmod">Começar de um modelo de cargo <span class="muted small" style="font-weight:400">(opcional)</span></label><select id="mmod"><option value="">— sem modelo —</option>'+ms.map(m=>'<option value="'+m.id+'">'+esc(m.nome)+'</option>').join('')+'</select></div></div>'};
const modSalvarCampo=()=>has('catalogo_edit')?'<div class="row" style="margin-top:8px;align-items:flex-end"><div style="flex:1;min-width:200px"><label class="f" for="mmn">Salvar este cargo como modelo da empresa</label><input id="mmn" placeholder="Nome do modelo, ex.: Professor(a) CLT 40h"></div><button class="btn sm" data-a="mo-modelo-salvar">Salvar como modelo</button></div>':'';
function modAplica(id){
 const m=MODCAT.find(x=>x.id===id);if(!m)return;const x=m.mo;
 $('#mc').value=x.cargo;$('#mr').value=x.regime;$('#mhd').value=x.hd||'';$('#mhs').value=x.hs||'';$('#mhm').value=x.hm||'';$('#mfu').value=x.func||'';$('#mobs').value=x.obs||'';
 if(!$('#in').value.trim())$('#in').value=x.cargo;
 resPreenche((x.resc||resPadrao(x.regime)).map((r,i)=>Object.assign({},r)));$('#mrres').dataset.tocado='1';
 $('#mrows').innerHTML=x.comp.map((c,i)=>moRow(Object.assign({},c,{id:c.tipo==='sal'?'sal':'c'+Date.now()%100000+'_'+i}))).join('');
 itemForm.calc();toast('Modelo “'+m.nome+'” aplicado. Ajuste o que precisar.');
}
function compAplica(tr){
 const t=tr.querySelector('.mt').value,n=tr.querySelector('.mn').value;if(t==='sal'||t==='doc')return;
 const c=compCat(n);if(!c)return;
 const sel=tr.querySelector('select.mt');if(sel)sel.value=c.tipo;
 if(c.valor!==''&&c.valor!=null)tr.querySelector('.mv').value=c.valor;
 tr.querySelector('.mp').checked=!!c.pct;tr.querySelector('.mpr').checked=!!c.prest;tr.querySelector('.md').value=c.doc||'';tr.querySelector('.mob').checked=!!c.obrig;
}

/* ---------- tela Administração → Catálogos ---------- */
function vCatalogo(){
 const st=S.cx||'comp',tb=[['comp','Componentes de mão de obra'],['res','Rescisão'],['docs','Documentos comprobatórios'],['mod','Modelos de cargo']].map(x=>'<button class="btn sm'+(st===x[0]?' p':'')+'" data-a="cx" data-id="'+x[0]+'">'+x[1]+'</button>').join('');
 const sit=o=>o.ativo===false?pill('Inativo'):pill('Ativo','ok'),tog=(k,o,fixo)=>fixo?'':'<button class="btn sm" data-a="cat-tog" data-k="'+k+'" data-id="'+o.id+'">'+(o.ativo===false?'Reativar':'Inativar')+'</button>';
 let c;
 if(st==='comp')c='<div class="row"><h3 style="margin:0">Encargos e benefícios</h3><span class="sp"></span><button class="btn p sm" data-a="cat-comp-novo">+ Novo componente</button></div><p class="muted small">Ao criar um centro de custo de mão de obra, o nome sugere estes componentes e já traz o cálculo, se presta contas, o documento e se é obrigatório. Tudo pode ser ajustado no cargo.</p><div class="tw"><table><thead><tr><th>Tipo</th><th>Nome</th><th>Cálculo padrão</th><th>Presta contas?</th><th>Documento</th><th>Obrigatório</th><th>Situação</th><th></th></tr></thead><tbody>'+
  COMPCAT.filter(x=>x.tipo!=='res').map(x=>'<tr'+(x.ativo===false?' style="opacity:.6"':'')+'><td>'+CTIPO[x.tipo]+'</td><td><b>'+esc(x.nome)+'</b></td><td>'+calcTxt(x)+'</td><td>'+(x.prest?'Sim':'Não')+'</td><td class="small">'+(esc(x.doc)||'—')+'</td><td>'+(x.obrig?'Sim':'Não')+'</td><td>'+sit(x)+'</td><td style="white-space:nowrap"><button class="btn sm" data-a="cat-comp-edit" data-id="'+x.id+'">Editar</button> '+tog('c',x)+'</td></tr>').join('')+'</tbody></table></div>';
 else if(st==='res')c='<div class="row"><h3 style="margin:0">Rescisão</h3><span class="sp"></span><button class="btn p sm" data-a="cat-res-novo">+ Novo item de rescisão</button></div><p class="muted small">Documentos da prestação de contas do desligamento. Ao criar um centro de custo de mão de obra, entram os que valem para o tipo de contrato; o modelo de cargo pode trazer outra lista. No cargo é possível acrescentar ou retirar itens.</p><div class="tw"><table><thead><tr><th>Documento</th><th>Contrato</th><th>Obrigatório</th><th>Situação</th><th></th></tr></thead><tbody>'+
  COMPCAT.filter(x=>x.tipo==='res').map(x=>'<tr'+(x.ativo===false?' style="opacity:.6"':'')+'><td><b>'+esc(x.nome)+'</b></td><td>'+APLICA[x.aplica||'todos']+'</td><td>'+(x.obrig?'Sim':'Não')+'</td><td>'+sit(x)+'</td><td style="white-space:nowrap"><button class="btn sm" data-a="cat-res-edit" data-id="'+x.id+'">Editar</button> '+tog('c',x)+'</td></tr>').join('')+'</tbody></table></div>';
 else if(st==='docs')c='<div class="row"><h3 style="margin:0">Documentos comprobatórios</h3><span class="sp"></span><button class="btn p sm" data-a="cat-doc-novo">+ Novo documento</button></div><p class="muted small">Lista única: serve para os documentos exigidos nos lançamentos de qualquer centro de custo, para os componentes de mão de obra e para a categoria do arquivo ao anexar.</p><div class="tw"><table><thead><tr><th>Documento</th><th>Situação</th><th></th></tr></thead><tbody>'+
  DOCCAT.map(x=>{const fixo=DOCPAD.some(p=>p.k===x.id);return'<tr'+(x.ativo===false?' style="opacity:.6"':'')+'><td><b>'+esc(x.nome)+'</b>'+(fixo?' <span class="small muted">(padrão dos lançamentos)</span>':'')+'</td><td>'+sit(x)+'</td><td style="white-space:nowrap"><button class="btn sm" data-a="cat-doc-edit" data-id="'+x.id+'">Renomear</button> '+tog('d',x,fixo)+'</td></tr>'}).join('')+'</tbody></table></div>';
 else c='<h3 style="margin:0">Modelos de cargo</h3><p class="muted small">Um modelo guarda um cargo completo (contrato, carga horária, salário, encargos, benefícios e documentos). Para criar, monte o cargo em um centro de custo de mão de obra e use “Salvar como modelo”.</p>'+(MODCAT.length?'<div class="tw"><table><thead><tr><th>Modelo</th><th>Cargo</th><th>Contrato</th><th>Carga horária</th><th class="n">Custo / pessoa</th><th>Componentes</th><th>Rescisão</th><th>Situação</th><th></th></tr></thead><tbody>'+
  MODCAT.map(m=>'<tr'+(m.ativo===false?' style="opacity:.6"':'')+'><td><b>'+esc(m.nome)+'</b></td><td>'+esc(m.mo.cargo)+'</td><td>'+esc(m.mo.regime)+'</td><td class="small">'+(chTxt(m.mo)||'—')+'</td><td class="n">'+brl(custoUnit(m.mo))+'</td><td class="small">'+m.mo.comp.map(x=>esc(x.nome)).join(', ')+'</td><td class="small">'+((m.mo.resc||[]).length)+' item(ns)</td><td>'+sit(m)+'</td><td>'+tog('m',m)+'</td></tr>').join('')+'</tbody></table></div>':'<div class="alert info">Nenhum modelo ainda.</div>');
 return'<div class="crumbs"><button class="crumb" data-a="lista">Projetos</button> / Catálogos da empresa</div><h1>Catálogos da empresa</h1><p class="muted small" style="margin-top:0">Valem para todos os projetos. Inicialmente só o administrador inclui e altera; outros perfis podem receber a função em Acessos → Perfis e funções. Cada centro de custo guarda uma cópia do que usou: mudanças aqui valem para os próximos cadastros e não alteram o que já foi feito.</p><div class="row" style="margin-bottom:10px">'+tb+'</div><div class="card">'+c+'</div>';
}
function compCatForm(id){
 const x=id?COMPCAT.find(c=>c.id===id):{tipo:'enc',nome:'',pct:false,valor:'',prest:true,doc:'',obrig:true};
 modal(id?'Editar componente':'Novo componente','<div class="row"><div style="flex:1;min-width:140px"><label class="f" for="kt">Tipo</label><select id="kt">'+['enc','ben'].map(t=>'<option value="'+t+'"'+(t===x.tipo?' selected':'')+'>'+CTIPO[t]+'</option>').join('')+'</select></div><div style="flex:3;min-width:200px"><label class="f" for="kn">Nome</label><input id="kn" value="'+esc(x.nome)+'" placeholder="Ex.: FGTS, Vale-transporte"></div></div>'+
  '<div class="row"><div style="flex:1;min-width:140px"><label class="f" for="kv">Valor padrão <span class="muted small" style="font-weight:400">(opcional)</span></label><input id="kv" type="number" min="0" step="0.01" value="'+(x.valor===''||x.valor==null?'':x.valor)+'"></div><label class="chk" style="flex:1;min-width:160px;margin-top:22px"><input type="checkbox" id="kp"'+(x.pct?' checked':'')+'> É % do salário</label></div>'+
  '<label class="chk"><input type="checkbox" id="kr"'+(x.prest?' checked':'')+'> Presta contas mensalmente</label><label class="f" for="kd">Documento que comprova</label><input id="kd" list="docl" value="'+esc(x.doc||'')+'" placeholder="Escolha da lista ou digite um novo">'+catListas()+
  '<label class="chk"><input type="checkbox" id="ko"'+(x.obrig?' checked':'')+'> Documento obrigatório</label><div id="le"></div>','<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="cat-comp-salvar" data-id="'+(id||'')+'">Salvar</button>');
}
function resCatForm(id){
 const x=id?COMPCAT.find(c=>c.id===id):{nome:'',aplica:'todos',obrig:true};
 modal(id?'Editar item de rescisão':'Novo item de rescisão','<label class="f" for="kn">Documento</label><input id="kn" list="docl" value="'+esc(x.nome)+'" placeholder="Ex.: Termo de rescisão do convênio médico">'+catListas()+'<label class="f" for="ka">Vale para</label><select id="ka">'+Object.keys(APLICA).map(k=>'<option value="'+k+'"'+(k===(x.aplica||'todos')?' selected':'')+'>'+APLICA[k]+'</option>').join('')+'</select><label class="chk"><input type="checkbox" id="ko"'+(x.obrig?' checked':'')+'> Obrigatório</label><div id="le"></div>','<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="cat-res-salvar" data-id="'+(id||'')+'">Salvar</button>');
}
function docCatForm(id){
 const x=id?DOCCAT.find(d=>d.id===id):{nome:''};
 modal(id?'Renomear documento':'Novo documento comprobatório','<label class="f" for="kn">Nome do documento</label><input id="kn" value="'+esc(x.nome)+'" placeholder="Ex.: Laudo técnico"><p class="small muted">Renomear não altera os centros de custo já criados: eles guardam o nome que usaram.</p><div id="le"></div>','<button class="btn" data-a="fechar">Cancelar</button><button class="btn p" data-a="cat-doc-salvar" data-id="'+(id||'')+'">Salvar</button>');
}

const CAT_ACT={
 'cat':()=>{S.view='catalogos';S.rel=null;render()},
 'cx':id=>{S.cx=id;render()},
 'cat-comp-novo':()=>compCatForm(),
 'cat-comp-edit':id=>compCatForm(id),
 'cat-doc-novo':()=>docCatForm(),
 'cat-res-novo':()=>resCatForm(),
 'cat-res-edit':id=>resCatForm(id),
 'cat-res-salvar':id=>{
  const n=$('#kn').value.trim(),a=$('#ka').value,ob=$('#ko').checked,er=[];catIni();
  if(!n)er.push('Informe o documento.');const o=COMPCAT.find(c=>c.tipo==='res'&&nrm(c.nome)===nrm(n));if(o&&o.id!==id)er.push('Este documento já está na categoria Rescisão.');
  if(n)catDoc(n,er);if(er.length){$('#le').innerHTML=errs(er);return}
  if(id){Object.assign(COMPCAT.find(c=>c.id===id),{nome:n,doc:n,aplica:a,obrig:ob});ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: item de rescisão alterado “'+n+'”'})}else{COMPCAT.push({id:'rs'+Date.now()%1000000,tipo:'res',nome:n,doc:n,aplica:a,obrig:ob,prest:true,pct:false,valor:'',ativo:true});ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: item de rescisão incluído “'+n+'”'})}
  catCommit();fechar();render()},
 'cat-doc-edit':id=>docCatForm(id),
 'cat-comp-salvar':id=>{
  const n=$('#kn').value.trim(),t=$('#kt').value,v=$('#kv').value,pct=$('#kp').checked,pr=$('#kr').checked,dc=$('#kd').value.trim(),ob=$('#ko').checked,er=[];catIni();
  if(!n)er.push('Informe o nome.');const o=compCat(n);if(o&&o.id!==id)er.push('Já existe um componente com esse nome.');
  if(pct&&!(parseFloat(v)>0))er.push('Informe o percentual.');if(ob&&!dc)er.push('Marcado como obrigatório: informe o documento.');if(ob&&!pr)er.push('Marcado como obrigatório: marque também “Presta contas mensalmente”.');
  if(dc)catDoc(dc,er);if(er.length){$('#le').innerHTML=errs(er);return}
  const d={tipo:t,nome:n,pct,valor:v===''?'':parseFloat(v),prest:pr,doc:dc,obrig:ob};
  if(id){Object.assign(COMPCAT.find(c=>c.id===id),d);ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: componente alterado “'+n+'”'})}else{COMPCAT.push(Object.assign({id:'cp'+Date.now()%1000000,ativo:true},d));ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: '+CTIPO[t].toLowerCase()+' incluído “'+n+'”'})}
  catCommit();fechar();render()},
 'cat-doc-salvar':id=>{
  const n=$('#kn').value.trim(),o=docCat(n);
  if(!n||(o&&o.id!==id)){$('#le').innerHTML=errs([!n?'Informe o nome.':'Já existe um documento com esse nome.']);return}
  if(id){const d=DOCCAT.find(x=>x.id===id),ant=d.nome;d.nome=n;ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: documento renomeado “'+ant+'” → “'+n+'”'})}else{DOCCAT.push({id:'dc'+Date.now()%1000000,nome:n,ativo:true});ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: documento incluído “'+n+'”'})}
  fechar();render()},
 'cat-tog':(id,t)=>{const l={c:COMPCAT,d:DOCCAT,m:MODCAT}[t.dataset.k],o=l.find(x=>x.id===id);o.ativo=o.ativo===false;ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: '+(o.ativo?'reativado':'inativado')+' “'+o.nome+'”'});render()},
 'mo-modelo-salvar':()=>{
  if(!has('catalogo_edit'))return;const er=[];catIni();
  const c=$('#mc').value.trim(),nm=$('#mmn').value.trim()||(c+' — '+$('#mr').value);
  if(!c)er.push('Informe o cargo antes de salvar o modelo.');
  const comp=moLerRows(er),resc=resLer(er);
  if(MODCAT.some(m=>nrm(m.nome)===nrm(nm)))er.push('Já existe um modelo chamado “'+nm+'”.');
  if(er.length){$('#le').innerHTML=errs(er);$('#le').scrollIntoView({block:'nearest'});return}
  MODCAT.push({id:'MD'+Date.now()%1000000,nome:nm,ativo:true,mo:{cargo:c,regime:$('#mr').value,hd:parseFloat($('#mhd').value)||'',hs:parseFloat($('#mhs').value)||'',hm:parseFloat($('#mhm').value)||'',comp:JSON.parse(JSON.stringify(comp)),resc:JSON.parse(JSON.stringify(resc)),func:$('#mfu').value.trim(),obs:$('#mobs').value.trim()}});
  catCommit();ACLOG.push({q:HOJE,quem:who(),txt:'Catálogo: modelo de cargo incluído “'+nm+'”'});
  $('#mmod').insertAdjacentHTML('beforeend','<option value="'+MODCAT[MODCAT.length-1].id+'">'+esc(nm)+'</option>');$('#mmn').value='';$('#le').innerHTML='';catMarca();toast('Modelo “'+nm+'” salvo no catálogo da empresa.')}
};
document.addEventListener('change',e=>{
 const t=e.target;if(t.id==='mmod'&&t.value){modAplica(t.value);return}
 if(t.id==='mr'&&$('#mrres')&&!$('#mrres').dataset.tocado){resPreenche(resPadrao(t.value));return}
 if(t.closest&&t.closest('#mrres'))$('#mrres').dataset.tocado='1';
 if(t.classList&&t.classList.contains('mt')&&t.closest('#mrows'))itemForm.calc();
});
document.addEventListener('input',e=>{const t=e.target;if(!t.classList)return;if(t.classList.contains('rn')){$('#mrres').dataset.tocado='1';catMarca();return}if(t.classList.contains('mn')&&t.closest('#mrows')){const tr=t.closest('tr'),c=compCat(t.value);if(c&&tr.dataset.ap!==c.id){tr.dataset.ap=c.id;compAplica(tr);itemForm.calc()}}if(t.classList.contains('mn')||t.classList.contains('md')||t.classList.contains('idn'))catMarca()});
