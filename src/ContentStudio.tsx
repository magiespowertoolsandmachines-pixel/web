import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import {db} from 'src/lib/supabase';
import {Plus,Pencil,Eye,Search,ArrowLeft,Trash,CalendarDays,Clock,UploadCloud,X,FileText,Globe} from 'src/icons';
import {ConfirmDialog} from './BulkActions';
import {RichTextEditor} from './RichTextEditor';
import {RichText,richBlocks} from './RichText';

// Blog app (Post grid, Detail, Create, Edit, Manage) and Page creation, modelled on
// TailwindAdmin's blog app, in Magies colours, with its page-enter / card-hover motion.
type Mode='blog'|'page';
type Post={id:string;title:string;slug:string;body:string;summary:string|null;cover_image:string|null;published:boolean;noindex:boolean;content_type:string;parent_slug:string|null;topic_cluster:string|null;tags:string[]|null;author_name:string|null;meta_title:string|null;meta_description:string|null;published_at:string|null;scheduled_for:string|null;created_at:string;modified_at:string|null};
type View={kind:'posts'}|{kind:'manage'}|{kind:'detail';id:string}|{kind:'form';id:string|null};
const SITE='https://www.magiespowertoolsandmachines.co.ke';
const BLOG_TYPES=['blog','article'];
const PAGE_TYPES:[string,string][]=[['page','Standard page'],['hub','Hub / section page'],['industry','Industry page'],['resource','Resource / guide'],['policy','Policy page']];
const slugify=(s:string)=>s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,90);
const SLUG=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const readMins=(body:string)=>Math.max(1,Math.round(String(body??'').split(/\s+/).filter(Boolean).length/200));
const shortDate=(d:string|null)=>d?new Date(d).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'-';
const numDate=(d:string|null)=>d?new Date(d).toLocaleDateString('en-GB'):'-';
const pathOf=(p:Pick<Post,'slug'|'parent_slug'|'content_type'>)=>BLOG_TYPES.includes(p.content_type)?'/blog/'+p.slug+'/':(p.parent_slug&&p.parent_slug!==p.slug?'/'+p.parent_slug+'/'+p.slug+'/':'/'+p.slug+'/');
const errText=(e:unknown)=>{const m=e instanceof Error?e.message:String((e as {message?:string})?.message??e);return /pages_slug_key|duplicate key/.test(m)?'That web address (slug) is already used by another page. Change the slug.':m};

export function ContentStudio({mode}:{mode:Mode}){const [view,setView]=useState<View>(mode==='blog'?{kind:'posts'}:{kind:'manage'});
  const go={posts:()=>setView({kind:'posts'}),manage:()=>setView({kind:'manage'}),open:(id:string)=>setView({kind:'detail',id}),edit:(id:string)=>setView({kind:'form',id}),add:()=>setView({kind:'form',id:null})};
  return <div className="cs" key={view.kind+('id' in view?view.id:'')}>
    {view.kind==='posts'&&<PostGrid go={go}/>}
    {view.kind==='manage'&&<Manage mode={mode} go={go}/>}
    {view.kind==='detail'&&<Detail mode={mode} id={view.id} go={go}/>}
    {view.kind==='form'&&<Editor mode={mode} id={view.id} done={id=>id?go.open(id):(mode==='blog'?go.posts():go.manage())}/>}
  </div>}

function Banner({title,crumb,back}:{title:string;crumb:string;back?:()=>void}){return <div className="magies-ta-banner cs-banner"><div><h1>{title}</h1><nav aria-label="Breadcrumb"><span>Home</span><span aria-hidden="true">•</span><span>{crumb}</span></nav></div>{back&&<button type="button" className="magies-sz-back" aria-label="Back" onClick={back}><ArrowLeft size={20}/></button>}</div>}
type Go={posts:()=>void;manage:()=>void;open:(id:string)=>void;edit:(id:string)=>void;add:()=>void};
function useRows(mode:Mode){const [rows,setRows]=useState<Post[]|null>(null),[error,setError]=useState('');
  async function load(){if(!db)return;let q=db.from('pages').select('*').order('created_at',{ascending:false}).limit(500);q=mode==='blog'?q.in('content_type',BLOG_TYPES):q.not('content_type','in','('+BLOG_TYPES.join(',')+')');const r=await q;if(r.error)setError(r.error.message);else setRows((r.data??[]) as Post[])}
  useEffect(()=>{void load()},[mode]);return {rows,error,setError,load}}
function Tabs({mode,active,go}:{mode:Mode;active:'posts'|'manage';go:Go}){return mode==='blog'?<div className="cs-tabs" role="tablist"><button role="tab" aria-selected={active==='posts'} onClick={go.posts}>Blog Post</button><button role="tab" aria-selected={active==='manage'} onClick={go.manage}>Manage Blog</button><button type="button" className="inv-primary" onClick={go.add}><Plus size={18}/>Add Blog</button></div>:null}

function PostGrid({go}:{go:Go}){const {rows,error}=useRows('blog');
  return <div className="ta-land"><Banner title="Blog app" crumb="Blog app"/><Tabs mode="blog" active="posts" go={go}/>
    {error&&<p role="alert" className="inv-error">{error}</p>}
    {!rows?<p className="inv-empty">Loading posts…</p>:rows.length===0?<div className="inv-card inv-empty cs-empty"><FileText size={42}/><p>No blog posts yet. Write your first buying guide or product comparison.</p><button type="button" className="inv-primary" onClick={go.add}><Plus size={18}/>Add Blog</button></div>:
    <div className="cs-grid">{rows.map((p,i)=>i<2?<article key={p.id} className={'cs-feature card-hover '+(i===0?'is-wide':'')}><div className="cs-feature-img">{p.cover_image?<img src={p.cover_image} alt="" loading={i<2?'eager':'lazy'}/>:<span className="cs-noimg"/>}</div><div className="cs-feature-body"><div className="cs-feature-top"><span className="cs-avatar" aria-hidden="true">{(p.author_name||'M').slice(0,1).toUpperCase()}</span><span className="cs-chip is-brand">{p.topic_cluster||'Blog'}</span></div><div><h2><button type="button" onClick={()=>go.open(p.id)}>{p.title}</button></h2><div className="cs-meta"><span><Clock size={16}/>{readMins(p.body)} min read</span><span className={'cs-state '+(p.published?'is-on':'is-off')}>{p.published?'Published':'Draft'}</span><span className="cs-date"><CalendarDays size={16}/>{shortDate(p.published_at||p.created_at)}</span></div></div></div></article>
      :<article key={p.id} className="cs-card card-hover group"><button type="button" className="cs-card-img" onClick={()=>go.open(p.id)} aria-label={'Open '+p.title}>{p.cover_image?<img src={p.cover_image} alt="" loading="lazy"/>:<span className="cs-noimg"/>}<span className="cs-read">{readMins(p.body)} min Read</span></button><span className="cs-avatar cs-avatar-float" aria-hidden="true">{(p.author_name||'M').slice(0,1).toUpperCase()}</span><div className="cs-card-body"><span className="cs-chip">{p.topic_cluster||'Blog'}</span><h3><button type="button" onClick={()=>go.open(p.id)}>{p.title}</button></h3><div className="cs-meta is-muted"><span className={'cs-state '+(p.published?'is-on':'is-off')}>{p.published?'Published':'Draft'}</span><span className="cs-date"><CalendarDays size={16}/>{shortDate(p.published_at||p.created_at)}</span></div></div></article>)}</div>}
  </div>}

function Manage({mode,go}:{mode:Mode;go:Go}){const {rows,error,setError,load}=useRows(mode);const [q,setQ]=useState(''),[cat,setCat]=useState(''),[sort,setSort]=useState<{k:'title'|'cat'|'created';asc:boolean}>({k:'created',asc:false}),[sel,setSel]=useState<Set<string>>(new Set()),[confirm,setConfirm]=useState<string[]|null>(null),[busy,setBusy]=useState(false),[per,setPer]=useState(10),[ix,setIx]=useState(0);
  const all=rows??[];const cats=useMemo(()=>Array.from(new Set(all.map(p=>mode==='blog'?(p.topic_cluster||''):p.content_type).filter(Boolean))).sort(),[all,mode]);
  const list=useMemo(()=>{const s=q.trim().toLowerCase();const out=all.filter(p=>(!cat||(mode==='blog'?p.topic_cluster:p.content_type)===cat)&&(!s||(p.title+' '+p.slug).toLowerCase().includes(s)));const key=(p:Post)=>sort.k==='title'?p.title.toLowerCase():sort.k==='cat'?String(mode==='blog'?p.topic_cluster:p.content_type):p.created_at;return out.sort((a,b)=>(key(a)<key(b)?-1:key(a)>key(b)?1:0)*(sort.asc?1:-1))},[all,q,cat,sort,mode]);
  const pages=Math.max(1,Math.ceil(list.length/per));const cur=Math.min(ix,pages-1);const shown=list.slice(cur*per,cur*per+per);const allSel=shown.length>0&&shown.every(p=>sel.has(p.id));
  async function toggle(p:Post){if(!db)return;const r=await db.from('pages').update({published:!p.published,...(!p.published&&!p.published_at?{published_at:new Date().toISOString()}:{}),modified_at:new Date().toISOString()}).eq('id',p.id);if(r.error)setError(r.error.message);else await load()}
  async function remove(ids:string[]){if(!db)return;setBusy(true);const r=await db.from('pages').delete().in('id',ids);setBusy(false);setConfirm(null);if(r.error){setError(r.error.message);return}setSel(new Set());await load()}
  const th=(k:'title'|'cat'|'created',label:string)=><th><button type="button" className="cs-sort" aria-label={'Sort by '+label} onClick={()=>setSort(s=>({k,asc:s.k===k?!s.asc:k!=='created'}))}>{label}<span aria-hidden="true">{sort.k===k?(sort.asc?'↑':'↓'):'↕'}</span></button></th>;
  const noun=mode==='blog'?'post':'page';
  return <div className="ta-land"><Banner title={mode==='blog'?'Blog app':'Pages'} crumb={mode==='blog'?'Manage Blog':'Pages'}/><Tabs mode={mode} active="manage" go={go}/>
    <section className="inv-card"><div className="cs-listhead"><h2>{mode==='blog'?'Blog List':'Page List'}</h2><div className="cs-listtools"><label className="inv-search"><Search size={18}/><input placeholder={'Search '+noun+'s…'} value={q} onChange={e=>{setQ(e.target.value);setIx(0)}} aria-label={'Search '+noun+'s'}/></label><select className="cs-select" value={cat} onChange={e=>{setCat(e.target.value);setIx(0)}} aria-label="Filter by category"><option value="">{mode==='blog'?'All Categories':'All page types'}</option>{cats.map(c=><option key={c} value={c}>{mode==='blog'?c:(PAGE_TYPES.find(t=>t[0]===c)?.[1]??c)}</option>)}</select>{mode==='page'&&<button type="button" className="inv-primary" onClick={go.add}><Plus size={18}/>Create Page</button>}</div></div>
      {sel.size>0&&<div className="bulk-bar bulk-bar-wide"><span><strong>{sel.size}</strong> selected</span><button type="button" className="bulk-danger" onClick={()=>setConfirm([...sel])}><Trash size={16}/>Delete</button><button type="button" onClick={()=>setSel(new Set())}>Clear selection</button></div>}
      {error&&<p role="alert" className="inv-error">{error}</p>}
      {!rows?<p className="inv-empty">Loading…</p>:list.length===0?<div className="inv-empty"><p>{all.length?'Nothing matches this search.':'Nothing here yet.'}</p><button type="button" className="inv-primary" onClick={go.add}><Plus size={18}/>{mode==='blog'?'Add Blog':'Create Page'}</button></div>:
      <div className="inv-table-wrap"><table className="inv-table cs-table"><thead><tr><th><input type="checkbox" aria-label={'Select all '+noun+'s on this page'} checked={allSel} onChange={()=>setSel(s=>{const n=new Set(s);shown.forEach(p=>allSel?n.delete(p.id):n.add(p.id));return n})}/></th>{th('title','Title')}{th('cat',mode==='blog'?'Category':'Type')}<th>Author</th>{th('created','Created At')}<th>Published</th><th className="c">Actions</th></tr></thead>
        <tbody className="list-rows">{shown.map(p=><tr key={p.id} className={sel.has(p.id)?'is-sel':''}><td><input type="checkbox" aria-label={'Select '+p.title} checked={sel.has(p.id)} onChange={()=>setSel(s=>{const n=new Set(s);n.has(p.id)?n.delete(p.id):n.add(p.id);return n})}/></td><td><button type="button" className="cs-title" onClick={()=>go.open(p.id)}>{p.cover_image?<img src={p.cover_image} alt="" loading="lazy"/>:<span className="cs-thumb"><FileText size={18}/></span>}<span>{p.title}</span></button></td><td><span className="cs-chip">{mode==='blog'?(p.topic_cluster||'-'):(PAGE_TYPES.find(t=>t[0]===p.content_type)?.[1]??p.content_type)}</span></td><td>{p.author_name||'-'}</td><td>{numDate(p.created_at)}</td>
          <td><button type="button" role="switch" aria-checked={p.published} aria-label={(p.published?'Unpublish ':'Publish ')+p.title} className="cs-switch" onClick={()=>void toggle(p)}><span/></button></td>
          <td><div className="inv-actions"><button type="button" className="a-view" title="View" aria-label={'View '+p.title} onClick={()=>go.open(p.id)}><Eye size={16}/></button><button type="button" className="a-edit" title="Edit" aria-label={'Edit '+p.title} onClick={()=>go.edit(p.id)}><Pencil size={16}/></button><button type="button" className="a-del" title="Delete" aria-label={'Delete '+p.title} onClick={()=>setConfirm([p.id])}><Trash size={16}/></button></div></td></tr>)}</tbody></table></div>}
      {list.length>0&&<div className="inv-pager"><label>Show <select value={per} onChange={e=>{setPer(Number(e.target.value));setIx(0)}}>{[7,10,25,50].map(n=><option key={n}>{n}</option>)}</select> per page</label><span>{cur*per+1}-{Math.min(list.length,cur*per+per)} of {list.length}</span><div>{Array.from({length:pages},(_,i)=><button key={i} type="button" aria-current={i===cur?'page':undefined} onClick={()=>setIx(i)}>{i+1}</button>)}</div></div>}
    </section>
    {confirm&&<ConfirmDialog count={confirm.length} noun={noun} busy={busy} onCancel={()=>setConfirm(null)} onConfirm={()=>void remove(confirm)} detail="Links to it on the website will stop working."/>}
  </div>}

function Detail({mode,id,go}:{mode:Mode;id:string;go:Go}){const [p,setP]=useState<Post|null>(null),[error,setError]=useState('');
  useEffect(()=>{if(!db)return;void db.from('pages').select('*').eq('id',id).single().then(r=>{if(r.error)setError(r.error.message);else setP(r.data as Post)})},[id]);
  const back=mode==='blog'?go.posts:go.manage;
  if(!p)return <div className="ta-land"><Banner title={mode==='blog'?'Blog Detail':'Page Detail'} crumb="Detail" back={back}/>{error?<p role="alert" className="inv-error">{error}</p>:<p className="inv-empty">Loading…</p>}</div>;
  return <div className="ta-land"><Banner title={mode==='blog'?'Blog Detail':'Page Detail'} crumb={mode==='blog'?'Blog Detail':'Page Detail'} back={back}/>
    <article className="inv-card cs-detail"><div className="cs-detail-img">{p.cover_image?<img src={p.cover_image} alt=""/>:<span className="cs-noimg"/>}<span className="cs-read">{readMins(p.body)} min Read</span></div>
      <div className="cs-detail-head"><span className="cs-avatar cs-avatar-float" aria-hidden="true">{(p.author_name||'M').slice(0,1).toUpperCase()}</span><span className="cs-chip">{mode==='blog'?(p.topic_cluster||'Blog'):(PAGE_TYPES.find(t=>t[0]===p.content_type)?.[1]??p.content_type)}</span><h2>{p.title}</h2>
        <div className="cs-meta is-muted"><span className={'cs-state '+(p.published?'is-on':'is-off')}>{p.published?'Published':'Draft'}</span>{p.author_name&&<span>By {p.author_name}</span>}<span className="cs-date"><CalendarDays size={16}/>{shortDate(p.published_at||p.created_at)}</span></div>
        <div className="cs-detail-actions"><button type="button" className="inv-primary" onClick={()=>go.edit(p.id)}><Pencil size={16}/>Edit</button>{p.published&&<a className="cs-ghost" href={SITE+pathOf(p)} target="_blank" rel="noopener noreferrer"><Globe size={16}/>View on website</a>}</div></div>
      <div className="cs-prose">{p.summary&&<p className="cs-lead">{p.summary}</p>}<RichText blocks={richBlocks(p.body)}/>{(p.tags??[]).length>0&&<div className="cs-tags">{(p.tags??[]).map(t=><span key={t} className="cs-chip">#{t}</span>)}</div>}</div>
    </article></div>}

function Editor({mode,id,done}:{mode:Mode;id:string|null;done:(id:string|null)=>void}){
  const [p,setP]=useState<Partial<Post>>({title:'',slug:'',body:'',summary:'',cover_image:'',published:true,noindex:false,content_type:mode==='blog'?'blog':'page',parent_slug:mode==='blog'?'blog':null,topic_cluster:'',tags:[],author_name:'Magies Team',meta_title:'',meta_description:''});
  const [ready,setReady]=useState(!id),[error,setError]=useState(''),[busy,setBusy]=useState(false),[slugTouched,setSlugTouched]=useState(!!id),[cats,setCats]=useState<string[]>([]),[parents,setParents]=useState<{slug:string;title:string}[]>([]),[catPick,setCatPick]=useState(''),[tagIn,setTagIn]=useState(''),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[drag,setDrag]=useState(false),[pubDate,setPubDate]=useState(new Date().toISOString().slice(0,10));
  const fileRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{if(!db)return;void db.from('pages').select('topic_cluster,slug,title,content_type').limit(1000).then(r=>{const d=(r.data??[]) as Post[];setCats(Array.from(new Set(d.map(x=>x.topic_cluster||'').filter(Boolean))).sort());setParents(d.filter(x=>['hub','page'].includes(x.content_type)).map(x=>({slug:x.slug,title:x.title})).sort((a,b)=>a.title.localeCompare(b.title)))});
    if(id)void db.from('pages').select('*').eq('id',id).single().then(r=>{if(r.error){setError(r.error.message);return}const d=r.data as Post;setP({...d,tags:d.tags??[]});const when=d.scheduled_for||d.published_at;if(when)setPubDate(when.slice(0,10));setReady(true)})},[id]);
  useEffect(()=>{if(!file){setPreview('');return}const u=URL.createObjectURL(file);setPreview(u);return()=>URL.revokeObjectURL(u)},[file]);
  const set=<K extends keyof Post>(k:K,v:Post[K])=>setP(x=>({...x,[k]:v}));
  function pickFile(f:File|undefined|null){if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5242880){setError('Cover image must be JPEG, PNG or WebP, up to 5 MB.');return}setError('');setFile(f)}
  function addTag(){const t=tagIn.trim().replace(/^#/,'').slice(0,40);if(!t)return;setP(x=>({...x,tags:Array.from(new Set([...(x.tags??[]),t])).slice(0,20)}));setTagIn('')}
  async function save(e:FormEvent){e.preventDefault();if(!db||busy)return;setError('');const title=String(p.title??'').trim();const slug=String(p.slug??'').trim();
    if(!title){setError('Enter a title.');return}if(!SLUG.test(slug)){setError('The web address (slug) can only use lowercase letters, numbers and dashes.');return}if(!String(p.body??'').trim()){setError('Add some content before saving.');return}
    setBusy(true);try{let cover=String(p.cover_image??'').trim();
      if(file){const ext=file.type==='image/jpeg'?'jpg':file.type==='image/png'?'png':'webp';const path='blog/'+crypto.randomUUID()+'.'+ext;const up=await db.storage.from('product-images').upload(path,file,{contentType:file.type,upsert:false});if(up.error)throw up.error;cover=db.storage.from('product-images').getPublicUrl(path).data.publicUrl}
      const when=new Date(pubDate+'T08:00:00+03:00');const future=when.getTime()>Date.now()+60000;
      const payload={title:title.slice(0,200),slug,body:String(p.body),summary:String(p.summary??'').trim(),cover_image:cover,content_type:p.content_type,parent_slug:mode==='blog'?'blog':(p.parent_slug||''),topic_cluster:String(p.topic_cluster??'').trim(),tags:(p.tags??[]).slice(0,20),author_name:String(p.author_name??'').trim(),meta_title:String(p.meta_title??'').trim(),meta_description:String(p.meta_description??'').trim(),noindex:Boolean(p.noindex),published:Boolean(p.published)&&!future,published_at:Boolean(p.published)?(future?null:when.toISOString()):(p.published_at??null),scheduled_for:Boolean(p.published)&&future?when.toISOString():null,modified_at:new Date().toISOString()};
      let newId=id;if(id){const r=await db.from('pages').update(payload).eq('id',id);if(r.error)throw r.error}else{const r=await db.from('pages').insert(payload).select('id').single();if(r.error)throw r.error;newId=r.data.id}done(newId)}
    catch(err){setError(errText(err))}finally{setBusy(false)}}
  const noun=mode==='blog'?'Blog':'Page';const titleTxt=(id?'Edit ':'Add ')+noun;
  if(!ready)return <div className="ta-land"><Banner title={titleTxt} crumb={titleTxt} back={()=>done(id)}/>{error?<p role="alert" className="inv-error">{error}</p>:<p className="inv-empty">Loading…</p>}</div>;
  const img=preview||String(p.cover_image??'');
  return <form className="ta-land magies-ta" onSubmit={save} aria-label={titleTxt}><Banner title={mode==='blog'?'Blog app':'Pages'} crumb={titleTxt} back={()=>done(id)}/>
    <div className="magies-ta-grid">
      <div className="magies-ta-main">
        <section className="magies-editor-panel"><div className="magies-editor-heading"><h2>{noun} Details</h2></div><div className="magies-editor-fields">
          <label className="grid gap-1 text-sm font-semibold"><span>{noun} Title <span className="magies-ta-req">*</span></span><input className="cs-input" value={p.title??''} maxLength={200} required placeholder={noun+' Title'} onChange={e=>{set('title',e.target.value);if(!slugTouched)set('slug',slugify(e.target.value))}}/><small className="magies-ta-help">A {noun.toLowerCase()} title is required and recommended to be unique.</small></label>
          <label className="grid gap-1 text-sm font-semibold"><span>Web address</span><div className="cs-slug"><span>{SITE.replace('https://','')}{mode==='blog'?'/blog/':'/'+(p.parent_slug?p.parent_slug+'/':'')}</span><input value={p.slug??''} maxLength={90} onChange={e=>{setSlugTouched(true);set('slug',slugify(e.target.value)||e.target.value.toLowerCase())}} aria-label="Slug"/></div></label>
          <div className="grid gap-2"><span className="text-sm font-semibold">Content</span><RichTextEditor key={id??'new'} name="body_ui" label={noun+' content'} value={p.body} onChange={v=>set('body',v)}/><small className="magies-ta-help">Set a Content to the {noun.toLowerCase()} for better visibility.</small></div>
          <label className="grid gap-1 text-sm font-semibold"><span>Summary</span><textarea className="cs-input" rows={3} maxLength={400} value={p.summary??''} onChange={e=>set('summary',e.target.value)} placeholder="One or two sentences shown on listing cards and in search results"/></label>
        </div></section>
        <section className="magies-editor-panel"><div className="magies-editor-heading"><h2>Cover Image</h2></div>
          <div className={'cs-drop'+(drag?' is-drag':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);pickFile(e.dataTransfer.files?.[0])}}>
            {img?<div className="cs-drop-preview"><img src={img} alt="Cover preview"/><button type="button" className="a-del" aria-label="Remove cover image" onClick={()=>{setFile(null);set('cover_image','')}}><X size={16}/></button></div>:<><h3>Upload file</h3><p>Drag or drop your files here or click to upload</p></>}
            <button type="button" className="cs-drop-btn" onClick={()=>fileRef.current?.click()} aria-label="Choose cover image"><UploadCloud size={26}/></button><input ref={fileRef} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={e=>pickFile(e.target.files?.[0])}/></div>
          <p className="magies-ta-hint">JPEG, PNG or WebP, up to 5 MB. Wide photos (1200 × 630) look best.</p></section>
        <section className="magies-editor-panel"><div className="magies-editor-heading"><h2>SEO</h2></div><div className="magies-editor-fields">
          <label className="grid gap-1 text-sm font-semibold"><span>SEO title <em className="cs-count">{(p.meta_title??'').length}/60</em></span><input className="cs-input" maxLength={70} value={p.meta_title??''} onChange={e=>set('meta_title',e.target.value)} placeholder={p.title||'Shown in Google results'}/></label>
          <label className="grid gap-1 text-sm font-semibold"><span>SEO description <em className="cs-count">{(p.meta_description??'').length}/155</em></span><textarea className="cs-input" rows={3} maxLength={170} value={p.meta_description??''} onChange={e=>set('meta_description',e.target.value)} placeholder={p.summary||'Shown under the title in Google results'}/></label>
          <label className="magies-ta-switch"><input type="checkbox" checked={Boolean(p.noindex)} onChange={e=>set('noindex',e.target.checked)}/><span aria-hidden="true"/><div><strong>Hide from Google</strong><small>Turn off when the {noun.toLowerCase()} is ready to rank.</small></div></label>
        </div></section>
      </div>
      <aside className="magies-ta-side">
        <section className="magies-editor-panel"><div className="magies-editor-heading"><h2>{noun} Status</h2><span className={'magies-ta-dot '+(p.published?'is-on':'is-off')}/></div><select className="magies-ta-select" value={p.published?'on':''} onChange={e=>set('published',e.target.value==='on')} aria-label={noun+' status'}><option value="on">Publish</option><option value="">Draft</option></select><p className="magies-ta-hint">Set the {noun.toLowerCase()} status.</p></section>
        {mode==='blog'?<section className="magies-editor-panel"><div className="magies-editor-heading"><h2>Blog Category</h2></div><div className="magies-editor-fields">
          <div className="grid gap-1 text-sm font-semibold"><span>Categories <span className="magies-ta-req">*</span></span>{p.topic_cluster?<div className="cs-picked"><span className="cs-chip is-brand">{p.topic_cluster}<button type="button" aria-label="Remove category" onClick={()=>set('topic_cluster','')}><X size={12}/></button></span></div>:null}<input className="cs-input" list="cs-cats" value={catPick} onChange={e=>setCatPick(e.target.value)} placeholder="e.g. Buying guides" aria-label="Category"/><datalist id="cs-cats">{cats.map(c=><option key={c} value={c}/>)}</datalist><small className="magies-ta-help">Add blog to a category.</small><button type="button" className="cs-soft" onClick={()=>{if(catPick.trim()){set('topic_cluster',catPick.trim().slice(0,60));setCatPick('')}}}><Plus size={16}/>Add selected category</button></div>
          <div className="grid gap-1 text-sm font-semibold"><span>Tags</span><div className="cs-picked">{(p.tags??[]).map(t=><span key={t} className="cs-chip">#{t}<button type="button" aria-label={'Remove tag '+t} onClick={()=>set('tags',(p.tags??[]).filter(x=>x!==t))}><X size={12}/></button></span>)}</div><input className="cs-input" value={tagIn} onChange={e=>setTagIn(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'||e.key===','){e.preventDefault();addTag()}}} onBlur={addTag} placeholder="Type a tag and press Enter" aria-label="Add tag"/><small className="magies-ta-help">Add tags for blog.</small></div>
        </div></section>
        :<section className="magies-editor-panel"><div className="magies-editor-heading"><h2>Page Details</h2></div><div className="magies-editor-fields">
          <label className="grid gap-1 text-sm font-semibold"><span>Page type</span><select className="magies-ta-select" value={p.content_type} onChange={e=>set('content_type',e.target.value)}>{PAGE_TYPES.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
          <label className="grid gap-1 text-sm font-semibold"><span>Parent page</span><select className="magies-ta-select" value={p.parent_slug??''} onChange={e=>set('parent_slug',e.target.value||null)}><option value="">None (top level)</option>{parents.filter(x=>x.slug!==p.slug).map(x=><option key={x.slug} value={x.slug}>{x.title}</option>)}</select><small className="magies-ta-help">Puts this page under another in the web address.</small></label>
          <label className="grid gap-1 text-sm font-semibold"><span>Topic</span><input className="cs-input" list="cs-cats" value={p.topic_cluster??''} onChange={e=>set('topic_cluster',e.target.value)} placeholder="e.g. Water pumps"/><datalist id="cs-cats">{cats.map(c=><option key={c} value={c}/>)}</datalist></label>
        </div></section>}
        <section className="magies-editor-panel"><div className="magies-editor-heading"><h2>Publish Date</h2></div><div className="magies-editor-fields">
          <label className="grid gap-1 text-sm font-semibold"><span>Select publish date <span className="magies-ta-req">*</span></span><div className="cs-date-in"><CalendarDays size={18}/><input type="date" value={pubDate} onChange={e=>setPubDate(e.target.value)} required/></div><small className="magies-ta-help">Choose the date when this {noun.toLowerCase()} should be published. A future date schedules it.</small></label>
          <label className="grid gap-1 text-sm font-semibold"><span>Author</span><input className="cs-input" maxLength={80} value={p.author_name??''} onChange={e=>set('author_name',e.target.value)}/></label>
        </div></section>
      </aside>
    </div>
    {error&&<p className="magies-editor-error" role="alert">{error}</p>}
    <div className="magies-ta-actions"><button type="submit" className="inv-primary" disabled={busy}>{busy?'Saving…':(id?'Save Changes':'Add '+noun)}</button><button type="button" className="inv-cancel" onClick={()=>done(id)} disabled={busy}>Cancel</button></div>
  </form>}
