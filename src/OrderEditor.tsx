import {useEffect,useState,type FormEvent} from 'react';
import {db} from 'src/lib/supabase';
import {Card,CardTitle,CardDescription} from 'src/components/ui/card';
import {Button} from 'src/components/ui/button';
import {Input} from 'src/components/ui/input';
import {ArrowLeft,Plus,Trash} from 'src/icons';
import {orderStatuses,paymentStatuses,orderTotal,phoneLocal} from './lib/admin-orders.mjs';
// Create or change an order: customer, delivery, products and prices. The database saves everything in one step and works out the total.
type Row=Record<string,unknown>;
type Line={key:string;id:string;product_id:string;product_name:string;product_slug:string;list_price:number|null;quantity:string;unit_price:string};
type Hit={id:string;name:string;slug:string;price:number;sale_price:number|null;published:boolean};
const ksh=(n:number)=>'KSh '+Math.round(n).toLocaleString('en-KE');
const s=(v:unknown)=>v==null?'':String(v);

function AddProduct({onAdd}:{onAdd:(p:Hit|null,name:string)=>void}){
  const [q,setQ]=useState(''),[hits,setHits]=useState<Hit[]>([]);
  useEffect(()=>{const t=q.trim().replace(/[%_,()*\\]/g,' ');if(!db||t.length<2){setHits([]);return}let on=true;const client=db;
    const wait=setTimeout(()=>{void client.from('products').select('id,name,slug,price,sale_price,published').eq('is_demo',false).ilike('name','%'+t.split(/\s+/).join('%')+'%').order('name').limit(8).then(({data})=>{if(on)setHits((data??[]) as Hit[])})},250);
    return()=>{on=false;clearTimeout(wait)}},[q]);
  const pick=(p:Hit|null)=>{onAdd(p,q.trim());setQ('');setHits([])};
  return <div className="ups-picker"><Input value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} placeholder="Search a product to add, e.g. water pump" aria-label="Search a product to add"/>
    {q.trim().length>1&&<ul>{hits.map(p=><li key={p.id}><button type="button" onClick={()=>pick(p)}>{p.name}<small>{ksh(p.sale_price&&p.sale_price>0&&p.sale_price<p.price?p.sale_price:p.price)}{p.published?'':' · draft'}</small></button></li>)}<li><button type="button" onClick={()=>pick(null)}><span className="oe-own"><Plus size={16}/>Add “{q.trim()}” with my own price</span></button></li></ul>}</div>;
}

export function OrderEditor({order,onDone,onCancel}:{order:Row;onDone:(message:string)=>void;onCancel:()=>void}){
  const id=s(order.id);const [lines,setLines]=useState<Line[]|null>(id?null:[]),[err,setErr]=useState(''),[busy,setBusy]=useState(false);
  const [f,setF]=useState({customer_name:s(order.customer_name),phone:phoneLocal(order.phone),email:s(order.email),delivery_method:s(order.delivery_method)||'delivery',delivery_area:s(order.delivery_area),delivery_address:s(order.delivery_address),notes:s(order.notes),status:s(order.status)||'pending',payment_status:s(order.payment_status)||'unpaid'});
  const set=(k:keyof typeof f)=>(e:{target:{value:string}})=>setF(o=>({...o,[k]:e.target.value}));
  useEffect(()=>{if(!db||!id)return;let on=true;void db.from('order_items').select('id,product_id,product_name,product_slug,quantity,unit_price,list_price').eq('order_id',id).then(({data,error})=>{if(!on)return;if(error)setErr(error.message);else setLines(((data??[]) as Row[]).map(x=>({key:s(x.id),id:s(x.id),product_id:s(x.product_id),product_name:s(x.product_name)||'Product',product_slug:s(x.product_slug),list_price:x.list_price==null?null:Number(x.list_price),quantity:s(x.quantity),unit_price:String(Number(x.unit_price))})))});return()=>{on=false}},[id]);
  const change=(key:string,patch:Partial<Line>)=>setLines(l=>(l??[]).map(x=>x.key===key?{...x,...patch}:x));
  function add(p:Hit|null,name:string){const price=p?(p.sale_price&&p.sale_price>0&&p.sale_price<p.price?p.sale_price:p.price):0;
    setLines(l=>{const old=l??[];const same=p&&old.find(x=>x.product_id===p.id);if(same)return old.map(x=>x===same?{...x,quantity:String((Number(x.quantity)||0)+1)}:x);
      return [...old,{key:crypto.randomUUID(),id:'',product_id:p?.id??'',product_name:p?.name??name,product_slug:p?.slug??'',list_price:p?.price??null,quantity:'1',unit_price:price?String(Number(price)):''}]})}
  const total=orderTotal(lines??[]);const keepTotal=Boolean(id)&&lines?.length===0;
  async function save(e:FormEvent){e.preventDefault();if(!db||busy||!lines)return;setErr('');
    if(!id&&!lines.length)return setErr('Add at least one product.');
    if(lines.some(x=>x.unit_price.trim()===''))return setErr('Put a price on every product. Use 0 for a free item.');
    setBusy(true);const {error}=await db.rpc('admin_save_order',{p_id:id||null,p_order:f,p_items:lines.map(({key:_,...x})=>({...x,quantity:Number(x.quantity),unit_price:Number(x.unit_price)}))});
    setBusy(false);if(error)return setErr(error.message);onDone(id?'Order '+s(order.reference)+' saved.':'Order created.')}
  return <form className="grid gap-5 oe" onSubmit={save}>
    <div><Button type="button" variant="outline" onClick={onCancel}><ArrowLeft size={16}/> Back to orders</Button></div>
    <Card className="magies-detail-card"><CardTitle>{id?'Edit order '+s(order.reference):'New order'}</CardTitle><CardDescription>{id?'Change anything below, then save.':'For orders by phone, WhatsApp or in the shop.'}</CardDescription>
      <div className="oe-grid">
        <label>Customer name<Input value={f.customer_name} onChange={set('customer_name')} required minLength={2} maxLength={80}/></label>
        <label>Phone<Input type="tel" value={f.phone} onChange={set('phone')} required placeholder="0712 345 678"/></label>
        <label>Email (optional)<Input type="email" value={f.email} onChange={set('email')}/></label>
        <label>Delivery or pickup<select value={f.delivery_method} onChange={set('delivery_method')}><option value="delivery">Delivery</option><option value="pickup">Pickup at River Road</option></select></label>
        <label>Town or area<Input value={f.delivery_area} onChange={set('delivery_area')} maxLength={120}/></label>
        <label>Address or landmark<Input value={f.delivery_address} onChange={set('delivery_address')} maxLength={300}/></label>
        <label>Order status<select value={f.status} onChange={set('status')}>{orderStatuses.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label>
        <label>Payment<select value={f.payment_status} onChange={set('payment_status')}>{paymentStatuses.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select>{f.payment_status==='paid'&&order.payment_status!=='paid'&&<small>Saving sends the “order paid” email.</small>}</label>
        <label className="oe-wide">Notes<textarea value={f.notes} onChange={set('notes')} maxLength={1000} rows={3}/></label>
      </div></Card>
    <Card className="magies-detail-card"><CardTitle>Products</CardTitle>
      {lines==null?<p className="text-sm">{err?'The products could not be loaded.':'Loading products…'}</p>:<><AddProduct onAdd={add}/>
        {lines.length>0&&<div className="ups-table-wrap"><table className="ups-table oe-lines"><thead><tr><th>Product</th><th>Qty</th><th>Price each (KSh)</th><th>Line total</th><th/></tr></thead><tbody>{lines.map(x=><tr key={x.key}><td><Input aria-label="Product name" value={x.product_name} required maxLength={300} onChange={e=>change(x.key,{product_name:e.target.value})}/></td><td><Input aria-label={'Quantity of '+x.product_name} type="number" min={1} max={9999} step={1} required value={x.quantity} onChange={e=>change(x.key,{quantity:e.target.value})}/></td><td><Input aria-label={'Price of '+x.product_name} type="number" min={0} step="0.01" required value={x.unit_price} onChange={e=>change(x.key,{unit_price:e.target.value})}/></td><td className="oe-sum">{ksh(orderTotal([x]))}</td><td><button type="button" className="ups-del" aria-label={'Remove '+x.product_name} onClick={()=>setLines(l=>(l??[]).filter(y=>y.key!==x.key))}><Trash size={18}/></button></td></tr>)}</tbody></table></div>}
        <p className="oe-total"><span>Order total</span><strong>{ksh(keepTotal?Number(order.total)||0:total)}</strong></p>{keepTotal&&<small>The last product stays on an order until you add another one. To drop the whole order, cancel or delete it.</small>}</>}
    </Card>
    {err&&<p role="alert" className="text-error">{err}</p>}
    <div className="flex gap-2"><Button disabled={busy||!lines}>{busy?'Saving…':id?'Save order':'Create order'}</Button><Button type="button" variant="outline" onClick={onCancel}>Cancel</Button></div>
  </form>;
}
