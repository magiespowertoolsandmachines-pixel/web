"""Makes the downloadable Total tools price list PDF from the live catalogue.
Run from next-storefront:  python3 scripts/total-price-list.py "31 December 2026"
Needs: pip install reportlab pillow, and node. Afterwards update the date, pages, size and count in app/total-tools-price-list/page.tsx."""
import io,json,os,re,subprocess,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from reportlab.lib.colors import Color,white
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader,simpleSplit
from reportlab.pdfgen import canvas
DATE=sys.argv[1];OUT='public/downloads/total-tools-price-list-kenya.pdf';SITE='https://www.magiespowertoolsandmachines.co.ke'
JS="""import {loadProducts} from './lib/store.mjs';const h=['generic','total','uncategorized'];
const r=(await loadProducts()).filter(p=>p.brandSlug==='total'&&!p.noindex).map(p=>({slug:p.slug,name:p.name,price:p.salePrice??p.price,cat:p.category&&!h.includes(p.category.slug)?p.category.name:'Other Total tools',image:p.image}));
const c=(a,b)=>a.localeCompare(b,'en',{numeric:true}),o=x=>x.cat==='Other Total tools'?1:0;r.sort((a,b)=>o(a)-o(b)||c(a.cat,b.cat)||c(a.name,b.name));process.stdout.write(JSON.stringify(r))"""
items=json.loads(subprocess.run(['node','--input-type=module','-e',JS],capture_output=True,text=True,check=True).stdout)
def photo(p):
    if not p['image']:return None
    url=p['image']
    if url.startswith('/'):data=open('public'+url,'rb').read()
    else:data=urllib.request.urlopen(url,timeout=40).read()
    im=Image.open(io.BytesIO(data)).convert('RGBA');bg=Image.new('RGBA',im.size,'white');bg.alpha_composite(im);im=bg.convert('RGB');im.thumbnail((320,320),Image.LANCZOS)
    sq=Image.new('RGB',(320,320),'white');sq.paste(im,((320-im.width)//2,(320-im.height)//2));b=io.BytesIO();sq.save(b,'JPEG',quality=74,optimize=True);b.seek(0);return ImageReader(b)
with ThreadPoolExecutor(8) as ex:photos=list(ex.map(photo,items))
W,H=A4;teal=Color(0,.596,.627);dark=Color(0,.42,.44);ink=Color(.07,.208,.227);red=Color(.847,.157,.125);line=Color(.835,.89,.894);grey=Color(.4,.47,.48)
CW,CH,GAP=171.7585,172.9725,8;pages=-(-len(items)//12)
c=canvas.Canvas(OUT,pagesize=A4);c.setTitle('Total Tools Price List Kenya, '+DATE+' | Magies');c.setAuthor('Magies Power Tools & Machines');c.setSubject(f'Prices in Kenya shillings for {len(items)} Total tools, with photos and model codes')
for n,p in enumerate(items):
    k=n%12;page=n//12+1
    if k==0:
        c.setFillColor(teal);c.rect(0,H-56,W,56,stroke=0,fill=1);c.setFillColor(white);c.setFont('Helvetica-Bold',15);c.drawString(28,H-28,'Magies Power Tools & Machines')
        c.setFont('Helvetica',10);c.drawString(28,H-44,f'Total tools price list, {DATE}  |  {len(items)} products');c.drawRightString(W-28,H-28,'River Road, Nairobi');c.drawRightString(W-28,H-44,'Call / WhatsApp +254 728 901605')
        c.setFillColor(grey);c.setFont('Helvetica',8);c.drawString(28,16,'Prices can change. See today\'s prices: magiespowertoolsandmachines.co.ke/total-tools-price-list');c.drawRightString(W-28,16,f'Page {page} of {pages}')
    x=32+(k%3)*(CW+GAP);top=H-78-(k//3)*(CH+GAP);y=top-CH
    c.setStrokeColor(line);c.setFillColor(white);c.setLineWidth(.8);c.roundRect(x,y,CW,CH,6,stroke=1,fill=1)
    if photos[n]:c.drawImage(photos[n],x+(CW-101)/2,top-107,101,101)
    c.setFillColor(dark);c.setFont('Helvetica',7);c.drawString(x+8,top-118,p['cat'].upper())
    c.setFillColor(ink);size=8.6;rows=simpleSplit(p['name'],'Helvetica-Bold',size,CW-16)
    if len(rows)>3:size=7.6;rows=simpleSplit(p['name'],'Helvetica-Bold',size,CW-16)
    assert len(rows)<=3,p['name']
    c.setFont('Helvetica-Bold',size)
    for i,t in enumerate(rows):c.drawString(x+8,top-129.5-i*10.4,t)
    c.setFillColor(red);c.setFont('Helvetica-Bold',11);c.drawString(x+8,y+7,f"KSh {p['price']:,.0f}" if p['price']>0 else 'Ask for price')
    c.linkURL(f"{SITE}/product/{p['slug']}/",(x,y,x+CW,y+CH),relative=0)
    if k==11 or n==len(items)-1:c.showPage()
c.save();print(len(items),'products',pages,'pages',round(os.path.getsize(OUT)/1e6,1),'MB; without photo:',[p['name'] for p,i in zip(items,photos) if not i])
