import sys,glob,os,re
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
src,txtfiles,out=sys.argv[1],sys.argv[2].split(','),sys.argv[3]
os.makedirs("/tmp/subset-font-parts",exist_ok=True)
text=''.join(open(f).read() for f in txtfiles)
cps=set(ord(c) for c in text)|set(range(0x20,0x7f))|{0x3001,0x3002,0xff0c,0xff1a,0xff1b,0xff01,0xff1f,0x300c,0x300d,0x300e,0x300f,0x3008,0x3009,0x300a,0x300b,0xff08,0xff09,0x2014,0x2026,0x00b7,0x30fb,0xff0f}
parts=[]
for f in sorted(glob.glob(os.path.join(src,'*.woff2'))):
    ft=TTFont(f);cm=set(ft.getBestCmap().keys());use=cm&cps
    if not use: continue
    opt=subset.Options();opt.flavor=None;opt.layout_features=['*'];opt.name_IDs=['*'];opt.notdef_outline=True;opt.glyph_names=False
    s=subset.Subsetter(opt);s.populate(unicodes=sorted(use));s.subset(ft)
    p=os.path.join('/tmp/subset-font-parts',os.path.basename(f)+'.ttf');ft.flavor=None;ft.save(p);parts.append(p)
print(len(parts),'parts')
m=Merger();font=m.merge(parts);font.flavor='woff2';font.save(out);print(out,os.path.getsize(out))
