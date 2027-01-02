// Grava a cena em vídeo, quadro a quadro. Uso: node render.mjs <pagina.html> <total> <saida.mp4> | --foto <pagina> <t> <saida.jpg>
import {createRequire} from 'node:module';import {spawn} from 'node:child_process';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const raiz=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');const pp=createRequire(path.join(raiz,'video/package.json'))('puppeteer-core');
function chrome(){const c=[process.env.HELENA_CHROME,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/opt/google/chrome/chrome'].filter(Boolean);for(const x of c)if(fs.existsSync(x))return x;
 const base=path.join(os.homedir(),'.cache/hyperframes/chrome');const acha=d=>{if(!fs.existsSync(d))return null;for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);if(e.isDirectory()){const r=acha(p);if(r)return r}else if(['chrome','chrome-headless-shell'].includes(e.name))return p}return null};const r=acha(base);if(!r)throw new Error('navegador não encontrado');return r}
const abrir=async pag=>{const b=await pp.launch({executablePath:chrome(),headless:true,args:['--no-sandbox','--allow-file-access-from-files']});const p=await b.newPage();let erro=null;p.on('pageerror',e=>{erro=e});
 await p.setViewport({width:1080,height:1920});await p.goto(pathToFileURL(path.resolve(pag)).href);await p.evaluate(()=>Promise.all([...document.fonts].map(f=>f.load())));if(erro)throw erro;return{b,p,falha:()=>{if(erro)throw erro}}};
const a=process.argv.slice(2);
if(a[0]=='--foto'){const{b,p,falha}=await abrir(a[1]);await p.evaluate(t=>seek(t),+a[2]);await p.addScriptTag({path:path.join(path.dirname(path.resolve(a[1])),a[4]||'capa.js')});await p.screenshot({path:a[3],type:'jpeg',quality:95});falha();await b.close()}
else{const[pag,total,saida]=a,N=+total,K=Math.max(1,Math.min(4,os.cpus().length)),dir=path.dirname(path.resolve(saida));
 const parte=async k=>{const ini=Math.floor(N*k/K),fim=Math.floor(N*(k+1)/K),{b,p,falha}=await abrir(pag),arq=path.join(dir,`parte${k}.mp4`);
  const f=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-threads','1','-pix_fmt','yuv420p',arq],{stdio:['pipe','inherit','inherit']});const fimF=new Promise((ok,no)=>f.on('close',c=>c?no(new Error('ffmpeg '+c)):ok()));
  for(let i=ini;i<fim;i++){await p.evaluate(t=>seek(t),i/30);falha();const s=await p.screenshot({type:'jpeg',quality:93,optimizeForSpeed:true});if(!f.stdin.write(s))await new Promise(r=>f.stdin.once('drain',r))}
  f.stdin.end();await fimF;await b.close();return arq};
 const ps=await Promise.all([...Array(K).keys()].map(parte));fs.writeFileSync(path.join(dir,'partes.txt'),ps.map(p=>`file '${p}'`).join('\n'));
 await new Promise((ok,no)=>spawn('ffmpeg',['-y','-v','error','-f','concat','-safe','0','-i',path.join(dir,'partes.txt'),'-c','copy',saida],{stdio:'inherit'}).on('close',c=>c?no(new Error('concat')):ok()))}

