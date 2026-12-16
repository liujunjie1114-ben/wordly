import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const files=['speaking-methods-data.js','speaking-methods.js','speaking-methods.css','speaking-structure.js','speaking-structure.css','speaking-structure-questions.js','speaking-library.js','speaking-library.css','speaking-storybank.js','speaking-coach-data.js','speaking-coach.js','speaking-rhythm.js','speaking-storybank.json','speaking-teacher-2026-10-11.md','speaking-teacher-2026-10-11.html','speaking-teacher-2026-10-08.md','speaking-teacher-2026-10-08.html',...fs.readdirSync(path.join(root,'assets')).filter(name=>name.startsWith('speaking-story-')&&name.endsWith('.html')).sort(),'speaking-part2-course.html'];
const vocabFiles=['speaking-vocab.js','speaking-vocab-data.js','speaking-vocab.css'];
const hash=createHash('sha256');
for(const name of vocabFiles)hash.update(fs.readFileSync(path.join(root,'assets',name)));
for(const name of files)hash.update(fs.readFileSync(path.join(root,'assets',name)));
const version=hash.digest('hex').slice(0,12),file=path.join(root,'index.html');
let html=fs.readFileSync(file,'utf8');
for(const name of [...files.slice(0,12),...vocabFiles]){
  const escaped=name.replaceAll('.','\\.');
  if(!new RegExp(`/assets/${escaped}\\?v=`).test(html))throw Error(`Missing ${name} reference`);
  html=html.replace(new RegExp(`(/assets/${escaped}\\?v=)[^"']+`),`$1${version}`);
}
fs.writeFileSync(file,html);
console.log(JSON.stringify({version,files}));
