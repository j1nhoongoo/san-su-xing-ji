import { useRef, useState } from 'react';
import { PLACES } from '../data';

export default function PlaceFinder({ pause, select }: { pause: () => void; select: (id: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const term = query.trim();
  const results = PLACES.filter(p => [p.name, p.songName, p.modernName].some(name => name.includes(term)));
  function choose(id: string) {
    dialog.current?.close();
    select(id);
  }
  return <>
    <button type="button" className="map-inscription" aria-haspopup="dialog" onClick={() => {
      pause();
      dialog.current?.showModal();
      input.current?.focus();
    }}><span className="map-inscription__title">找地点</span></button>
    <dialog className="map-guide place-finder" ref={dialog} aria-labelledby="finder-title"
      onClose={() => setQuery('')} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <header><h2 id="finder-title">找地点</h2><button type="button" onClick={() => dialog.current?.close()}>返回地图 ×</button></header>
        <form onSubmit={e => { e.preventDefault(); if (results.length === 1) choose(results[0].id);
            else dialog.current?.querySelector<HTMLButtonElement>('.finder-list button')?.focus(); }}>
          <input ref={input} type="search" aria-label="搜索古今地名" placeholder="输入古今地名，如黄州、黄冈" value={query} onChange={e => setQuery(e.target.value)} />
          <p role="status">{results.length ? results.length + ' 处地点 · 定位并查看历年资料，保留当前年份' : '未找到匹配地点，请试试古称或今名。'}</p>
        </form>
        <div className="finder-list" key={term}>
          {results.map(p => <button key={p.id} type="button" onClick={() => choose(p.id)}>
            <span>{p.name}{p.name !== p.songName && <small> · {p.songName}</small>}</span><small>{p.modernName}</small>
          </button>)}
        </div>
      </div>
    </dialog>
  </>;
}
