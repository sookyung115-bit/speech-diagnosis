'use client';

import { useEffect, useMemo, useState } from 'react';
import { REPORT_ITEMS, TYPE_INFO, TYPES, WORDS } from '@/lib/questions';
import Radar from '@/components/Radar';

const fmt = (iso) => new Date(iso).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'short', timeStyle: 'short' });
const topLabel = (r) => r.types.top.map((t) => TYPE_INFO[t].code).join(', ') || '-';

export default function Admin() {
  const [state, setState] = useState('loading'); // loading | login | ready
  const [data, setData] = useState([]);
  const [err, setErr] = useState('');
  const [pw, setPw] = useState('');
  const [group, setGroup] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);

  async function load() {
    setErr('');
    const r = await fetch('/api/admin/responses', { cache: 'no-store' });
    if (r.status === 401) { setState('login'); return; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || '불러오기 실패'); setState('ready'); return; }
    setData(j.responses); setState('ready');
  }
  useEffect(() => { load(); }, []);

  async function login(e) {
    e.preventDefault(); setErr('');
    const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || '로그인 실패'); return; }
    setPw(''); setState('loading'); load();
  }
  async function logout() { await fetch('/api/admin/logout', { method: 'POST' }); setData([]); setState('login'); }
  async function remove(r) {
    if (!confirm(`${r.name}님의 응답을 삭제할까요? 되돌릴 수 없습니다.`)) return;
    const res = await fetch(`/api/admin/responses?id=${encodeURIComponent(r.id)}`, { method: 'DELETE' });
    if (res.ok) { setData((d) => d.filter((x) => x.id !== r.id)); setOpen(null); } else alert('삭제에 실패했습니다.');
  }

  const groups = useMemo(() => [...new Set(data.map((r) => r.group).filter(Boolean))].sort(), [data]);
  const rows = useMemo(() => data.filter((r) =>
    (!group || r.group === group) && (!q || r.name.includes(q) || (r.group || '').includes(q))), [data, group, q]);

  const stats = useMemo(() => {
    const dist = { OR: 0, OS: 0, IS: 0, IR: 0 };
    const avgCounts = { OR: 0, OS: 0, IS: 0, IR: 0 };
    const item = Array(REPORT_ITEMS.length).fill(0);
    let total = 0;
    for (const r of rows) {
      r.types.top.forEach((t) => { dist[t] += 1; });
      TYPES.forEach((t) => { avgCounts[t] += r.types.counts[t]; });
      r.report.forEach((v, i) => { item[i] += v; });
      total += r.reportScore.total;
    }
    const n = rows.length || 1;
    const r1 = (x) => Math.round((x / n) * 10) / 10;
    return {
      dist, avgCounts: Object.fromEntries(TYPES.map((t) => [t, r1(avgCounts[t])])),
      item: item.map(r1), total: r1(total),
    };
  }, [rows]);

  function csv() {
    const head = ['제출일시', '이름', '소속/과정', '주 유형', 'O-R', 'O-S', 'I-S', 'I-R', '보고역량 합계', ...REPORT_ITEMS.map((_, i) => `보고${i + 1}`), '선택 표현'];
    const lines = rows.map((r) => [fmt(r.createdAt), r.name, r.group || '', topLabel(r),
      r.types.counts.OR, r.types.counts.OS, r.types.counts.IS, r.types.counts.IR, r.reportScore.total, ...r.report,
      r.selected.map((id) => WORDS[id].label).join(' / ')]);
    const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const text = '﻿' + [head, ...lines].map((l) => l.map(esc).join(',')).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    a.download = `스피치진단_${group || '전체'}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  if (state === 'loading') return <main className="wrap"><p className="muted center">불러오는 중…</p></main>;

  if (state === 'login') return (
    <main className="wrap narrow">
      <form className="card" onSubmit={login}>
        <h2>관리자 로그인</h2>
        <label className="field">비밀번호
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus autoComplete="current-password" />
        </label>
        {err && <p className="err">{err}</p>}
        <button className="btn primary" type="submit">로그인</button>
      </form>
    </main>
  );

  return (
    <main className="wrap wide">
      <header className="adminbar">
        <h1>스피치 진단 · 관리자</h1>
        <div className="actions">
          <button className="btn" onClick={load}>새로고침</button>
          <button className="btn" onClick={csv} disabled={!rows.length}>CSV 다운로드</button>
          <button className="btn" onClick={logout}>로그아웃</button>
        </div>
      </header>
      {err && <p className="err">{err}</p>}

      <div className="card filters">
        <select value={group} onChange={(e) => setGroup(e.target.value)}>
          <option value="">전체 과정</option>
          {groups.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <input placeholder="이름·과정 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted">응답 {rows.length}건</span>
      </div>

      {rows.length > 0 && (
        <div className="grid2">
          <div className="card">
            <h3>주 유형 분포</h3>
            {TYPES.map((t) => {
              const max = Math.max(1, ...Object.values(stats.dist));
              return (
                <div key={t} className="bar">
                  <span className="blabel" style={{ color: TYPE_INFO[t].color }}>{TYPE_INFO[t].code} {TYPE_INFO[t].name}</span>
                  <span className="btrack"><span className="bfill" style={{ width: `${(stats.dist[t] / max) * 100}%`, background: TYPE_INFO[t].color }} /></span>
                  <span className="bval">{stats.dist[t]}명</span>
                </div>
              );
            })}
            <p className="muted small">동점이면 해당 유형 모두에 포함됩니다.</p>
            <h3 style={{ marginTop: 18 }}>평균 선택 개수</h3>
            <div className="center"><Radar counts={stats.avgCounts} size={260} /></div>
          </div>
          <div className="card">
            <h3>보고 역량 문항별 평균 <span className="score">평균 합계 {stats.total} / 60</span></h3>
            {stats.item.map((v, i) => (
              <div key={i} className="bar" title={REPORT_ITEMS[i]}>
                <span className="bno">{i + 1}</span>
                <span className="btrack"><span className={`bfill ${v < 3 ? 'low' : ''}`} style={{ width: `${v * 20}%` }} /></span>
                <span className="bval">{v.toFixed(1)}</span>
              </div>
            ))}
            <p className="muted small">막대에 마우스를 올리면 문항 내용이 보입니다. 3점 미만은 주황색입니다.</p>
          </div>
        </div>
      )}

      <div className="card tablewrap">
        <table>
          <thead><tr><th>제출일시</th><th>이름</th><th>소속/과정</th><th>주 유형</th><th>O-R</th><th>O-S</th><th>I-S</th><th>I-R</th><th>보고역량</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} onClick={() => setOpen(r)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen(r)}>
                <td>{fmt(r.createdAt)}</td><td><b>{r.name}</b></td><td>{r.group || '-'}</td><td>{topLabel(r)}</td>
                {TYPES.map((t) => <td key={t} className="num">{r.types.counts[t]}</td>)}
                <td className="num">{r.reportScore.total}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={9} className="muted center">아직 응답이 없습니다.</td></tr>}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="modal" onClick={() => setOpen(null)}>
          <div className="card sheet" onClick={(e) => e.stopPropagation()}>
            <div className="thead">
              <h2>{open.name} <small className="muted">{open.group}</small></h2>
              <button className="btn" onClick={() => setOpen(null)}>닫기</button>
            </div>
            <p className="muted">{fmt(open.createdAt)} · 주 유형 <b>{open.types.top.map((t) => `${TYPE_INFO[t].code}(${TYPE_INFO[t].name})`).join(', ')}</b></p>
            <div className="center"><Radar counts={open.types.counts} size={280} /></div>
            <h3>선택한 표현 ({open.selected.length}개)</h3>
            <div className="picked">
              {TYPES.map((t) => (
                <p key={t}><b style={{ color: TYPE_INFO[t].color }}>{TYPE_INFO[t].code}</b>{' '}
                  {open.selected.map((id) => WORDS[id]).filter((w) => w.type === t).map((w) => w.label).join(', ') || '-'}</p>
              ))}
            </div>
            <h3>보고 역량 {open.reportScore.total} / {open.reportScore.max}점</h3>
            <ol className="replist">
              {REPORT_ITEMS.map((q, i) => <li key={i}><span className={`pill ${open.report[i] <= 2 ? 'low' : ''}`}>{open.report[i]}</span>{q}</li>)}
            </ol>
            <button className="btn danger" onClick={() => remove(open)}>이 응답 삭제</button>
          </div>
        </div>
      )}
    </main>
  );
}
