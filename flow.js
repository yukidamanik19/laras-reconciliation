const modal=$('modal');
function show(title,body,drawer=false){
 modal.className=drawer?'drawer':'';
 modal.innerHTML='<div class="between modalHead"><h2>'+title+'</h2><button class="ghost" aria-label="Tutup" onclick="modal.close()">'+icon('X')+'</button></div><div class="body">'+body+'</div>';
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
modal.addEventListener('click',e=>{
 const r=modal.getBoundingClientRect();
 if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
});
function row(label,value){return '<div class="row"><span>'+label+'</span><b>'+esc(value)+'</b></div>'}
let selected;
function detail(id){
 const t=rows.find(t=>t.id===id);selected=t;
 const inv=t.inv;
 let html='<div class="between">'+badge(t.kind,!t.ref)+'<small>'+esc(id)+'</small></div><strong class="amount">'+rupiah(t.amount)+'</strong><p>'+esc(t.payer)+' · '+dayName(t.date)+', '+t.clock+' WIB</p>';
 html+='<div class="compare"><div><small>Masuk ke</small><b>'+account(t.actual)+'</b></div>'+icon('ArrowRight')+'<div style="'+(t.different?'background:#fff4ee;border-color:#ffd9c8;color:#ac3823':'')+'"><small>Tujuan invoice</small><b>'+(inv?account(inv.expected):'Belum pasti')+'</b></div></div>';
 html+='<div class="notice"><b>'+icon(t.ref?'ListChecks':'Sparkles')+(t.ref?'Hasil validasi':'Pencocokan AI lokal')+'</b><br>'+esc(t.reason)+(t.different&&t.kind!=='wrong'?'<br>Rekening tujuan juga berbeda.':'')+'</div>';
 html+=row('Berita transfer',t.memo||'Kosong');
 if(inv){
  html+=row('Invoice',inv.id+' · '+dayName(inv.date))+row('Pelanggan',inv.name)+row('Pesanan',inv.product)+row('Nilai tagihan',rupiah(inv.amount));
  html+=row('Kecocokan nama',pct(t.options[0].sim,1));
 }
 if(!t.ref){
  html+='<h3>Kandidat invoice</h3>';
  if(t.options.length)for(const o of t.options)html+=row(o.inv.id+' · '+o.inv.expected,o.inv.name+' · skor '+Math.round(100*o.value)+'/100');
  else html+='<p>Tidak ditemukan invoice terbuka dengan nilai sama.</p>';
  html+='<div class="caption">Skor model memeringkat kandidat berdasarkan nama, nominal, referensi, dan jarak tanggal. Skor bukan peluang pasti. Rekening diperiksa terpisah.</div>';
 }
 if(t.kind!=='match'){
  html+='<hr><h3>Keputusan reviewer</h3>';
  if(closed(t))html+='<p>'+decisions[latest(t).type]+' · '+esc(latest(t).note)+'</p><button onclick="decide(\'reopen\')">Buka kembali</button>';
  else html+='<label for="note">Catatan pemeriksaan</label><textarea id="note" maxlength="450" placeholder="Contoh: Bukti transfer sesuai. Teruskan ke finance."></textarea><div id="noteError" role="alert" class="small danger"></div><div class="actions"><button class="primary" onclick="decide(\'confirm\')">Konfirmasi temuan</button><button onclick="decide(\'reject\')">Tolak temuan</button><button onclick="decide(\'hold\')">Perlu bukti</button></div>';
  html+='<p class="caption">Keputusan hanya mencatat hasil review. Pemindahan dana dan pembukuan dilakukan oleh finance di luar demo.</p>';
 }
 const history=events.filter(e=>e.id===id);
 if(history.length)html+='<h3>Riwayat transaksi ini</h3>'+history.map(e=>'<p><b>'+decisions[e.type]+'</b> · '+esc(e.time)+' · Reviewer<br>'+esc(e.note)+'</p>').join('');
 show('Detail transaksi',html,true);
}
function decide(type){
 const note=$('note')?.value.trim()||'';
 if(!note&&['reject','hold'].includes(type)){
  $('noteError').textContent='Tambahkan alasan untuk keputusan ini.';$('note').focus();return;
 }
 events.unshift({id:selected.id,type,note,time:new Date().toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})+' WIB'});
 if(demo)try{localStorage.setItem(key,JSON.stringify(events))}catch{storage=false}
 modal.close();render();toast(decisions[type]+' · '+selected.id);
}
function resetDemo(){
 show(demo?'Atur ulang demo?':'Kembali ke data simulasi?',(demo?'<p>Seluruh keputusan demo di browser ini akan dihapus. Transaksi awal akan ditampilkan kembali.</p>':'<p>Data impor dan keputusannya akan dilepas. Ekspor laporan terlebih dahulu jika perlu.</p>')+'<div class="actions"><button onclick="modal.close()">Batal</button><button class="primary" onclick="restore()">Lanjutkan</button></div>');
}
function restore(){
 if(demo){try{localStorage.removeItem(key)}catch{} events=[]}
 else{try{events=JSON.parse(localStorage.getItem(key)||'[]')}catch{events=[]}}
 demo=true;data=demoData();rows=reconcile(data);modal.close();go(0);
}
function help(){
 show('Panduan demo · 3 menit','<h3>1. Mulai dari beban kerja</h3><p>Bandingkan total transaksi dengan jumlah yang perlu review. Buka Rincian rekening untuk melihat nilai indikasi per arah. A dan B hanya kode simulasi.</p><h3>2. Tunjukkan pembayaran ECHO</h3><p>Cari INV-11 di Transaksi. Nominal dan referensi sesuai, tetapi Rp118.000 masuk ke B. Tambahkan catatan dan konfirmasi temuan. Buka Riwayat review untuk melihat keputusan.</p><h3>3. Perlihatkan peran AI</h3><p>Cari MATRIX. Nama terpotong dan berita transfer tidak mencantumkan invoice. Model mengusulkan INV-33. Bandingkan dengan UNKNOWN yang memiliki dua kandidat senilai Rp145.000. Pilih Perlu bukti untuk kasus ambigu.</p><h3>4. Serahkan ke finance</h3><p>Ekspor laporan Excel. Keputusan review tidak mengubah mutasi, status pelunasan, atau saldo rekening. Atur ulang demo lewat bagian bawah halaman.</p><hr><h3>Cara kerja dan batasan</h3><p>Aturan memeriksa referensi, nominal, identitas, dan rekening. Jika referensi tidak ada, regresi logistik lokal yang dilatih pada 2.400 pasangan fitur sintetis mengurutkan invoice bernominal sama yang belum dipasangkan melalui referensi. Usulan AI selalu masuk review. Seluruh angka dan nama transaksi adalah simulasi.</p><p>Demo memakai pembayaran masuk satu per satu. Pembayaran gabungan, cicilan, transfer internal, dan pencairan marketplace memerlukan pemeriksaan serta data tambahan. Belum ada validasi dengan data perusahaan.</p>'+(demo?'<button class="primary" onclick="modal.close();go(1);detail(\'TRX-27\'+(1000+data.bank.length-1))">Buka kasus ECHO</button>':''));
}
const headersBank=['id','date','clock','payer','amount','actual','memo'];
const headersInv=['id','date','name','amount','expected','product'];
function exportBook(template=false){
 const book=XLSX.utils.book_new();
 function sheet(name,values,widths){
  const ws=XLSX.utils.aoa_to_sheet(values);
  ws['!cols']=widths.map(wch=>({wch}));
  ws['!autofilter']={ref:ws['!ref']};
  XLSX.utils.book_append_sheet(book,ws,name);
 }
 const raw=template?demoData():data;
 if(!template){
  sheet('Ringkasan',[['Laras',demo?'Simulasi':'Impor'],['Dana masuk (Rp)',total(rows)],['Transaksi',rows.length],['Cocok otomatis',rows.filter(t=>t.kind==='match').length],['Perlu review',rows.filter(pending).length],['Selesai review',rows.filter(closed).length],['Rekening A (Rp)',total(rows.filter(t=>t.actual==='A'))],['Rekening B (Rp)',total(rows.filter(t=>t.actual==='B'))]], [28,24]);
  sheet('Rekonsiliasi',[['ID','Tanggal','WIB','Pengirim','Nominal (Rp)','Rekening','Invoice / usulan','Tujuan','Metode','Status awal','Alasan','Keputusan','Catatan','Skor model / 100','Selisih (Rp)'],...rows.map(t=>[t.id,t.date,t.clock,t.payer,t.amount,t.actual,t.inv?.id||'',t.inv?.expected||'',t.ref?'Referensi':t.inv?'Usulan AI':'Manual',statuses[t.kind][0],t.reason,latest(t)?decisions[latest(t).type]:pending(t)?'Terbuka':'—',latest(t)?.note||'',!t.ref&&t.inv?Math.round(t.options[0].value*100):'',t.delta??''])],[18,15,10,28,18,12,21,12,17,26,78,27,42,19,18]);
  sheet('Rekening',[['Aktual','Jumlah transaksi','Dana masuk (Rp)','Indikasi salah tujuan','Nilai indikasi (Rp)','Dikonfirmasi (Rp)','Perlu review (Rp)'],...breakdown()],[20,20,24,26,23,24,24]);
  sheet('Riwayat',[['Waktu','Reviewer','ID','Keputusan','Catatan'],...events.map(e=>[e.time,'Reviewer',e.id,decisions[e.type],e.note])],[31,14,20,26,55]);
 }
 for(const [name,keys,records] of [['Mutasi',headersBank,raw.bank],['Invoice',headersInv,raw.invoices]])sheet(name,[keys,...records.map(r=>keys.map(k=>r[k]))],[20,15,28,29,18,20,42]);
 XLSX.writeFile(book,template?'Laras-Contoh.xlsx':'Laras-Rekonsiliasi-'+(demo?'Simulasi':'Impor')+'.xlsx');
}
function importPanel(){
 show('Impor data simulasi','<p>Gunakan satu file Excel .xlsx dengan sheet <b>Mutasi</b> berisi penerimaan A dan B, serta sheet <b>Invoice</b> berisi tagihan. Pakai format dari contoh, termasuk nama kolom.</p><button onclick="exportBook(true)">'+icon('Download')+'Unduh contoh Excel</button><h3>Format data</h3><p>Isi tanggal sebagai teks YYYY-MM-DD dan jam HH:MM. Gunakan angka rupiah bulat positif, kode rekening A/B dan ID unik. Maksimal 2.000 baris per sheet dan 3 MB. Gunakan file simulasi tepercaya.</p><input type="file" id="file" accept=".xlsx"><p id="importError" class="danger" role="alert"></p><p>Data diproses di browser. Impor baru mengganti sesi impor beserta keputusannya. Riwayat demo tersimpan terpisah.</p><div class="actions"><button onclick="modal.close()">Batal</button><button class="primary" id="process" onclick="importFile()">Proses rekonsiliasi</button></div>');
}
function readSheet(book,name,keys){
 const sheet=book.Sheets[name];
 if(!sheet)throw Error('Sheet '+name+' tidak ditemukan.');
 const range=XLSX.utils.decode_range(sheet['!ref']||'A1');
 if(range.e.r>2000||range.e.c>24)throw Error('Sheet terlalu besar.');
 const [headers,...values]=XLSX.utils.sheet_to_json(sheet,{header:1,raw:true,defval:'',blankrows:false});
 if(!values.length||keys.some(k=>headers.indexOf(k)<0))throw Error('Periksa isi dan nama kolom sheet '+name+'.');
 const ids=new Set();
 return values.map((cells,i)=>{
  const r=Object.fromEntries(keys.map(k=>[k,String(cells[headers.indexOf(k)]).trim()]));
  const invalid=field=>{throw Error(name+' baris '+(i+2)+' • periksa '+field+'.')};
  if(!/^[a-z0-9_/-]{3,35}$/i.test(r.id)||ids.has(r.id.toUpperCase()))invalid('ID unik');
  ids.add(r.id.toUpperCase());
  if(!/^\d{4}-\d\d-\d\d$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)invalid('tanggal teks');
  if(!/^[1-9]\d{0,11}$/.test(r.amount))invalid('nominal');
  r.amount=Number(r.amount);
  if(!['A','B'].includes(r.actual||r.expected))invalid('rekening');
  if(name==='Mutasi'&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.clock))invalid('jam teks');
  if(!(r.name||r.payer)||(r.name||r.payer).length>90||String(r.memo||r.product).length>300)invalid('nama atau deskripsi');
  return r;
 });
}
async function importFile(){
 const file=$('file').files[0];
 if(!file||file.size>3000000||!file.name.toLowerCase().endsWith('.xlsx')){$('importError').textContent='Pilih file .xlsx maksimal 3 MB.';return}
 const btn=$('process');btn.disabled=true;
 try{
  const book=XLSX.read(await file.arrayBuffer(),{type:'array',sheetRows:2002,cellHTML:false,cellFormula:false});
  const incoming={bank:readSheet(book,'Mutasi',headersBank),invoices:readSheet(book,'Invoice',headersInv)};
  const computed=reconcile(incoming);
  if(!modal.open||!btn.isConnected)return;
  data=incoming;rows=computed;events=[];demo=false;modal.close();go(0);toast(num(rows.length)+' transaksi selesai diperiksa.');
 }catch(err){if(btn.isConnected){$('importError').textContent='Impor gagal. '+err.message;btn.disabled=false}}
}
render();
function breakdown(){
 return ['A','B'].map(a=>{
  const received=rows.filter(r=>r.actual===a);
  const wrong=received.filter(r=>r.kind==='wrong'&&latest(r)?.type!=='reject');
  const confirmed=wrong.filter(r=>latest(r)?.type==='confirm');
  return [account(a),received.length,total(received),wrong.length,total(wrong),total(confirmed),total(wrong)-total(confirmed)];
 });
}
function impact(){
 const values=breakdown();
 let html='<p>Mutasi masuk ditampilkan sesuai rekening aktual. Nilai indikasi mencakup temuan terbuka dan terkonfirmasi, setelah mengeluarkan temuan yang ditolak.</p>';
 values.forEach(([name,count,value,n,amount,confirmed,open],i)=>{
  html+='<h3>'+name+'</h3>'+row('Dana masuk · '+count+' transaksi',rupiah(value))+row('Indikasi tujuan '+(i?'A':'B')+' · '+n+' transaksi',rupiah(amount))+row('Masih diperiksa',rupiah(open))+row('Terkonfirmasi',rupiah(confirmed))+'<hr>';
 });
 html+='<div class="notice"><b>Total indikasi salah rekening</b><br><strong class="amount">'+rupiah(values[0][4]+values[1][4])+'</strong>Nilai bruto dua arah. Seluruh dana ini sudah tercakup dalam mutasi masuk.</div><p>Hanya mencakup kategori utama salah rekening. Nominal ini tidak menunjukkan kerugian atau instruksi transfer.</p><button class="primary" onclick="modal.close();go(0,\'wrong\')">Lihat antrean salah rekening</button>';
 show('Rincian rekening',html);
}
