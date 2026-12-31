import {useEffect,useMemo,useState,type FormEvent} from 'react';
import {db} from 'src/lib/supabase';
import {Card,CardTitle,CardDescription} from 'src/components/ui/card';
import {Button} from 'src/components/ui/button';
import {Input} from 'src/components/ui/input';
import {Trash,Gift} from 'src/icons';
import {ConfirmDialog} from './BulkActions';
// Choose which products are offered as one-tap add-ons on the website checkout.
// An offer shows always, or only when the cart holds a chosen category or product. Optional discount 0-50%
// is applied by the database when the order is placed, so the price shown is the price charged.
type Product={id:string;name:string;slug:string;price:number;sale_price:number|null;published:boolean;category_id:string|null};
type Category={id:string;name:string};
type Upsell={id:string;product_id:string;trigger_type:'always'|'category'|'product';trigger_category_id:string|null;trigger_product_id:string|null;pitch:string|null;discount_percent:number;sort:number;active:boolean};
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
const priceOf=(p?:Product)=>!p?0:p.sale_price&&p.sale_price>0&&p.sale_price<p.price?p.sale_price:p.price;

function ProductPicker({products,value,onChange,placeholder}:{products:Product[];value:string;onChange:(id:string)=>void;placeholder:string}){
  const [q,setQ]=useState('');const picked=products.find(p=>p.id===value);
  const hits=useMemo(()=>{const t=q.trim().toLowerCase();if(!t)return [];return products.filter(p=>p.name.toLowerCase().includes(t)).slice(0,8)},[q,products]);
  if(picked)return <div className="ups-picked"><span>{picked.name}<small>{ksh(priceOf(picked))}</small></span><button type="button" onClick={()=>{onChange('');setQ('')}}>Change</button></div>;
  return <div className="ups-picker"><Input value={q} onChange={e=>setQ(e.target.value)} placeholder={placeholder}/>{hits.length>0&&<ul>{hits.map(p=><li key={p.id}><button type="button" onClick={()=>{onChange(p.id);setQ('')}}>{p.name}<small>{ksh(priceOf(p))}{p.published?'':' · draft'}</small></button></li>)}</ul>}</div>;
}

export function CheckoutUpsells(){
  const [products,setProducts]=useState<Product[]>([]),[categories,setCategories]=useState<Category[]>([]),[rows,setRows]=useState<Upsell[]>([]);
  const [err,setErr]=useState(''),[msg,setMsg]=useState(''),[busy,setBusy]=useState(false);
  const [form,setForm]=useState({product_id:'',trigger_type:'category' as Upsell['trigger_type'],trigger_category_id:'',trigger_product_id:'',pitch:'',discount_percent:0});
  async function load(){if(!db)return;setErr('');
    const [p,c,u]=await Promise.all([db.from('products').select('id,name,slug,price,sale_price,published,category_id').eq('is_demo',false).order('name').limit(2000),db.from('categories').select('id,name').order('name'),db.from('checkout_upsells').select('*').order('sort').order('created_at')]);
    const e=p.error||c.error||u.error;if(e){setErr(e.message);return}
    setProducts((p.data??[]) as Product[]);setCategories((c.data??[]) as Category[]);setRows((u.data??[]) as Upsell[])}
  useEffect(()=>{void load()},[]);
  const byId=useMemo(()=>new Map(products.map(p=>[p.id,p])),[products]);const catName=useMemo(()=>new Map(categories.map(c=>[c.id,c.name])),[categories]);
  const flash=(t:string)=>{setMsg(t);setTimeout(()=>setMsg(''),2500)};

  async function add(e:FormEvent){e.preventDefault();if(!db)return;setErr('');
    if(!form.product_id)return setErr('Choose the product to offer.');
    if(form.trigger_type==='category'&&!form.trigger_category_id)return setErr('Choose the category that triggers this offer.');
    if(form.trigger_type==='product'&&!form.trigger_product_id)return setErr('Choose the product that triggers this offer.');
    if(form.trigger_type==='product'&&form.trigger_product_id===form.product_id)return setErr('A product cannot be offered with itself.');
    setBusy(true);
    const {error}=await db.from('checkout_upsells').insert({product_id:form.product_id,trigger_type:form.trigger_type,trigger_category_id:form.trigger_type==='category'?form.trigger_category_id:null,trigger_product_id:form.trigger_type==='product'?form.trigger_product_id:null,pitch:form.pitch.trim()||null,discount_percent:Math.max(0,Math.min(50,Math.round(form.discount_percent)||0)),sort:rows.length,active:true});
    setBusy(false);if(error)return setErr(error.message);
    setForm(f=>({...f,product_id:'',pitch:'',discount_percent:0}));flash('Upsell added. It shows on checkout within a minute.');void load()}
  async function update(id:string,patch:Partial<Upsell>){if(!db)return;setRows(r=>r.map(x=>x.id===id?{...x,...patch}:x));const {error}=await db.from('checkout_upsells').update({...patch,updated_at:new Date().toISOString()}).eq('id',id);if(error){setErr(error.message);void load()}else flash('Saved')}
  const [sel,setSel]=useState<Set<string>>(new Set()),[asking,setAsking]=useState<string[]|null>(null);
  async function remove(ids:string[]){if(!db)return;setBusy(true);const {error}=await db.from('checkout_upsells').delete().in('id',ids);setBusy(false);setAsking(null);if(error)setErr(error.message);else{setSel(new Set());flash('Deleted');void load()}}
  async function turn(active:boolean){if(!db)return;setBusy(true);const {error}=await db.from('checkout_upsells').update({active,updated_at:new Date().toISOString()}).in('id',[...sel]);setBusy(false);if(error)setErr(error.message);else{setSel(new Set());flash(active?'Turned on':'Turned off');void load()}}
  const all=rows.length>0&&rows.every(u=>sel.has(u.id));
  async function move(i:number,dir:number){const a=rows[i],b=rows[i+dir];if(!a||!b)return;await Promise.all([update(a.id,{sort:i+dir}),update(b.id,{sort:i})]);void load()}

  const when=(u:Upsell)=>u.trigger_type==='always'?'Every checkout':u.trigger_type==='category'?'Cart has '+(catName.get(u.trigger_category_id||'')||'a category'):'Cart has '+(byId.get(u.trigger_product_id||'')?.name||'a product');
  return <div className="grid gap-5 ups-page">
    <Card className="p-5"><CardTitle className="flex items-center gap-2"><Gift size={22}/>Checkout upsells</CardTitle>
      <CardDescription>Products offered as one-tap add-ons on the checkout page. Pick accessories that genuinely go with what is in the cart: discs with grinders, bits with drills, a pump control with water pumps. Up to 3 matching offers show at a time, in the order below.</CardDescription></Card>
    <Card className="p-5"><form className="ups-form" onSubmit={add}>
      <h3>Add an upsell</h3>
      <label>Product to offer<ProductPicker products={products} value={form.product_id} onChange={id=>setForm(f=>({...f,product_id:id}))} placeholder="Search products, e.g. cutting disc"/></label>
      <fieldset><legend>Show it when</legend>
        {(['category','product','always'] as const).map(t=><label key={t} className="ups-radio"><input type="radio" checked={form.trigger_type===t} onChange={()=>setForm(f=>({...f,trigger_type:t}))}/>{t==='category'?'The cart has a product from a category':t==='product'?'The cart has a specific product':'Always (every checkout)'}</label>)}
      </fieldset>
      {form.trigger_type==='category'&&<label>Category<select value={form.trigger_category_id} onChange={e=>setForm(f=>({...f,trigger_category_id:e.target.value}))}><option value="">Choose a category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>}
      {form.trigger_type==='product'&&<label>Product in the cart<ProductPicker products={products} value={form.trigger_product_id} onChange={id=>setForm(f=>({...f,trigger_product_id:id}))} placeholder="Search the product that triggers it"/></label>}
      <label>Short pitch (optional)<Input value={form.pitch} maxLength={90} onChange={e=>setForm(f=>({...f,pitch:e.target.value}))} placeholder="e.g. Spare discs so the job never stops"/></label>
      <label>Discount when added at checkout<span className="ups-disc"><Input type="number" min={0} max={50} value={form.discount_percent} onChange={e=>setForm(f=>({...f,discount_percent:Number(e.target.value)}))}/>%</span>{form.product_id&&form.discount_percent>0&&<small>Customer pays {ksh(priceOf(byId.get(form.product_id))*(100-form.discount_percent)/100)} instead of {ksh(priceOf(byId.get(form.product_id)))}</small>}</label>
      {err&&<p role="alert" className="text-error">{err}</p>}{msg&&<p className="ups-ok">{msg}</p>}
      <Button type="submit" disabled={busy}>{busy?'Adding...':'Add upsell'}</Button>
    </form></Card>
    <Card className="p-5"><h3 className="ups-h">Active and paused upsells ({rows.length})</h3>
      {sel.size>0&&<div className="bulk-bar bulk-bar-wide" role="region" aria-label="Bulk actions"><span><strong>{sel.size}</strong> selected</span><button type="button" disabled={busy} onClick={()=>void turn(true)}>Turn on</button><button type="button" disabled={busy} onClick={()=>void turn(false)}>Turn off</button><button type="button" className="bulk-danger" disabled={busy} onClick={()=>setAsking([...sel])}><Trash size={16}/>Delete</button><button type="button" onClick={()=>setSel(new Set())}>Clear selection</button></div>}
      {asking&&<ConfirmDialog count={asking.length} noun="upsell" busy={busy} onCancel={()=>setAsking(null)} onConfirm={()=>void remove(asking)}/>}
      {rows.length===0?<p className="text-sm opacity-75">No upsells yet. Add one above.</p>:
      <div className="ups-table-wrap"><table className="ups-table"><thead><tr><th><input type="checkbox" className="sz-check" aria-label="Select all upsells" checked={all} onChange={()=>setSel(all?new Set():new Set(rows.map(u=>u.id)))}/></th><th>Order</th><th>Offer</th><th>Shows when</th><th>Pitch</th><th>Discount</th><th>Price at checkout</th><th>On</th><th/></tr></thead><tbody>
        {rows.map((u,i)=>{const p=byId.get(u.product_id);const price=priceOf(p);return <tr key={u.id} className={u.active?'':'is-off'}>
          <td><input type="checkbox" className="sz-check" aria-label={'Select '+(p?.name||'upsell')} checked={sel.has(u.id)} onChange={()=>setSel(s0=>{const n=new Set(s0);n.has(u.id)?n.delete(u.id):n.add(u.id);return n})}/></td>
          <td><button type="button" aria-label="Move up" disabled={i===0} onClick={()=>void move(i,-1)}>▲</button><button type="button" aria-label="Move down" disabled={i===rows.length-1} onClick={()=>void move(i,1)}>▼</button></td>
          <td><strong>{p?.name||'Deleted product'}</strong>{p&&!p.published&&<small className="ups-warn">Draft: hidden until published</small>}</td>
          <td>{when(u)}</td>
          <td><Input defaultValue={u.pitch||''} maxLength={90} onBlur={e=>{if((e.target.value||null)!==(u.pitch||null))void update(u.id,{pitch:e.target.value.trim()||null})}}/></td>
          <td><span className="ups-disc"><Input type="number" min={0} max={50} defaultValue={u.discount_percent} onBlur={e=>{const v=Math.max(0,Math.min(50,Math.round(Number(e.target.value))||0));if(v!==u.discount_percent)void update(u.id,{discount_percent:v})}}/>%</span></td>
          <td>{price>0?ksh(price-Math.round(price*u.discount_percent/100)):'No price'}</td>
          <td><input type="checkbox" checked={u.active} onChange={e=>void update(u.id,{active:e.target.checked})} aria-label="Active"/></td>
          <td><button type="button" className="ups-del" onClick={()=>setAsking([u.id])} aria-label="Remove"><Trash size={18}/></button></td></tr>})}
      </tbody></table></div>}
    </Card>
  </div>;
}
