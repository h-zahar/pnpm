// usage: node run.mjs <pnpm-bin> <outfile> [filter]
import {spawn} from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import {OTHER,childEnv,cmd} from './host.mjs';
const [bin,out,filter]=process.argv.slice(2);
const tag=path.basename(out,'.json');
const base=fs.mkdtempSync(path.join(os.tmpdir(),`lab-${tag}-`));
const store=path.join(os.tmpdir(),`matrix-store-${tag}`);
const env=childEnv(store);
const J=(o)=>JSON.stringify(o,null,2);
const run=(cwd,args)=>new Promise(r=>{const p=spawn(...cmd(bin,[...args,'--reporter=ndjson']),{cwd,env,timeout:120000,killSignal:'SIGKILL',stdio:['ignore','pipe','pipe']});let s='',e='';p.stdout.on('data',d=>s+=d);p.stderr.on('data',d=>e+=d);p.on('close',c=>{
 const ev=[];const other=[];let stats={};
 for(const l of (s+'\n'+e).split('\n')){ if(!l.startsWith('{')){if(l.trim())other.push(l);continue}let o;try{o=JSON.parse(l)}catch{continue}
  if(o.name==='pnpm:root'){const pre=path.relative(fs.realpathSync(cwd),o.prefix).replaceAll('\\','/')||'.';if(o.removed)ev.push(`- ${o.removed.name} ${o.removed.version} [${o.removed.dependencyType}] @${pre}`);if(o.added)ev.push(`+ ${o.added.name} ${o.added.version} [${o.added.dependencyType}] @${pre}`)}
  if(o.name==='pnpm:stats'){if(o.added!=null)stats.added=o.added;if(o.removed!=null)stats.removed=o.removed}
  if(o.level==='error')other.push('ERR '+(o.err?.message||o.message||JSON.stringify(o)).slice(0,200));}
 r({cmd:args.join(' '),code:c,events:ev.sort(),stats,other:c?other.slice(-3):undefined})})});
const ls=(d)=>{try{return fs.readdirSync(d).filter(x=>!x.startsWith('.')).flatMap(x=>x.startsWith('@')?fs.readdirSync(path.join(d,x)).map(y=>x+'/'+y):[x])}catch{return null}};
class P{constructor(n){this.d=path.join(base,n);fs.mkdirSync(this.d,{recursive:true});this.log=[]}
 w(f,c){const p=path.join(this.d,f);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,typeof c==='string'?c:J(c));return this}
 rm(f){fs.rmSync(path.join(this.d,f),{recursive:true,force:true})}
 async r(...a){const x=await run(this.d,a);x.nm=ls(path.join(this.d,'node_modules'));this.log.push(x);return x}
 nm(sub){this.log.push({note:sub+' node_modules',nm:ls(path.join(this.d,sub,'node_modules'))})}}
const pkg=(o={})=>({name:'t',version:'1.0.0',private:true,dependencies:{'is-odd':'3.0.1'},optionalDependencies:{[OTHER[0]]:OTHER[1]},...o});
const BOTH=`supportedArchitectures:\n  os: [darwin, ${process.platform==='darwin'?'win32':process.platform}]\n  cpu: [x64, arm64]\n`;
const S={
 basic:async p=>{p.w('package.json',pkg());await p.r('install');await p.r('add','ms@2.1.2');await p.r('add','-D','is-even@1.0.0');await p.r('remove','ms');await p.r('update');await p.r('install','--force');await p.r('install')},
 rebuildprune:async p=>{p.w('package.json',pkg());await p.r('install');await p.r('rebuild');await p.r('prune');await p.r('dedupe')},
 preNodeModules:async p=>{p.w('package.json',pkg()).w('node_modules/.keep','');await p.r('install')},
 lockNoModules:async p=>{p.w('package.json',pkg());await p.r('install');p.rm('node_modules');await p.r('install');p.rm('node_modules');await p.r('install','--frozen-lockfile')},
 lockPreModules:async p=>{p.w('package.json',pkg());await p.r('install');p.rm('node_modules');p.w('node_modules/.keep','');await p.r('install','--frozen-lockfile')},
 lockOnlyAddModules:async p=>{p.w('package.json',pkg());await p.r('install','--lockfile-only');await p.r('add','ms@2.1.2')},
 frozenAfterChange:async p=>{p.w('package.json',pkg());await p.r('install');const l=fs.readFileSync(p.d+'/pnpm-lock.yaml');await p.r('add','ms@2.1.2');const l2=fs.readFileSync(p.d+'/pnpm-lock.yaml');const m2=fs.readFileSync(p.d+'/package.json');p.w('pnpm-lock.yaml',l+'').w('package.json',pkg());await p.r('install','--frozen-lockfile');p.w('pnpm-lock.yaml',l2+'').w('package.json',m2+'');await p.r('install','--frozen-lockfile')},
 bumpSkipped:async p=>{p.w('package.json',pkg());await p.r('install');await p.r('add','-O',`${OTHER[0]}@${OTHER[2]}`)},
 bumpSkippedEdit:async p=>{p.w('package.json',pkg());await p.r('install');p.w('package.json',pkg({optionalDependencies:{[OTHER[0]]:OTHER[2]}}));await p.r('install')},
 bumpSkippedUpdate:async p=>{p.w('package.json',pkg({optionalDependencies:{[OTHER[0]]:OTHER[1]}}));await p.r('install');await p.r('update','--latest',OTHER[0])},
 removeSkipped:async p=>{p.w('package.json',pkg());await p.r('install');await p.r('remove',OTHER[0])},
 addSkipped:async p=>{p.w('package.json',pkg({optionalDependencies:undefined}));await p.r('install');await p.r('add','-O',`${OTHER[0]}@${OTHER[1]}`);await p.r('add','ms@2.1.2')},
 removeSkippedEdit:async p=>{p.w('package.json',pkg());await p.r('install');p.w('package.json',pkg({optionalDependencies:undefined}));await p.r('install')},
 archDrop:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml',BOTH);await p.r('install');p.rm('pnpm-workspace.yaml');await p.r('install');await p.r('add','ms@2.1.2')},
 archDropAdd:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml',BOTH);await p.r('install');p.rm('pnpm-workspace.yaml');await p.r('add','ms@2.1.2')},
 archDropBump:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml',BOTH);await p.r('install');p.rm('pnpm-workspace.yaml');await p.r('add','-O',`${OTHER[0]}@${OTHER[2]}`)},
 archDropMissingLink:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml',BOTH);await p.r('install');p.rm('pnpm-workspace.yaml');p.rm('node_modules/'+OTHER[0]);await p.r('add','ms@2.1.2')},
 archGain:async p=>{p.w('package.json',pkg());await p.r('install');p.w('pnpm-workspace.yaml',BOTH);await p.r('install');await p.r('add','ms@2.1.2')},
 archGainBump:async p=>{p.w('package.json',pkg());await p.r('install');p.w('pnpm-workspace.yaml',BOTH);await p.r('add','-O',`${OTHER[0]}@${OTHER[2]}`)},
 noOptional:async p=>{p.w('package.json',pkg());await p.r('install');await p.r('install','--no-optional');await p.r('add','ms@2.1.2');await p.r('install')},
 noOptionalLinked:async p=>{p.w('package.json',pkg({optionalDependencies:{[OTHER[0]]:OTHER[1],ms:'2.1.2'}}));await p.r('install');await p.r('install','--no-optional');await p.r('install')},
 prod:async p=>{p.w('package.json',pkg({devDependencies:{ms:'2.1.2'}}));await p.r('install');await p.r('install','--prod');await p.r('install')},
 dev:async p=>{p.w('package.json',pkg({devDependencies:{ms:'2.1.2'}}));await p.r('install');await p.r('install','--dev');await p.r('install')},
 alias:async p=>{p.w('package.json',pkg({optionalDependencies:{fse:`npm:${OTHER[0]}@${OTHER[1]}`}}));await p.r('install');await p.r('add','ms@2.1.2');await p.r('remove','fse')},
 scoped:async p=>{p.w('package.json',pkg({optionalDependencies:{'@rollup/rollup-darwin-arm64':'4.30.0','@rollup/rollup-linux-x64-gnu':'4.30.0'}}));await p.r('install');await p.r('add','ms@2.1.2');await p.r('add','-O','@rollup/rollup-darwin-arm64@4.30.1','@rollup/rollup-linux-x64-gnu@4.30.1')},
 bothGroups:async p=>{p.w('package.json',pkg({dependencies:{'is-odd':'3.0.1',[OTHER[0]]:OTHER[1]}}));await p.r('install');await p.r('add','ms@2.1.2')},
 optToProd:async p=>{p.w('package.json',pkg());await p.r('install');await p.r('add','-P',`${OTHER[0]}@${OTHER[1]}`);await p.r('add','-O',`${OTHER[0]}@${OTHER[1]}`)},
 optAndDev:async p=>{p.w('package.json',pkg({devDependencies:{[OTHER[0]]:OTHER[1]}}));await p.r('install');await p.r('add','ms@2.1.2')},
 engine:async p=>{p.w('package.json',pkg({optionalDependencies:{'e':'file:./e'}})).w('e/package.json',{name:'e',version:'1.0.0',engines:{node:'>=99'}});await p.r('install');await p.r('add','ms@2.1.2')},
 fileDep:async p=>{p.w('package.json',pkg({optionalDependencies:{'e':'file:./e'}})).w('e/package.json',{name:'e',version:'1.0.0',os:['sunos']});await p.r('install');await p.r('add','ms@2.1.2')},
 manualRm:async p=>{p.w('package.json',pkg({dependencies:{'is-odd':'3.0.1',ms:'2.1.2'}}));await p.r('install');p.rm('node_modules/ms');await p.r('remove','ms')},
 manualRmAdd:async p=>{p.w('package.json',pkg({dependencies:{'is-odd':'3.0.1',ms:'2.1.2'}}));await p.r('install');p.rm('node_modules/ms');await p.r('add','is-even@1.0.0')},
 noModulesYaml:async p=>{p.w('package.json',pkg());await p.r('install');p.rm('node_modules/.modules.yaml');await p.r('add','ms@2.1.2')},
 noCurrentLock:async p=>{p.w('package.json',pkg());await p.r('install');p.rm('node_modules/.pnpm/lock.yaml');await p.r('add','ms@2.1.2')},
 userDir:async p=>{p.w('package.json',pkg());await p.r('install');p.w('node_modules/'+OTHER[0]+'/package.json',{name:OTHER[0],version:'9.9.9'});await p.r('add','ms@2.1.2')},
 ws:async p=>{p.w('package.json',{name:'root',version:'1.0.0',private:true}).w('pnpm-workspace.yaml','packages: ["packages/*"]\n').w('packages/a/package.json',pkg({name:'a'})).w('packages/b/package.json',pkg({name:'b'}));await p.r('install');await p.r('--filter','b','add','ms@2.1.2');await p.r('-r','update');p.nm('packages/a')},
 wsFilterInstall:async p=>{p.w('package.json',{name:'root',version:'1.0.0',private:true}).w('pnpm-workspace.yaml','packages: ["packages/*"]\n').w('packages/a/package.json',pkg({name:'a'})).w('packages/b/package.json',pkg({name:'b'}));await p.r('--filter','a','install');await p.r('--filter','b','install');await p.r('install');await p.r('-w','add','ms@2.1.2')},
 wsDedupe:async p=>{p.w('package.json',pkg({name:'root'})).w('pnpm-workspace.yaml','packages: ["packages/*"]\ndedupeDirectDeps: true\n').w('packages/a/package.json',pkg({name:'a'}));await p.r('install');await p.r('--filter','a','add','ms@2.1.2');p.nm('packages/a')},
 wsRemoveProject:async p=>{p.w('package.json',{name:'root',version:'1.0.0',private:true}).w('pnpm-workspace.yaml','packages: ["packages/*"]\n').w('packages/a/package.json',pkg({name:'a'})).w('packages/b/package.json',pkg({name:'b'}));await p.r('install');p.rm('packages/b');await p.r('install')},
 hoistCollide:async p=>{p.w('package.json',pkg({optionalDependencies:{'is-number':`npm:${OTHER[0]}@${OTHER[1]}`}})).w('pnpm-workspace.yaml','shamefullyHoist: true\n');await p.r('install');await p.r('add','ms@2.1.2');await p.r('add','is-even@1.0.0');await p.r('remove','is-number')},
 X_peer:async p=>{p.w('package.json',pkg({dependencies:{ms:'2.1.2'},optionalDependencies:{e:'file:./e'}})).w('e/package.json',{name:'e',version:'1.0.0',os:['sunos'],peerDependencies:{ms:'*'}});await p.r('install');await p.r('add','is-odd@3.0.1');await p.r('add','ms@2.1.3');await p.r('remove','e')},
 X_parentPeer:async p=>{p.w('package.json',pkg({dependencies:{ms:'2.1.2',q:'file:./q'},optionalDependencies:undefined})).w('q/package.json',{name:'q',version:'1.0.0',optionalDependencies:{e:'file:../e',[OTHER[0]]:OTHER[1]}}).w('e/package.json',{name:'e',version:'1.0.0',os:['sunos'],peerDependencies:{ms:'*'}});await p.r('install');await p.r('add','is-odd@3.0.1');await p.r('remove','q')},
 X_dedicated:async p=>{p.w('package.json',{name:'root',version:'1.0.0',private:true}).w('pnpm-workspace.yaml','packages: ["packages/*"]\nsharedWorkspaceLockfile: false\n').w('packages/a/package.json',pkg({name:'a'})).w('packages/b/package.json',pkg({name:'b'}));await p.r('install');await p.r('--filter','b','add','ms@2.1.2');await p.r('-r','add','is-even@1.0.0');await p.r('-r','remove',OTHER[0])},
 X_injected:async p=>{p.w('package.json',{name:'root',version:'1.0.0',private:true}).w('pnpm-workspace.yaml','packages: ["packages/*"]\ninjectWorkspacePackages: true\n').w('packages/a/package.json',pkg({name:'a',dependencies:{b:'workspace:*'}})).w('packages/b/package.json',pkg({name:'b'}));await p.r('install');await p.r('--filter','b','add','ms@2.1.2');await p.r('--filter','a','remove','b')},
 X_fetch:async p=>{p.w('package.json',pkg());await p.r('install','--lockfile-only');await p.r('fetch');await p.r('install','--offline','--frozen-lockfile');await p.r('add','ms@2.1.2')},
 X_deploy:async p=>{p.w('package.json',{name:'root',version:'1.0.0',private:true}).w('pnpm-workspace.yaml','packages: ["packages/*"]\ninjectWorkspacePackages: true\n').w('packages/a/package.json',pkg({name:'a'}));await p.r('install');await p.r('--filter','a','deploy','out');await p.r('--filter','a','deploy','out2','--prod')},
 X_link:async p=>{p.w('package.json',pkg()).w('l/package.json',{name:'l',version:'1.0.0'});await p.r('install');await p.r('add','./l');await p.r('remove','l')},
 X_linkOpt:async p=>{p.w('package.json',pkg({optionalDependencies:{l:'link:./l',[OTHER[0]]:OTHER[1]}})).w('l/package.json',{name:'l',version:'1.0.0'});await p.r('install');await p.r('remove','l');await p.r('remove',OTHER[0])},
 X_shareOwner:async p=>{p.w('package.json',pkg({dependencies:{chokidar:'3.5.3'},optionalDependencies:{[OTHER[0]]:OTHER[1]}}));await p.r('install');await p.r('remove',OTHER[0]);await p.r('remove','chokidar')},
 X_mixedOrphans:async p=>{p.w('package.json',pkg({dependencies:{},optionalDependencies:undefined}));await p.r('add','rollup@4.30.0','sharp@0.33.5','--ignore-scripts');await p.r('add','rollup@4.30.1');await p.r('install','--os','darwin','--cpu','arm64');await p.r('install');await p.r('remove','sharp','rollup')},
 X_archWiden:async p=>{p.w('package.json',pkg({dependencies:{rollup:'4.30.0'},optionalDependencies:undefined})).w('pnpm-workspace.yaml','supportedArchitectures:\n  os: [darwin, linux, win32]\n  cpu: [x64, arm64]\n');await p.r('install');await p.r('add','rollup@4.30.1');p.rm('pnpm-workspace.yaml');await p.r('add','ms@2.1.2');await p.r('remove','rollup')},
 X_ignoredOpt:async p=>{p.w('package.json',pkg());await p.r('install');p.w('pnpm-workspace.yaml',`ignoredOptionalDependencies: ["${OTHER[0]}"]\n`);await p.r('install');await p.r('add','ms@2.1.2')},
 X_failFetch:async p=>{p.w('package.json',pkg({optionalDependencies:{nope:'https://registry.npmjs.org/ms/-/ms-99.0.0.tgz'}}));await p.r('install');await p.r('add','ms@2.1.2')},
 X_wsOrphans:async p=>{p.w('package.json',{name:'root',version:'1.0.0',private:true}).w('pnpm-workspace.yaml','packages: ["packages/*"]\n').w('packages/a/package.json',{name:'a',version:'1.0.0',dependencies:{rollup:'4.30.0'}}).w('packages/b/package.json',{name:'b',version:'1.0.0',dependencies:{rollup:'4.30.0'}});await p.r('install');await p.r('--filter','a','add','rollup@4.30.1');await p.r('--filter','b','add','rollup@4.30.1');await p.r('install','--force');await p.r('-r','remove','rollup')},
 X_vsOnly:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','virtualStoreOnly: true\n');await p.r('install');await p.r('add','ms@2.1.2')},
 X_modulesDir:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','modulesDir: mods\n');await p.r('install');await p.r('add','ms@2.1.2')},
 X_forceIgnores:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','forceIgnoresPlatform: true\n');await p.r('install');await p.r('install','--force');await p.r('add','ms@2.1.2');await p.r('add','is-even@1.0.0')},
 X_loaded:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','nodeLinker: loaded\n');await p.r('install');await p.r('add','ms@2.1.2')},
 gvs:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','enableGlobalVirtualStore: true\n');await p.r('install');await p.r('add','ms@2.1.2');await p.r('add','-O',`${OTHER[0]}@${OTHER[2]}`);await p.r('remove',OTHER[0])},
 pnp:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','nodeLinker: pnp\n');await p.r('install');await p.r('add','ms@2.1.2')},
 pnpSym:async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','nodeLinker: pnp\nsymlink: false\n');await p.r('install');await p.r('add','ms@2.1.2')},
};
for(const k of ['basic','preNodeModules','lockNoModules','bumpSkipped','bumpSkippedEdit','removeSkipped','removeSkippedEdit','addSkipped','archGain','archGainBump','noOptional','prod','noModulesYaml','manualRm','manualRmAdd','optToProd','optAndDev','alias','fileDep']){const f=S[k];S['H_'+k]=async p=>{const w=p.w.bind(p);w('pnpm-workspace.yaml','nodeLinker: hoisted\n');p.w=(f,c)=>w(f,f==='pnpm-workspace.yaml'?'nodeLinker: hoisted\n'+c:c)&&p;await f(p)}}
S.H_archDrop=async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','nodeLinker: hoisted\n'+BOTH);await p.r('install');p.w('pnpm-workspace.yaml','nodeLinker: hoisted\n');await p.r('install');await p.r('add','ms@2.1.2')};
S.H_archDropBump=async p=>{p.w('package.json',pkg()).w('pnpm-workspace.yaml','nodeLinker: hoisted\n'+BOTH);await p.r('install');p.w('pnpm-workspace.yaml','nodeLinker: hoisted\n');await p.r('add','-O',`${OTHER[0]}@${OTHER[2]}`)};
const names=Object.keys(S).filter(n=>!filter||new RegExp(filter).test(n));const res={};let i=0;
await Promise.all(Array.from({length:3},async()=>{while(i<names.length){const n=names[i++];const p=new P(n);try{await S[n](p)}catch(e){p.log.push({error:String(e)})}res[n]=p.log}}));
const sorted={};for(const n of names)sorted[n]=res[n];fs.writeFileSync(out,J(sorted));fs.rmSync(base,{recursive:true,force:true});
