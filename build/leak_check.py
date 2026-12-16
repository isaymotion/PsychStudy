"""Leak check: sample study-guide sentences from an original app and search the PsychStudy copy for them.
Usage: python3 build/leak_check.py <book> [samples]     book: stahl | dsm | kaplan (Companion-style guide.js files) | shea | mi
Hits in high yield, cards, traps, mnemonics, helpers, library data or <book>/search-index.js are expected (those
features restate the same facts). Any hit in a selfcheck.js or app code needs a look."""
import collections, json, os, re, subprocess, sys
WORK = os.environ.get('PS_WORK', '/home/claude')
SRC = {'stahl': 'Stahl', 'dsm': 'DSMVapp', 'kaplan': 'KaplanStudy'}
book = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 400
G = 'KS' if book == 'kaplan' else 'SP'
JS = r'''
const fs=require('fs'),vm=require('vm'),[,dir,G,n]=process.argv;const out=[];
for(const c of fs.readdirSync(dir).filter(x=>/^ch[\d-]+$/.test(x))){const p=dir+'/'+c+'/guide.js';if(!fs.existsSync(p))continue;
 const ctx={};ctx[G]={add:(i,k,v)=>{ctx.g=v}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(p,'utf8'),ctx);
 const g=ctx.g;if(g.intro)out.push(g.intro);g.parts.forEach(p=>p.sections.forEach(s=>s.blocks.forEach(b=>{if(['p','callout'].includes(b.type)&&b.text)out.push(b.text)})))}
const pick=out.filter(t=>t.length>80).sort(()=>Math.random()-.5).slice(0,+n).map(t=>t.replace(/\*\*?/g,'').replace(/\{\{[^}]*\}\}|\[\[[^\]]*\]\]/g,'').slice(10,70));
process.stdout.write(JSON.stringify(pick));'''
JS_SHEA = r'''
const fs=require('fs'),vm=require('vm'),[,dir,n]=process.argv;const ctx={};ctx.window=ctx;vm.createContext(ctx);const out=[];
for(const f of fs.readdirSync(dir).filter(x=>/^guide-ch\d+\.js$/.test(x)))vm.runInContext(fs.readFileSync(dir+'/'+f,'utf8'),ctx);
for(const g of Object.values(ctx.TRAINER.guides)){out.push(g.intro);(g.deeper||[]).forEach(d=>out.push(d.text));
 g.sections.forEach(s=>{if(s.lede)out.push(s.lede);s.blocks.forEach(b=>{if(b.type!=='case'&&b.text)out.push(b.text);(b.items||[]).forEach(i=>out.push(i));(b.lines||[]).forEach(l=>out.push(l.t))})})}
const pick=out.filter(t=>t&&t.length>80).sort(()=>Math.random()-.5).slice(0,+n).map(t=>t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,a,b)=>b||a).slice(10,70));
process.stdout.write(JSON.stringify(pick));'''
JS_MI = r'''
const fs=require('fs'),vm=require('vm'),[,dir,n]=process.argv;const ctx={};ctx.window=ctx;ctx.MI_CHAPTERS=[];vm.createContext(ctx);const out=[];
for(const f of fs.readdirSync(dir).filter(x=>/^ch\d+\.js$/.test(x)))vm.runInContext(fs.readFileSync(dir+'/'+f,'utf8'),ctx);
const use=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
for(const c of ctx.MI_CHAPTERS)c.sections.forEach(s=>s.blocks.forEach((b,i)=>{const u=(use[c.id]||{})[s.id]||[];if(u.includes(i))return;if(b.x)out.push(b.x);(b.items||[]).forEach(t=>out.push(t))}));
const pick=out.filter(t=>t&&t.replace(/<[^>]+>/g,'').length>80).sort(()=>Math.random()-.5).slice(0,+n).map(t=>t.replace(/<[^>]+>/g,'').slice(10,70));
process.stdout.write(JSON.stringify(pick));'''
if book == 'shea': samples = json.loads(subprocess.check_output(['node', '-e', JS_SHEA, WORK + '/src/sheatrainer/content', str(n)]))
elif book == 'mi': samples = json.loads(subprocess.check_output(['node', '-e', JS_MI, WORK + '/src/motivational/data', str(n), WORK + '/build/mi_usage.json']))
else: samples = json.loads(subprocess.check_output(['node', '-e', JS, WORK + '/src/' + SRC[book] + '/data', G, str(n)]))
txt = {}
for r, _, fs in os.walk(WORK + '/PsychStudy/' + book):
    for f in fs:
        if f.endswith('.js'):
            p = os.path.join(r, f); txt[p] = open(p, encoding='utf8', errors='ignore').read().replace('**', '')
hits = collections.Counter(); total = 0
for s in samples:
    for f, t in txt.items():
        if s in t: hits[re.sub(r'ch\d+(-\d+)?', 'chNN', os.path.relpath(f, WORK + '/PsychStudy'))] += 1; total += 1
print('samples', len(samples), 'hits', total)
for f, c in hits.most_common(20): print(' ', c, f)
