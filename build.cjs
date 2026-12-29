const fs=require('fs'),lucide=require('lucide');
const read=f=>fs.readFileSync(f,'utf8');
const icons={};
for(const name of 'ArrowLeftRight Search Scale Copy CircleCheck Database CalendarDays Upload Download Wallet ScanSearch ChevronRight ChevronLeft History LayoutDashboard CircleHelp RotateCcw X ArrowRight ListChecks Sparkles'.split(' ')){
 const nodes=lucide[name];
 icons[name]='<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">'+nodes.map(([tag,props])=>'<'+tag+' '+Object.entries(props).map(([key,val])=>key+'="'+val+'"').join(' ')+'/>').join('')+'</svg>';
}
const js=read('engine.js')+'\n'+read('app.js')+'\n'+read('flow.js');
new Function(js);
const html=read('index.html').replace('/*XLSX*/',()=>read('node_modules/xlsx/dist/xlsx.full.min.js').replace(/<\/script/gi,'<\\/script')).replace('/*ICONS*/',()=> 'const icons='+JSON.stringify(icons)+';').replace('/*ENGINE*/',()=>js);
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/Laras.html',html+'\n<!--'+read('node_modules/lucide/LICENSE')+'\n'+read('node_modules/xlsx/LICENSE')+'-->');
