import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import { PEOPLE } from '../data';
import { catalogue, genres } from '../data/workGuide';
import type { WorkType } from '../types';

export const CatalogueContext = createContext({open:false, show:()=>{}});
export const useCatalogue = () => useContext(CatalogueContext);

export default function WorkCatalogue({open, close, select}:{
  open:boolean; close:()=>void; select:(id:string)=>void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('');
  const [term,setTerm] = useState('');
  const [last,setLast] = useState('');
  const scroll = useRef(0);
  const rows = catalogue.filter(({work,person,place,location}) =>
    (!author || work.authorId===author) && (!genre || work.type===genre) &&
    [work.title,person.name,place?.name,location].some(value=>value?.includes(term.trim())));
  useLayoutEffect(()=>{
    if (!open) { dialog.current?.close(); return; }
    dialog.current?.showModal();
    if (list.current) list.current.scrollTop = scroll.current;
    const prior = list.current?.querySelector<HTMLButtonElement>('[aria-current="true"]');
    if (prior && list.current) {
      const box = list.current.getBoundingClientRect(), row = prior.getBoundingClientRect();
      if (row.bottom > box.top && row.top < box.bottom) prior.focus({preventScroll:true});
    }
  },[open]);
  useLayoutEffect(()=>{ if (list.current) list.current.scrollTop=0; },[author,genre,term]);
  function dismiss() {scroll.current=list.current?.scrollTop??0; close();}
  return <dialog ref={dialog} className="work-index" aria-labelledby="index-name"
    onCancel={e=>{e.preventDefault();dismiss()}} onClick={e=>{if(e.target===e.currentTarget)dismiss()}}>
    <div className="index-sheet">
      <header><h2 id="index-name">诗文总目</h2><span role="status">{rows.length===catalogue.length?'共 '+rows.length:rows.length+' / '+catalogue.length} 篇</span>
        <button type="button" onClick={dismiss} aria-label="关闭诗文总目">×</button>
      </header>
      <input type="search" aria-label="搜索篇名、作者或地名" placeholder="搜篇名、作者或地名" value={term} onChange={e=>setTerm(e.target.value)} />
      <div className="index-filter" role="group" aria-label="按作者筛选">
        <button aria-pressed={!author} onClick={()=>setAuthor('')}>全部</button>
        {PEOPLE.map(p=><button key={p.id} aria-pressed={author===p.id} onClick={()=>setAuthor(p.id)}>{p.name}</button>)}
      </div>
      <div className="index-filter" role="group" aria-label="按体裁筛选">
        <button aria-pressed={!genre} onClick={()=>setGenre('')}>全部</button>
        {(Object.keys(genres) as WorkType[]).filter(k=>catalogue.some(r=>r.work.type===k)).map(k=>
          <button key={k} aria-pressed={genre===k} onClick={()=>setGenre(k)}>{genres[k]}</button>)}
      </div>
      <div className="index-columns" aria-hidden="true"><span>系年</span><span>篇名</span><span>作者</span><span>相关地点</span></div>
      <div className="index-rows" ref={list}>
        {rows.map(({work,person,time,location})=><button className="index-row" key={work.id} aria-current={last===work.id} onClick={()=>{
          setLast(work.id);dismiss();select(work.id);
        }}><span>{time}</span><strong>{work.title}</strong><span>{person.name}{work.id==='w-bianjianlun'?'（传）':''}</span><span>{location}</span></button>)}
        {!rows.length && <div className="index-empty">没有符合条件的作品。<button onClick={()=>{setAuthor('');setGenre('');setTerm('')}}>清除筛选</button></div>}
      </div>
      <footer>按系年排列，年代未定的作品列在末尾。相关地点可能是任职地、途经地或文中所写之地。</footer>
    </div>
  </dialog>;
}
