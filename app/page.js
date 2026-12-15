'use client';

import { useEffect, useState } from 'react';
import { REPORT_ITEMS, SCALE_LABELS, WORD_ROWS, TYPE_INFO, TYPES } from '@/lib/questions';
import { scoreTypes, scoreReport } from '@/lib/score';
import Radar from '@/components/Radar';

const EMPTY = { step: 0, name: '', group: '', report: Array(REPORT_ITEMS.length).fill(0), selected: [] };
const KEY = 'speech-diagnosis-draft';

export default function Home() {
  const [s, setS] = useState(EMPTY);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try { const d = JSON.parse(sessionStorage.getItem(KEY)); if (d && d.step < 3) setS({ ...EMPTY, ...d }); } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) sessionStorage.setItem(KEY, JSON.stringify(s)); }, [s, loaded]);

  const go = (step) => { setErr(''); setS((p) => ({ ...p, step })); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const answered = s.report.filter((v) => v > 0).length;

  const toggle = (id) => setS((p) => ({
    ...p, selected: p.selected.includes(id) ? p.selected.filter((x) => x !== id) : [...p.selected, id],
  }));

  async function submit() {
    if (s.selected.length === 0) { setErr('나에게 해당하는 항목을 1개 이상 선택해 주세요.'); return; }
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: s.name, group: s.group, report: s.report, selected: s.selected }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || '제출에 실패했습니다.');
      go(3);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <main className="wrap">
      <header className="hero">
        <span className="tag">개별실습</span>
        <h1>나의 스피치 스타일은?</h1>
        {s.step < 3 && (
          <ol className="steps">
            {['시작', '보고 역량 진단', '스피치 유형 분석'].map((t, i) => (
              <li key={t} className={s.step === i ? 'on' : s.step > i ? 'done' : ''}>{i + 1}. {t}</li>
            ))}
          </ol>
        )}
      </header>

      {s.step === 0 && (
        <section className="card">
          <p className="lead">두 가지 진단을 차례로 진행합니다. 정답은 없으니 <b>평소의 나</b>를 떠올리며 솔직하게 답해 주세요. (약 5분)</p>
          <ul className="bullets">
            <li><b>1부 · 보고 역량 자가진단</b> — 12문항, 각 1~5점</li>
            <li><b>2부 · 스피치 행동유형 분석</b> — 나에게 해당하는 표현을 모두 선택</li>
          </ul>
          <label className="field">이름 <span className="req">*</span>
            <input value={s.name} maxLength={40} onChange={(e) => setS({ ...s, name: e.target.value })} placeholder="홍길동" autoComplete="name" />
          </label>
          <label className="field">소속 / 과정명 <span className="opt">(선택)</span>
            <input value={s.group} maxLength={60} onChange={(e) => setS({ ...s, group: e.target.value })} placeholder="예: 신입사원 보고 스킬 1기" />
          </label>
          {err && <p className="err">{err}</p>}
          <button className="btn primary" onClick={() => (s.name.trim() ? go(1) : setErr('이름을 입력해 주세요.'))}>진단 시작하기</button>
        </section>
      )}

      {s.step === 1 && (
        <section>
          <div className="card intro">
            <h2>1부 · 보고 역량 자가진단</h2>
            <p>각 문항이 나에게 얼마나 해당하는지 선택해 주세요. <b>1점 전혀 아니다 ~ 5점 매우 그렇다</b></p>
          </div>
          {REPORT_ITEMS.map((q, i) => (
            <div key={i} className={`card q ${s.report[i] ? 'answered' : ''}`}>
              <p className="qtext"><span className="no">{i + 1}</span>{q}</p>
              <div className="scale" role="radiogroup" aria-label={`${i + 1}번 문항 점수`}>
                {[1, 2, 3, 4, 5].map((v) => (
                  <button key={v} role="radio" aria-checked={s.report[i] === v}
                    className={s.report[i] === v ? 'sel' : ''}
                    onClick={() => setS((p) => { const report = [...p.report]; report[i] = v; return { ...p, report }; })}>
                    <b>{v}</b><small>{SCALE_LABELS[v - 1]}</small>
                  </button>
                ))}
              </div>
            </div>
          ))}
          {err && <p className="err">{err}</p>}
          <div className="nav sticky">
            <button className="btn" onClick={() => go(0)}>이전</button>
            <span className="count">{answered} / {REPORT_ITEMS.length} 응답</span>
            <button className="btn primary" onClick={() => {
              const miss = s.report.findIndex((v) => !v);
              if (miss >= 0) setErr(`${miss + 1}번 문항에 응답해 주세요.`); else go(2);
            }}>다음</button>
          </div>
        </section>
      )}

      {s.step === 2 && (
        <section>
          <div className="card intro">
            <h2>2부 · 스피치 행동유형 분석</h2>
            <p>평소 나의 말하기·행동 모습에 해당하는 표현을 <b>모두</b> 선택해 주세요. 한 줄에서 여러 개를 골라도, 하나도 고르지 않아도 됩니다.</p>
          </div>
          <div className="card">
            <div className="words">
              {WORD_ROWS.map((row, r) => (
                <div key={r} className="wrow">
                  {row.map((w) => (
                    <button key={w.id} aria-pressed={s.selected.includes(w.id)}
                      className={`chip ${s.selected.includes(w.id) ? 'sel' : ''}`} onClick={() => toggle(w.id)}>
                      {w.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
          {err && <p className="err">{err}</p>}
          <div className="nav sticky">
            <button className="btn" onClick={() => go(1)} disabled={busy}>이전</button>
            <span className="count">{s.selected.length}개 선택</span>
            <button className="btn primary" onClick={submit} disabled={busy}>{busy ? '제출 중…' : '제출하고 결과 보기'}</button>
          </div>
        </section>
      )}

      {s.step === 3 && <Result s={s} onRestart={() => { sessionStorage.removeItem(KEY); setS(EMPTY); }} />}
    </main>
  );
}

function Result({ s, onRestart }) {
  const { counts, top } = scoreTypes(s.selected);
  const rep = scoreReport(s.report);
  const weak = s.report.map((v, i) => ({ v, i })).filter((x) => x.v <= 2);
  return (
    <section>
      <div className="card center">
        <p className="muted">{s.name}님의 진단 결과</p>
        <h2 className="big">
          {top.map((t) => <span key={t} style={{ color: TYPE_INFO[t].color }}>{TYPE_INFO[t].code} ({TYPE_INFO[t].name}) </span>)}
        </h2>
        {top.length > 1 && <p className="muted">두 가지 이상의 유형이 같은 점수로 나타났어요.</p>}
        <Radar counts={counts} />
      </div>

      <div className="types">
        {TYPES.map((t) => (
          <div key={t} className={`card type ${top.includes(t) ? 'top' : ''}`} style={{ '--c': TYPE_INFO[t].color }}>
            <div className="thead"><b>{TYPE_INFO[t].code} ({TYPE_INFO[t].name})</b><span>{counts[t]}개</span></div>
            <small className="muted">{TYPE_INFO[t].axis}</small>
            <ul>{TYPE_INFO[t].points.map((p) => <li key={p}>{p}</li>)}</ul>
          </div>
        ))}
      </div>

      <div className="card">
        <h3>보고 역량 자가진단 <span className="score">{rep.total} / {rep.max}점</span></h3>
        <p className="muted">문항 평균 {rep.avg}점</p>
        <div className="bars">
          {s.report.map((v, i) => (
            <div key={i} className="bar">
              <span className="bno">{i + 1}</span>
              <span className="btrack"><span className={`bfill ${v <= 2 ? 'low' : ''}`} style={{ width: `${v * 20}%` }} /></span>
              <span className="bval">{v}</span>
            </div>
          ))}
        </div>
        {weak.length > 0 && (
          <div className="weak">
            <b>보완해 보면 좋을 부분 (2점 이하)</b>
            <ul>{weak.map(({ i }) => <li key={i}>{i + 1}. {REPORT_ITEMS[i]}</li>)}</ul>
          </div>
        )}
      </div>
      <p className="muted center">응답이 제출되었습니다. 결과 화면은 캡처해 두시면 좋아요.</p>
      <div className="center"><button className="btn" onClick={onRestart}>처음으로</button></div>
    </section>
  );
}
