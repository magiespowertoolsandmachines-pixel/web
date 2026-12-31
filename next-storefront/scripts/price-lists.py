"""Makes every price list PDF from the live catalogue: one for each list in lib/price-lists.mjs, plus Total tools.
Run from next-storefront:  python3 scripts/price-lists.py 2026-12-31
To make only some lists, add their names: python3 scripts/price-lists.py 2026-12-31 ingco-tools aico-machines
Needs: pip install reportlab pillow, and node. It also writes lib/price-lists-info.mjs, so the pages show the new date by themselves."""
import datetime,io,json,os,re,subprocess,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from reportlab.lib.colors import Color,white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader,simpleSplit
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas
ISO=sys.argv[1];ONLY=sys.argv[2:];d=datetime.date.fromisoformat(ISO);DATE=f'{d.day} {d:%B %Y}';SITE='https://www.magiespowertoolsandmachines.co.ke'
JS="""import {loadProducts,loadCategories} from './lib/store.mjs';import {priceLists,totalList,listGroups,now} from './lib/price-lists.mjs';
const [ps,cs]=await Promise.all([loadProducts(),loadCategories()]);const hidden=['generic','total','uncategorized'],c=(a,b)=>a.localeCompare(b,'en',{numeric:true}),other='Other Total tools';
const row=(p,cat)=>({slug:p.slug,name:p.name,price:now(p),cat,image:p.image});
const total=ps.filter(p=>p.brandSlug==='total'&&!p.noindex).map(p=>row(p,p.category&&!hidden.includes(p.category.slug)?p.category.name:other)).sort((a,b)=>(a.cat===other)-(b.cat===other)||c(a.cat,b.cat)||c(a.name,b.name));
const lists=[{...totalList,items:total},...priceLists.map(l=>({...l,items:listGroups(l,ps,cs).flatMap(g=>g.items.map(p=>row(p,g.name)))}))];
process.stdout.write(JSON.stringify(lists))"""
lists=json.loads(subprocess.run(['node','--input-type=module','-e',JS],capture_output=True,text=True,check=True).stdout)
if ONLY:
    assert set(ONLY)<={l['slug'] for l in lists},'unknown list name';lists=[l for l in lists if l['slug'] in ONLY]
os.makedirs('public/downloads/price-lists',exist_ok=True)
def photo(p):
    if not p['image']:return None
    url=p['image']
    if url.startswith('/'):data=open('public'+url,'rb').read()
    else:data=urllib.request.urlopen(url,timeout=40).read()
    im=Image.open(io.BytesIO(data)).convert('RGBA');bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im);im=bg.convert('RGB');im.thumbnail((320,320),Image.LANCZOS)
    sq=Image.new('RGB',(320,320),'white');sq.paste(im,((320-im.width)//2,(320-im.height)//2));b=io.BytesIO();sq.save(b,'JPEG',quality=74,optimize=True);return b.getvalue()
every={p['slug']:p for l in lists for p in l['items']}
with ThreadPoolExecutor(8) as ex:photos=dict(zip(every,ex.map(photo,every.values())))
W,H=A4;teal=Color(0,.596,.627);dark=Color(0,.42,.44);ink=Color(.07,.208,.227);red=Color(.847,.157,.125);line=Color(.835,.89,.894);grey=Color(.4,.47,.48)
CW,CH,GAP=171.7585,172.9725,8
def make(l):
    items,OUT=l["items"],"public"+l["pdf"];pages=-(-len(items)//12);title=l["name"] if l["brands"] else l["name"][0]+l["name"][1:].lower() if l["slug"]!="total-tools" else "Total tools"
    c=canvas.Canvas(OUT,pagesize=A4);c.setTitle(l['name']+' Price List Kenya, '+DATE+' | Magies');c.setAuthor('Magies Power Tools & Machines');c.setSubject(f'Prices in Kenya shillings for {len(items)} products: {l['inside']}')
    for n,p in enumerate(items):
        k=n%12;page=n//12+1
        if k==0:
            c.setFillColor(teal);c.rect(0,H-56,W,56,stroke=0,fill=1);c.setFillColor(white);c.setFont('Helvetica-Bold',15);c.drawString(28,H-28,'Magies Power Tools & Machines')
            head=f'{title} price list in Kenya, {DATE}  |  {len(items)} products';fs=10
            while stringWidth(head,'Helvetica',fs)>355:fs-=.25
            c.setFont('Helvetica',fs);c.drawString(28,H-44,head);c.setFont('Helvetica',10);c.drawRightString(W-28,H-28,'River Road, Nairobi');c.drawRightString(W-28,H-44,'Call / WhatsApp +254 728 901605')
            c.setFillColor(grey);c.setFont('Helvetica',8);c.drawString(28,16,'Prices can change. See today\'s prices: magiespowertoolsandmachines.co.ke'+l['path'].rstrip('/'));c.drawRightString(W-28,16,f'Page {page} of {pages}')
        x=32+(k%3)*(CW+GAP);top=H-78-(k//3)*(CH+GAP);y=top-CH
        c.setStrokeColor(line);c.setFillColor(white);c.setLineWidth(.8);c.roundRect(x,y,CW,CH,6,stroke=1,fill=1)
        if photos[p['slug']]:c.drawImage(ImageReader(io.BytesIO(photos[p['slug']])),x+(CW-101)/2,top-107,101,101)
        c.setFillColor(dark);c.setFont('Helvetica',7);c.drawString(x+8,top-118,p['cat'].upper())
        c.setFillColor(ink);size=8.6;rows=simpleSplit(p['name'],'Helvetica-Bold',size,CW-16)
        if len(rows)>3:size=7.6;rows=simpleSplit(p['name'],'Helvetica-Bold',size,CW-16)
        assert len(rows)<=3,p['name']
        c.setFont('Helvetica-Bold',size)
        for i,t in enumerate(rows):c.drawString(x+8,top-129.5-i*10.4,t)
        c.setFillColor(red);c.setFont('Helvetica-Bold',11);c.drawString(x+8,y+7,f"KSh {p['price']:,.0f}" if p['price']>0 else 'Ask for price')
        c.linkURL(f"{SITE}/product/{p['slug']}/",(x,y,x+CW,y+CH),relative=0)
        if k==11 or n==len(items)-1:c.showPage()
    c.save();size=os.path.getsize(OUT);return {'products':len(items),'pages':pages,'size':f'{size/1e6:.1f} MB' if size>=1e6 else f'{size/1e3:.0f} KB'}
made={l['slug']:make(l) for l in lists}
if ONLY:
    old=json.loads(subprocess.run(['node','--input-type=module','-e',"import i from './lib/price-lists-info.mjs';process.stdout.write(JSON.stringify(i))"],capture_output=True,text=True,check=True).stdout)
    assert old['iso']==ISO,'the other PDFs have a different date, so remake all of them';made={**old['lists'],**made}
info={'date':DATE,'iso':ISO,'lists':made}
open('lib/price-lists-info.mjs','w').write('// Written by scripts/price-lists.py. Do not edit by hand.\nexport default '+json.dumps(info,indent=1)+';\n')
for k,v in info['lists'].items():print(k,v['products'],'products',v['pages'],'pages',v['size'])
print('no photo:',[p['name'] for k,p in every.items() if not photos[k]])
