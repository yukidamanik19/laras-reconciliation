const rupiah = n => 'Rp'+n.toLocaleString('id-ID');
const total = rows => rows.reduce((sum,r)=>sum+r.amount,0);
const statuses = {
 wrong:['Salah rekening','#eb7058','ArrowLeftRight'],
 unclear:['Belum teridentifikasi','#e9aa36','Search'],
 diff:['Selisih nominal','#8673db','Scale'],
 double:['Potensi duplikat','#4387ce','Copy'],
 match:['Sesuai','#089985','CircleCheck']
};
const account = a => a==='A'?'A · Utama':'B · Alternatif';
const pad = n => String(n).padStart(2,'0');
function randomSource(seed){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
}
function demoData(){
 const rand=randomSource(128);
 const choose=a=>a[Math.floor(rand()*a.length)];
 const invoices=[],bank=[];
 const date=day=>'2030-06-'+pad(day);
 let seq=0;
 function add(day,clock,name,amount,expected,kind='match',custom={}){
  const id=custom.id||((expected==='A'?'INVA':'INVB')+'-'+(31000+ ++seq));
  const payer=custom.payer||name;
  const product=custom.product||choose(["Paket Alfa","Paket Beta","Paket Gamma"]);
  const issued=date(day-(expected==='A'?Math.floor(rand()*2):Math.floor(rand()*8)));
  if(kind!=='unknown')invoices.push({id,date:issued,name,amount,expected,product});
  const record={id:'TRX-'+pad(day)+String(1000+bank.length),date:date(day),clock,payer,
   amount:kind==='diff'?amount-choose([10000,15000,25000]):amount,
   actual:kind==='wrong'?(expected==='A'?'B':'A'):expected,
   memo:custom.memo||(kind==='unknown'?'BI FAST TRANSFER MASUK':choose(['TRSF E-BANKING CR ','BI-FAST CR ','TRANSFER ONLINE '])+id)};
  bank.push(record);
  if(kind==='double')bank.push({...record,id:record.id+'D',clock:clock.slice(0,3)+pad(+clock.slice(3)+3)});
 }
 const counts=[27,33,31,42,36,29,24,38,46,41,51,34,29,41];
 counts.forEach((count,i)=>{
  const day=14+i;
  for(let j=0;j<count;j++){
   const retail=rand()<0.79;
   const name='DEMO-'+(i+1)+'-'+pad(j)+'-'+choose(['X','Y','Z']);
   const amount=retail?choose([125000,165000,215000,255000,295000]):choose([720000,1280000,990000,580000]);
   let kind='match';
   if(j===1&&i%2===0)kind='wrong';
   if(j===4&&i%3===0)kind='unknown';
   if(j===6&&i%3===1)kind='diff';
   if(j===9&&i%4===1)kind='double';
   if(j===12&&i%3===2)kind='wrong';
   const clock=pad(8+Math.floor(j*11/count))+':'+pad(Math.floor(rand()*56));
   const value=amount;
   add(day,clock,name,value,retail?'A':'B',kind);
  }
 });
 // Handcrafted examples use symbolic, non-person identifiers.
 for (const [id,name] of [['INV-21','VECTOR'],['INV-22','QUARTZ']])
  invoices.push({id,date:date(26),name,amount:145000,expected:'A',product:'Paket A'});
 for (const [id,name] of [['INV-31','ORBIT'],['INV-32','POLAR']])
  invoices.push({id,date:date(25),name,amount:197000,expected:'A',product:'Paket B'});
 add(27,'19:16','UNKNOWN',145000,'A','unknown',{memo:'DEMO'});
 add(27,'19:38','DELTA',640000,'B','wrong',{id:'INV-12'});
 add(27,'19:54','MATRIX NOVA',197000,'A','wrong',{payer:'MATRIX NOV',id:'INV-33',memo:'DEMO'});
 add(27,'20:17','ECHO',118000,'A','wrong',{id:'INV-11'});
 return {bank,invoices};
}
function normalize(s){
 return s.toUpperCase().replace(/\b(PT|CV|UD|TBK)\b/g,' ').replace(/[^A-Z0-9]/g,'');
}
function similarity(a,b){
 a=normalize(a);b=normalize(b);
 if(!a||!b)return 0;
 let row=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const next=[i];
  for(let j=1;j<=b.length;j++)next.push(Math.min(row[j]+1,next[j-1]+1,row[j-1]+Number(a[i-1]!==b[j-1])));
  row=next;
 }
 return 1-row[b.length]/Math.max(a.length,b.length);
}
function features(name,amount,ref,days){
 return [1,name,amount,ref,Math.exp(-Math.abs(days)/7)];
}
function score(weights,x){
 const z=weights.reduce((s,w,i)=>s+w*x[i],0);
 return 1/(1+Math.exp(-z));
}
// Regresi logistik pada contoh pasangan sintetis. Rekening tujuan sengaja
// dikecualikan agar salah rekening tidak memperlemah pencarian invoice.
function train(){
 const rand=randomSource(314159), weights=[0,0,0,0,0], samples=[];
 for(let i=0;i<2400;i++){
  const positive=i%2===0;
  const name=positive?(rand()<0.13?rand()*0.6:0.65+rand()*0.35):(rand()<0.1?0.7+rand()*0.3:rand()*0.55);
  const amount=Number(rand()<(positive?0.9:0.29));
  const ref=Number(rand()<(positive?0.65:0.01));
  samples.push([features(name,amount,ref,rand()*(positive?10:30)),Number(positive)]);
 }
 for(let epoch=0;epoch<26;epoch++){
  const rate=0.07/(1+epoch/6);
  for(const [x,label] of samples){
   const error=label-score(weights,x);
   for(let k=0;k<x.length;k++) weights[k]+=rate*error*x[k];
  }
 }
 return weights;
}
const weights=train();
function reconcile({bank,invoices}){
 const byID=new Map(invoices.map(inv=>[inv.id.toUpperCase(),inv]));
 const amounts=new Map();
 for(const inv of invoices){
  if(!amounts.has(inv.amount))amounts.set(inv.amount,[]);
  amounts.get(inv.amount).push(inv);
 }
 const ordered=[...bank].sort((a,b)=>(a.date+a.clock).localeCompare(b.date+b.clock));
 const used=new Map();
 const result=[];
 for(const t of ordered){
  const words=t.memo.toUpperCase().match(/[A-Z0-9_\/-]+/g)||[];
  const refs=[...new Set(words)].map(w=>byID.get(w)).filter(Boolean);
  const ref=refs.length===1?refs[0]:null;
  if(ref&&!used.has(ref.id)&&ref.date<=t.date&&ref.amount===t.amount)used.set(ref.id,t.id);
  result.push({...t,ref,refs});
 }
 for(const t of result){
  const {ref,refs}=t;
  const pool=refs.length?refs:(amounts.get(t.amount)||[]).filter(inv=>!used.has(inv.id)&&inv.date<=t.date);
  const candidates=pool.map(inv=>{
   const sim=similarity(t.payer,inv.name);
   const days=(Date.parse(t.date)-Date.parse(inv.date))/86400000;
   return {inv,sim,days,value:score(weights,features(sim,Number(inv.amount===t.amount),Number(inv===ref),days))};
  }).sort((a,b)=>b.value-a.value);
  t.options=candidates.slice(0,3);
  const best=candidates[0];
  const likely=!refs.length&&best&&best.sim>=0.72&&best.value>=0.8&&(!candidates[1]||best.value-candidates[1].value>=0.15);
  t.inv=ref||(likely?best.inv:null);
  t.kind='unclear';
  t.reason='Belum ada bukti cukup untuk memilih satu invoice. Minta referensi atau bukti bayar.';
  if(refs.length>1)t.reason='Lebih dari satu referensi ditemukan. Periksa kemungkinan pembayaran gabungan.';
  if(!t.inv)continue;
  const inv=t.inv;
  t.different=inv.expected!==t.actual;
  t.delta=t.amount-inv.amount;
  if(inv.date>t.date){
   t.reason='Pembayaran mendahului tanggal invoice. Periksa kemungkinan uang muka.';
  }else if(used.has(inv.id)&&used.get(inv.id)!==t.id){
   t.kind='double';
   t.reason='Invoice sudah memiliki pembayaran penuh pada '+used.get(inv.id)+'. Periksa apakah ini pembayaran kedua.';
  }else if(t.delta!==0){
   t.kind='diff';
   t.reason='Pembayaran '+(t.delta<0?'kurang ':'lebih ')+rupiah(Math.abs(t.delta))+'. Periksa diskon, cicilan, atau biaya.';
  }else if(t.different){
   t.kind='wrong';
   t.reason=(ref?'Referensi dan nominal cocok. ':'Model mengusulkan invoice ini dari kemiripan nama dan nominal. ')+
    'Dana masuk ke '+account(t.actual)+', sedangkan invoice mengarahkan ke '+account(inv.expected)+'.';
  }else if(ref&&best.sim>=0.74){
   t.kind='match';
   t.reason='Referensi unik, nominal, nama pembayar, dan rekening sesuai dengan invoice.';
  }else t.reason='Periksa identitas pembayar dan referensi sebelum menyetujui pasangan ini.';
 }
 const proposals=result.filter(t=>!t.ref&&t.inv);
 for(const t of proposals)if(proposals.some(other=>other!==t&&other.inv.id===t.inv.id)){
  t.kind='unclear';t.reason='Beberapa mutasi mengarah ke kandidat yang sama. Perlu verifikasi manual.';
 }
 return result.reverse();
}
