const fs=require('node:fs'), assert=require('node:assert/strict'), YAML=require('yaml');
const {labels,order}=require('./groups.json');
const files=['MyClash-Nextin.yaml','MyClash-Nextin-PNG.yaml'];
const regions=['香港','日本','美国','新加坡','台湾'];
const junk='剩余流量|到期时间|订阅更新|expire|traffic';
function build(src){
 const groups=src['proxy-groups'], by=new Map(groups.map(g=>[g.name,g]));
 assert.equal(by.size,groups.length);
 for(const n of Object.keys(labels))assert(by.has(n),'Missing group: '+n);
 const names=new Map(Object.entries(labels));
 const builtins=['DIRECT','REJECT','REJECT-DROP','PASS'];
 for(const g of groups)if(!names.has(g.name)){
   assert(g.type==='select' && g.proxies?.length && !g.filter && !g.use && !g['include-all'] && !g['include-all-proxies'] && !builtins.includes(g.name) && /^[\p{L}\d ._-]{1,48}$/u.test(g.name),'Review new group');
   names.set(g.name,'📌 '+g.name);
 }
 function rename(n){
   if(builtins.includes(n))return n;
   assert(names.has(n),'Unknown group reference: '+n);
   return names.get(n);
 }
 assert.deepEqual(order,['手动选择','自动选择',...regions,'低倍率节点','其他节点'].map(rename));
 const other='(?i)('+regions.map(n=>{
   const f=by.get(n).filter;
   assert(f.startsWith('(?i)(')&&f.endsWith(')')&&by.get(n+'-自动选择').filter===f);
   return f.slice(5,-1)
 }).join('|')+'|'+junk+')';
 const adapted=groups.map(g=>{
   const r={name:rename(g.name),type:g.type};
   assert(['select','url-test'].includes(g.type));
   if(g.name==='直连')return {...r,proxies:['DIRECT']};
   const rest=['其他节点','其他节点-自动选择'].includes(g.name);
   if(rest)Object.assign(r,{'include-all-proxies':true,'exclude-type':'direct','exclude-filter':other});
   if(g.proxies)r.proxies=g.name==='默认代理'?order:g.proxies.map(rename);
   if(!rest&&(g['include-all']||g['include-all-proxies'])){
     r['include-all-proxies']=true;r['exclude-filter']='(?i)('+junk+')';
     if(g.filter)r.filter=g.filter;
   }
   if(g.type==='url-test')Object.assign(r,{url:'https://captive.apple.com',interval:600,lazy:true});
   assert(r.proxies?.length||r['include-all-proxies']);
   return r;
 });
 const index=new Map(adapted.map(g=>[g.name,g]));
 assert.equal(index.size,groups.length);
 const done=new Set(builtins),pending=new Set();
 function visit(n){
   if(done.has(n))return;
   assert(!pending.has(n)&&index.has(n),'Cycle or missing reference: '+n);
   pending.add(n);(index.get(n).proxies||[]).forEach(visit);pending.delete(n);done.add(n);
 }
 index.forEach(g=>visit(g.name));
 assert.deepEqual(index.get(labels['默认代理']).proxies,order);
 for(const n of ['手动选择','自动选择',...regions,'其他节点','其他节点-自动选择'])assert(index.get(labels[n])['include-all-proxies']);
 const used=new Set();
 const rules=src.rules.filter(x=>!x.startsWith('PROCESS-NAME,')).map(x=>{
   const p=x.split(','),i=p.length-(p.at(-1)==='no-resolve'?2:1);
   assert(['RULE-SET','DOMAIN','DOMAIN-SUFFIX','DOMAIN-KEYWORD','IP-CIDR','IP-CIDR6','MATCH','NETWORK'].includes(p[0])&&i===(p[0]==='MATCH'?1:2),'Review rule format');
   if(p[0]==='RULE-SET')used.add(p[1]);
   p[i]=rename(p[i]);return p.join(',');
 });
 assert.equal(rules.filter(x=>x.startsWith('MATCH,')).length,1);
 assert(rules.includes('MATCH,'+labels['漏网之鱼']));
 const providers={};
 for(const [k,v] of Object.entries(src['rule-providers']))if(used.has(k)){
   assert(/^[\w!-]+$/.test(k)&&k!=='__proto__');
   assert(v.type==='http'&&v.format==='mrs'&&['domain','ipcidr'].includes(v.behavior));
   assert(/^https:\/\/fastly\.jsdelivr\.net\/gh\/appshubcc\/bett-rules@meta\/geo\/(geosite|geoip)\/[\w.!@-]+\.mrs$/.test(v.url),'Review provider URL: '+k);
   providers[k]={type:v.type,format:v.format,behavior:v.behavior,url:v.url,interval:86400};
 }
 assert(used.size>=25&&used.size===Object.keys(providers).length,'Missing rule providers');
 const result={'x-nextin':{version:1,mode:'subscription-template'},proxies:[],'proxy-groups':adapted,'rule-providers':providers,rules};
 const text=YAML.stringify(result,{lineWidth:0});
 assert(!/password|secret:|token=|uuid:|subscription-url|https?:\/\/(?!fastly\.jsdelivr\.net\/gh\/appshubcc\/bett-rules@meta\/geo\/|captive\.apple\.com)/i.test(text));
 assert.deepEqual(YAML.parse(text),result);
 return text;
}
const raw=fs.readFileSync(process.argv[2],'utf8');
assert(raw.length<1500000);
const input=YAML.parse(raw,{merge:true,maxAliasCount:10000});
const output=build(input);
const bad=structuredClone(input); bad.rules.unshift('RULE-SET,unknown,默认代理');
assert.throws(()=>build(bad));
const shuffled=structuredClone(input);shuffled['proxy-groups'].reverse();
assert.deepEqual(YAML.parse(build(shuffled))['proxy-groups'].reverse(),YAML.parse(output)['proxy-groups']);
for(const file of files)fs.writeFileSync(file,output);
console.log('Validated groups, order, rules and subscription template');
