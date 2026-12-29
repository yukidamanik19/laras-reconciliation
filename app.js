const $=id=>document.getElementById(id);
const icon=name=>icons[name];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dayName=d=>new Date(d+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'});
const num=n=>n.toLocaleString('id-ID');
const pct=(x,y)=>y?(x*100/y).toLocaleString('id-ID',{maximumFractionDigits:1})+'%':'—';
const key='laras.portfolio.demo.v1';
let demo=true,data=demoData(),rows=reconcile(data),events=[],storage=true;
try{events=JSON.parse(localStorage.getItem(key)||'[]')}catch{storage=false}
let view=0,filter='',query='',bankFilter='',page=0,toastTimer;
const titles=['Rekonsiliasi pembayaran','Semua transaksi','Riwayat review'];
const navNames=['Ringkasan','Transaksi','Riwayat review'];
const decisions={confirm:'Temuan dikonfirmasi',reject:'Temuan ditolak',hold:'Perlu bukti',reopen:'Dibuka kembali'};
function latest(t){return events.find(e=>e.id===t.id)}
function closed(t){return ['confirm','reject'].includes(latest(t)?.type)}
function pending(t){return t.kind!=='match'&&!closed(t)}
function toast(message){
 $('toast').hidden=false;$('toast').textContent=message;clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>$('toast').hidden=true,3500);
}
function go(next,f=''){
 view=next;filter=f;query='';bankFilter='';page=0;render();window.scrollTo(0,0);
}
function filterBy(f){
 filter=filter===f?'':f;page=0;
 if(view===0)render();else go(1,filter);
}
function badge(k,proposal=false){
 const colors={wrong:['#b8422c','#fff0e9'],unclear:['#9a6508','#fff6dc'],diff:['#6a50b9','#f2eeff'],double:['#255fad','#eaf3ff'],match:['#087669','#e2f7ee']};
 return '<span class="badge" style="--c:'+colors[k][0]+';--bg:'+colors[k][1]+'">'+icon(statuses[k][2])+(proposal&&k==='wrong'?'Indikasi salah rekening':statuses[k][0])+'</span>';
}
function render(){
 const open=rows.filter(pending),matched=rows.filter(t=>t.kind==='match'),done=rows.filter(closed);
 $('nav').innerHTML=navNames.map((n,i)=>'<button class="'+(view===i?'active':'')+'" onclick="go('+i+')">'+icon(['LayoutDashboard','ArrowLeftRight','History'][i])+n+'</button>').join('');
 $('help').innerHTML=icon('CircleHelp')+' Panduan';
 $('reset').innerHTML=icon('RotateCcw')+(demo?' Atur ulang demo':' Kembali ke demo');
 $('title').textContent=titles[view];
 $('sub').innerHTML='<span class="tag">'+icon('Database')+(demo?'Data simulasi':'Data impor')+'</span>'+icon('CalendarDays')+dayName(rows.at(-1).date)+' – '+dayName(rows[0].date);
 $('actions').innerHTML='<button onclick="importPanel()">'+icon('Upload')+'Impor data</button><button class="primary" onclick="exportBook()">'+icon('Download')+'Ekspor laporan</button>';
 $('saved').textContent=demo?(storage?'Keputusan demo tersimpan di browser ini.':'Penyimpanan browser tidak tersedia. Ekspor sebelum menutup.'):'Impor hanya tersimpan selama sesi ini. Ekspor sebelum menutup.';
 let html='';
 if(view===0){
  const cards=[
   ['Wallet','Dana masuk',rupiah(total(rows)),'<button class="ghost link" style="font-size:12px;height:15px;padding:0;gap:3px" onclick="impact()">Rincian rekening'+icon('ChevronRight')+'</button>','#007e73','#dff5f1'],
   ['ArrowLeftRight','Total transaksi',num(rows.length),num(data.invoices.length)+' invoice pembanding','#366cc9','#e9f1ff'],
   ['CircleCheck','Cocok otomatis',num(matched.length),pct(matched.length,rows.length)+' dari seluruh transaksi','#078360','#e1f7ed'],
   ['ScanSearch','Perlu review',num(open.length),num(done.length)+' selesai direview','#bb681b','#fff0dc']];
  html='<div class="kpis">'+cards.map(([i,title,value,sub,fg,bg])=>'<div class="card kpi"><div class="label"><span class="tile" style="--fg:'+fg+';--bg:'+bg+'">'+icon(i)+'</span>'+title+'</div><strong>'+value+'</strong><small>'+sub+'</small></div>').join('')+'</div>';
  html+='<div class="charts"><section class="card chart"><div class="between"><h2>Volume transaksi</h2><div class="legend"><i class="dot" style="background:#049e91"></i>A · Utama<i class="dot" style="background:#6586dc"></i>B · Alternatif</div></div><div id="plot" class="plot"></div></section>';
  html+='<section class="card chart"><div class="between"><h2>Alasan review</h2><small>Transaksi terbuka</small></div>'+donut(open)+'</section></div>';
 }
 if(view===1)html+='<div class="tabs">'+[['','Semua'],['pending','Perlu review'],['match','Cocok otomatis'],['closed','Selesai direview']].map(([f,n])=>'<button class="'+(filter===f?'active':'')+'" onclick="go(1,\''+f+'\')">'+n+'</button>').join('')+'</div>';
 html+='<section class="card tableCard"><div class="between tools"><div class="flex"><h2>'+['Antrean review','Daftar transaksi','Log keputusan'][view]+'</h2><span class="count" id="count"></span></div><div class="actions"><div class="search">'+icon('Search')+'<input type="search" aria-label="Cari transaksi" placeholder="Cari nama, ID, invoice…" value="'+esc(query)+'" oninput="query=this.value;page=0;table()"></div>';
 if(view!==2)html+='<select id="bankFilter" aria-label="Rekening aktual" onchange="bankFilter=this.value;page=0;table()"><option value="">Semua rekening</option><option value="A">A · Utama</option><option value="B">B · Alternatif</option></select>';
 if(view===0)html+='<select aria-label="Alasan" id="kind" onchange="filter=this.value;page=0;render()"><option value="">Semua alasan</option>'+Object.keys(statuses).slice(0,4).map(k=>'<option value="'+k+'">'+statuses[k][0]+'</option>').join('')+'</select>';
 $('workspace').innerHTML=html+'</div></div><div id="table"></div></section>';
 if($('bankFilter'))$('bankFilter').value=bankFilter;
 if($('kind'))$('kind').value=filter;
 table();plot();
}
function donut(open){
 let offset=0,ring='',buttons='';
 for(const k of Object.keys(statuses).slice(0,4)){
  const n=open.filter(t=>t.kind===k).length,length=100*n/(open.length||1);
  if(n)ring+='<circle cx="50" cy="50" r="41" pathLength="100" stroke="'+statuses[k][1]+'" stroke-dasharray="'+(length-Math.min(0.75,length/4))+' 100" stroke-dashoffset="-'+offset+'"/>';
  offset+=length;
  buttons+='<button class="reason '+(k===filter?'active':'')+'" onclick="filterBy(\''+k+'\')"><i class="dot" style="background:'+statuses[k][1]+'"></i>'+statuses[k][0]+'<b>'+n+'</b></button>';
 }
 return '<div class="donutBody"><div class="ring"><svg viewBox="0 0 100 100" fill="none" stroke-width="12"><circle cx="50" cy="50" r="41" stroke="#edf1f3"/>'+ring+'</svg><div class="center"><b>'+open.length+'</b><small>transaksi</small></div></div><div class="reasons">'+buttons+'</div></div>';
}
function plot(){
 const el=$('plot');if(!el)return;
 const grouped=new Map();
 for(const t of [...rows].reverse()){
  if(!grouped.has(t.date))grouped.set(t.date,{date:t.date,A:0,B:0});
  grouped.get(t.date)[t.actual]++;
 }
 const points=Array.from(grouped.values());
 const w=el.clientWidth,h=el.clientHeight,axis=30,base=h-25;
 const step=Math.max(1,Math.ceil(Math.max(...points.flatMap(p=>[p.A,p.B]))/4));
 const x=i=>points.length===1?w/2:axis+(w-axis-15)*i/(points.length-1);
 const y=v=>base-(base-9)*v/(4*step);
 let svg='<svg role="img" aria-label="Jumlah transaksi menurut tanggal dan rekening">';
 for(let i=0;i<=4;i++){
  svg+='<path d="M'+axis+' '+y(i*step)+' H'+(w-10)+'" stroke="#e3e9ee" stroke-dasharray="3 4"/><text text-anchor="end" x="'+(axis-11)+'" y="'+(y(i*step)+4)+'">'+i*step+'</text>';
 }
 const stride=Math.max(1,Math.ceil(points.length*42/w));
 points.forEach((p,i)=>{
  if(i%stride===0)svg+='<text x="'+x(i)+'" y="'+(h-3)+'" text-anchor="middle">'+dayName(p.date).split(' ').slice(0,2).join(' ')+'</text>';
 });
 for(const [bank,color] of [['A','#049e91'],['B','#6586dc']]){
  const path=points.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p[bank])).join(' ');
  svg+='<defs><linearGradient id="fill'+bank+'" x2="0" y2="1"><stop stop-color="'+color+'" stop-opacity=".17"/><stop offset="1" stop-color="'+color+'" stop-opacity=".01"/></linearGradient></defs><path d="'+path+' L'+x(points.length-1)+' '+base+' H'+x(0)+' Z" fill="url(#fill'+bank+')"/><path d="'+path+'" stroke="'+color+'" fill="none" stroke-width="2.5" stroke-linejoin="round"/>';
  if(points.length<=35)svg+=points.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p[bank])+'" r="3.5" fill="'+color+'" stroke="white" stroke-width="1.5"/>').join('');
 }
 el.innerHTML=svg+'</svg><div class="tip" hidden></div>';
 const tip=el.lastElementChild;
 el.onpointermove=e=>{
  const i=Math.max(0,Math.min(points.length-1,Math.round((e.clientX-el.getBoundingClientRect().left-axis)/(w-axis-15)*(points.length-1))));
  const p=points[i];tip.hidden=false;tip.style.left=Math.max(0,Math.min(w-140,x(i)+8))+'px';
  tip.innerHTML=dayName(p.date)+'<br>A · Utama &nbsp; '+p.A+'<br>B · Alternatif &nbsp; '+p.B;
 };
 el.onpointerleave=()=>tip.hidden=true;
}
window.addEventListener('resize',plot);
function table(){
 const visible=view===2?events.map(e=>({...rows.find(t=>t.id===e.id),event:e})):rows.filter(t=>{
  if(view===0&&!pending(t))return false;
  if(bankFilter&&t.actual!==bankFilter)return false;
  if(filter==='pending')return pending(t);
  if(filter==='closed')return closed(t);
  return !filter||t.kind===filter;
 });
 const list=visible.filter(t=>[t.id,t.payer,t.inv?.id,t.inv?.name,t.memo,t.event?.note].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 $('count').textContent=num(list.length);
 const size=10,max=Math.max(1,Math.ceil(list.length/size));page=Math.min(max-1,page);
 const headers=view===2?['Waktu review','Transaksi','Pembayar','Keputusan','Catatan','Reviewer','']:['Pembayar','Waktu masuk','Nominal','Rekening aktual','Invoice','Hasil pemeriksaan',''];
 let html='<div class="scroll"><table><thead><tr>'+headers.map(h=>'<th class="'+(h==='Nominal'?'num':'')+'">'+h+'</th>').join('')+'</tr></thead><tbody>';
 for(const t of list.slice(page*size,page*size+size)){
  const e=t.event;
  html+='<tr tabindex="0" data-id="'+esc(t.id)+'" onclick="detail(this.dataset.id)" onkeydown="if(event.key===\'Enter\')detail(this.dataset.id)">';
  if(e)html+='<td>'+esc(e.time)+'</td><td>'+esc(t.id)+'</td><td>'+esc(t.payer)+'</td><td>'+decisions[e.type]+'</td><td style="max-width:310px;white-space:normal;overflow-wrap:anywhere">'+esc(e.note||'—')+'</td><td>Reviewer</td>';
  else html+='<td><b>'+esc(t.payer)+'</b><small>'+esc(t.id)+'</small></td><td>'+dayName(t.date).slice(0,-5)+'<small>'+t.clock+' WIB</small></td><td class="num">'+rupiah(t.amount)+'</td><td>'+account(t.actual)+'</td><td>'+esc(t.inv?.id||'—')+(!t.ref&&t.inv?'<small style="color:#007e73">✦ Usulan AI</small>':'')+'</td><td>'+badge(t.kind,!t.ref)+(latest(t)?'<small>'+decisions[latest(t).type]+'</small>':'')+'</td>';
  html+='<td class="muted">'+icon('ChevronRight')+'</td></tr>';
 }
 $('table').innerHTML=html+'</tbody></table></div>'+(!list.length?'<div class="empty">'+(view===2&&!events.length?'Belum ada keputusan. Buka transaksi di antrean review untuk memulai.':'Tidak ada transaksi dalam pilihan ini.')+'</div>':'')+'<div class="between foot"><span>'+(list.length?page*size+1:0)+'–'+Math.min((page+1)*size,list.length)+' dari '+num(list.length)+'</span><div class="actions"><button aria-label="Sebelumnya" '+(!page?'disabled':'')+' onclick="page--;table()">'+icon('ChevronLeft')+'</button>'+ (page+1)+' / '+max+'<button aria-label="Berikutnya" '+(page>=max-1?'disabled':'')+' onclick="page++;table()">'+icon('ChevronRight')+'</button></div></div>';
}
