/* Zieht die gebrauchten Zeichen der Schrift „Dela Gothic One“ (OFL) als Pfade heraus: node glyphen.mjs */
import {readFileSync,writeFileSync,readdirSync} from 'fs';import {execFileSync} from 'child_process';
const dir='node_modules/@fontsource/dela-gothic-one/files/',css=readFileSync('node_modules/@fontsource/dela-gothic-one/400.css','utf8');
const want=[...new Set('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ!.-+ナインダーター完璧')],out={};
const py=`
import sys,json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
o={}
for f in sys.argv[2:]:
    t=TTFont(f);c=t.getBestCmap();g=t.getGlyphSet();s=1000/t['head'].unitsPerEm
    for ch in sys.argv[1]:
        if ord(ch) in c and ch not in o:
            p=SVGPathPen(g,ntos=lambda v:str(round(v)));g[c[ord(ch)]].draw(TransformPen(p,(s,0,0,-s,0,0)));o[ch]=[round(g[c[ord(ch)]].width*s),p.getCommands()]
print(json.dumps(o,ensure_ascii=False))`;
const files=readdirSync(dir).filter(f=>f.endsWith('.woff2')).map(f=>dir+f);
const o=execFileSync('python3',['-c',py,want.join(''),...files],{maxBuffer:1e8}).toString();
writeFileSync('src/glyphen.json',o);const j=JSON.parse(o);console.log(Object.keys(j).length,'von',want.length,o.length);
