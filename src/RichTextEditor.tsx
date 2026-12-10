import {useLayoutEffect,useRef,useState} from 'react';
import {useEditor,EditorContent,type Editor} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import BoldMark from '@tiptap/extension-bold';
import ItalicMark from '@tiptap/extension-italic';
import StrikeMark from '@tiptap/extension-strike';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableHeader from '@tiptap/extension-table-header';
import TableCell from '@tiptap/extension-table-cell';
import {Extension} from '@tiptap/core';
import {Plugin} from '@tiptap/pm/state';
import {Markdown} from 'tiptap-markdown';
import {Bold,Italic,Underline as UnderlineIcon,Heading1,Heading2,Heading3,List,ListOrdered,Link2,ImagePlus,Code,Undo2,Redo2,Check,X,TableInsert,RowInsert,ColumnInsert,RowDelete,ColumnDelete,TableDelete} from 'src/icons';

// Rich text editor (TailwindAdmin style). Content is stored as Markdown so the
// storefront renderer and existing product descriptions keep working.
type Pop={kind:'link'|'image';value:string;alt:string}|null;
// tiptap-markdown 0.8 trims "enclosing whitespace" with offsets meant for an older
// prosemirror-markdown; with the current one it deleted the opening ** of bold text at the
// start of list items and table cells ("- **Key.**" was saved as "- Key.**"). Plain
// delimiters without that option round-trip exactly.
const mdMark=(open:string,close:string)=>({addStorage(){return {markdown:{serialize:{open,close,mixable:true},parse:{}}}}});
const BoldExt=BoldMark.extend(mdMark('**','**')),ItalicExt=ItalicMark.extend(mdMark('*','*')),StrikeExt=StrikeMark.extend(mdMark('~~','~~'));
// Tables are saved as Markdown pipe tables, which need: a header first row, plain
// header/body cells, one paragraph per cell and no merged cells. Pasted tables (from
// Word, Google Docs, ChatGPT or websites) are normalised to that shape automatically.
const SimpleCell=TableCell.extend({content:'paragraph',addAttributes(){return {colspan:{default:1},rowspan:{default:1},colwidth:{default:null}}}});
const SimpleHeader=TableHeader.extend({content:'paragraph',addAttributes(){return {colspan:{default:1},rowspan:{default:1},colwidth:{default:null}}}});
const TableShape=Extension.create({name:'tableShape',addProseMirrorPlugins(){return [new Plugin({appendTransaction:(trs,_old,state)=>{
  if(!trs.some(t=>t.docChanged))return null;const {tableHeader,tableCell}=state.schema.nodes;let tr=state.tr,changed=false;
  state.doc.descendants((table,pos)=>{if(table.type.name!=='table')return true;
    table.forEach((row,rowOffset,r)=>{row.forEach((cell,cellOffset)=>{const want=r===0?tableHeader:tableCell;const at=pos+1+rowOffset+1+cellOffset;
      const attrs={...cell.attrs,colspan:1,rowspan:1};
      if(cell.type!==want||cell.attrs.colspan!==1||cell.attrs.rowspan!==1){tr=tr.setNodeMarkup(tr.mapping.map(at),want,attrs);changed=true}})});
    return false});
  return changed?tr:null}})]}});

function markdownOf(editor:Editor|null){return editor?((editor.storage as {markdown?:{getMarkdown:()=>string}}).markdown?.getMarkdown()??''):''}
export function RichTextEditor({name,value,label='Description',placeholder='Start typing...',onChange}:{name:string;value:unknown;label?:string;placeholder?:string;onChange?:(markdown:string)=>void}){
  const [md,setMd]=useState(String(value??''));const [pop,setPop]=useState<Pop>(null);const [showOutput,setShowOutput]=useState(false);
  const editor=useEditor({extensions:[StarterKit.configure({heading:{levels:[1,2,3]},bold:false,italic:false,strike:false}),BoldExt,ItalicExt,StrikeExt,Underline,Link.configure({openOnClick:false,autolink:true,protocols:['https','http','mailto','tel']}),Image.configure({inline:false}),Table.configure({resizable:false,HTMLAttributes:{class:'magies-rte-table'}}),TableRow,SimpleHeader,SimpleCell,TableShape,Placeholder.configure({placeholder}),Markdown.configure({html:true,tightLists:true,linkify:true,breaks:false,transformPastedText:true})],
    content:String(value??''),editorProps:{attributes:{'aria-label':label,class:'magies-rte-content'}},onUpdate:({editor})=>{const m=markdownOf(editor);setMd(m);onChange?.(m)}});
  const toolbarSlot=useRef<HTMLDivElement>(null),toolbar=useRef<HTMLDivElement>(null);
  // CSS sticky can be defeated by an ancestor's overflow or nested scroll area.
  // Keep the actual toolbar (including its input fields) in the same DOM node,
  // and reserve its original space when it floats, so the selection never jumps.
  useLayoutEffect(()=>{
    const slot=toolbarSlot.current,bar=toolbar.current;
    const root=slot?.closest<HTMLElement>('.magies-rte');
    if(!editor||!slot||!bar||!root)return;
    let frame=0;
    const update=()=>{
      frame=0;
      const anchor=slot.getBoundingClientRect(),bounds=root.getBoundingClientRect();
      const header=document.querySelector<HTMLElement>('.magies-sz-header');
      const headerBottom=header?.getBoundingClientRect().bottom??0;
      const top=Math.max(0,headerBottom);
      const height=bar.getBoundingClientRect().height;
      const floating=anchor.top<top&&bounds.bottom>top+height&&anchor.width>0;
      if(floating){
        slot.style.minHeight=height+'px';
        Object.assign(bar.style,{position:'fixed',top:top+'px',left:anchor.left+'px',width:anchor.width+'px',zIndex:'9'});
      }else{
        Object.assign(bar.style,{position:'relative',top:'auto',left:'auto',width:'auto',zIndex:''});
        slot.style.minHeight='';
      }
    };
    const schedule=()=>{if(!frame)frame=requestAnimationFrame(update)};
    const observer=new ResizeObserver(schedule);
    observer.observe(root);observer.observe(slot);observer.observe(bar);
    const header=document.querySelector<HTMLElement>('.magies-sz-header');
    if(header)observer.observe(header);
    window.addEventListener('scroll',schedule,{capture:true,passive:true});
    window.addEventListener('resize',schedule);
    window.visualViewport?.addEventListener('resize',schedule);
    root.addEventListener('animationend',schedule);
    update();
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('scroll',schedule,true);window.removeEventListener('resize',schedule);window.visualViewport?.removeEventListener('resize',schedule);root.removeEventListener('animationend',schedule)};
  },[editor]);
  if(!editor)return <div className="magies-rte"><input type="hidden" name={name} value={md}/><div className="magies-rte-loading">Loading editor…</div></div>;
  const b=(title:string,active:boolean,run:()=>void,icon:React.ReactNode,disabled=false)=><button type="button" title={title} aria-label={title} aria-pressed={active} disabled={disabled} className={active?'is-active':''} onMouseDown={e=>e.preventDefault()} onClick={run}>{icon}</button>;
  const c=()=>editor.chain().focus();
  function applyPop(){if(!pop)return;const v=pop.value.trim();if(pop.kind==='link'){if(!v)c().extendMarkRange('link').unsetLink().run();else if(/^(https?:|mailto:|tel:|\/)/i.test(v))c().extendMarkRange('link').setLink({href:v}).run()}else if(/^https:\/\//i.test(v))c().setImage({src:v,alt:pop.alt.trim()||undefined}).run();setPop(null)}
  return <div className="magies-rte">
    <input type="hidden" name={name} value={md}/>
    <div ref={toolbarSlot} className="magies-rte-toolbar-slot">
    <div ref={toolbar} className="magies-rte-sticky">
    <div className="magies-rte-toolbar" role="toolbar" aria-label={label+' formatting'}>
      {b('Bold',editor.isActive('bold'),()=>c().toggleBold().run(),<Bold size={16}/>)}
      {b('Italic',editor.isActive('italic'),()=>c().toggleItalic().run(),<Italic size={16}/>)}
      {b('Underline',editor.isActive('underline'),()=>c().toggleUnderline().run(),<UnderlineIcon size={16}/>)}
      <span className="magies-rte-sep"/>
      {b('Heading 1',editor.isActive('heading',{level:1}),()=>c().toggleHeading({level:1}).run(),<Heading1 size={17}/>)}
      {b('Heading 2',editor.isActive('heading',{level:2}),()=>c().toggleHeading({level:2}).run(),<Heading2 size={17}/>)}
      {b('Heading 3',editor.isActive('heading',{level:3}),()=>c().toggleHeading({level:3}).run(),<Heading3 size={17}/>)}
      <span className="magies-rte-sep"/>
      {b('Bullet list',editor.isActive('bulletList'),()=>c().toggleBulletList().run(),<List size={16}/>)}
      {b('Numbered list',editor.isActive('orderedList'),()=>c().toggleOrderedList().run(),<ListOrdered size={16}/>)}
      {b('Link',editor.isActive('link'),()=>setPop({kind:'link',value:String(editor.getAttributes('link').href??''),alt:''}),<Link2 size={16}/>)}
      {b('Image from URL',false,()=>setPop({kind:'image',value:'',alt:''}),<ImagePlus size={16}/>)}
      {b('Code',editor.isActive('code'),()=>c().toggleCode().run(),<Code size={16}/>)}
      <span className="magies-rte-sep"/>
      {b('Insert table',false,()=>c().insertTable({rows:3,cols:3,withHeaderRow:true}).run(),<TableInsert size={16}/>,editor.isActive('table'))}
      {editor.isActive('table')&&<>
        {b('Add row below',false,()=>c().addRowAfter().run(),<RowInsert size={16}/>)}
        {b('Add column right',false,()=>c().addColumnAfter().run(),<ColumnInsert size={16}/>)}
        {b('Delete row',false,()=>c().deleteRow().run(),<RowDelete size={16}/>)}
        {b('Delete column',false,()=>c().deleteColumn().run(),<ColumnDelete size={16}/>)}
        {b('Delete table',false,()=>c().deleteTable().run(),<TableDelete size={16}/>)}
      </>}
      <span className="magies-rte-sep"/>
      {b('Undo',false,()=>c().undo().run(),<Undo2 size={16}/>,!editor.can().undo())}
      {b('Redo',false,()=>c().redo().run(),<Redo2 size={16}/>,!editor.can().redo())}
    </div>
    {pop&&<div className="magies-rte-pop"><input autoFocus aria-label={pop.kind==='link'?'Link address':'Image address (https)'} placeholder={pop.kind==='link'?'https://… or /product/…':'https://…/photo.jpg'} value={pop.value} onChange={e=>setPop({...pop,value:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();applyPop()}if(e.key==='Escape')setPop(null)}}/>{pop.kind==='image'&&<input aria-label="Image description" placeholder="Describe the image" value={pop.alt} onChange={e=>setPop({...pop,alt:e.target.value})}/>}<button type="button" onClick={applyPop} aria-label="Apply"><Check size={16}/></button><button type="button" onClick={()=>setPop(null)} aria-label="Cancel"><X size={16}/></button></div>}
    </div>
    </div>
    <EditorContent editor={editor}/>
    <div className="magies-rte-output"><button type="button" onClick={()=>setShowOutput(v=>!v)} aria-expanded={showOutput}>Output</button>{showOutput&&<pre>{md||'-'}</pre>}</div>
  </div>
}
