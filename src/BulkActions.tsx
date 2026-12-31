import {useEffect,useRef} from 'react';
import {Trash} from 'src/icons';
// Sellzy-style "Are You Sure You Want to Delete" dialog, shared by every list with delete.
export function ConfirmDialog({count,noun,busy,onCancel,onConfirm,detail}:{count:number;noun:string;busy:boolean;onCancel:()=>void;onConfirm:()=>void;detail?:string}){
  const cancel=useRef<HTMLButtonElement>(null);
  useEffect(()=>{cancel.current?.focus();const k=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)onCancel()};document.addEventListener('keydown',k);return()=>document.removeEventListener('keydown',k)},[busy,onCancel]);
  const what=count===1?'this '+noun:count+' '+(noun.endsWith('y')?noun.slice(0,-1)+'ies':noun+'s');
  return <div className="sz-confirm" role="alertdialog" aria-modal="true" aria-labelledby="sz-confirm-title" aria-describedby="sz-confirm-text"><button type="button" className="sz-confirm-backdrop" aria-label="Cancel" onClick={()=>!busy&&onCancel()}/>
    <div className="sz-confirm-box"><span className="sz-confirm-icon"><Trash size={30}/></span><h2 id="sz-confirm-title">Are You Sure You Want to Delete</h2><p id="sz-confirm-text">This action cannot be undone. This will permanently delete {what}.{detail?' '+detail:''}</p>
      <div><button ref={cancel} type="button" onClick={onCancel} disabled={busy}>Cancel</button><button type="button" className="is-danger" onClick={onConfirm} disabled={busy}>{busy?'Deleting…':'Confirm'}</button></div></div></div>}
// Turn database refusal messages into plain English.
export function deleteError(table:string,message:string){if(/foreign key|violates|23503/i.test(message)){if(table==='products')return 'Some products could not be deleted because they appear on orders. Set them to Draft instead to hide them from the shop.';if(table==='categories')return 'Some categories still have products or sub-categories. Move those first, then delete the category.';if(table==='brands')return 'Some brands still have products. Change those products’ brand first.';if(table==='customers')return 'Some customers have orders or invoices, so they cannot be deleted.';if(table==='orders')return 'Some orders have payments or return cases linked, so they cannot be deleted.';return 'Some records are linked to other records and could not be deleted.'}return message}
