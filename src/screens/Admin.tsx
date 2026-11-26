import { useMemo, useState } from 'react';
import { C, FLOOR_IDS } from '../content';
import { readLog, resetLog, Settings, toCSV } from '../storage';
import { Icon } from '../Icon';

interface Metrics {
  participants: number;
  qrScans: Record<string, number>;
  solved: number;
  avgSolveSeconds: number | null;
  hintRate: number | null;
  completeRate: number | null;
  surveyAverage: number | null;
  visitIntentRate: number | null;
  surveyCount: number;
  hubViews: number;
  newsletterTaps: number;
  newsletterRate: number | null;
  staffRate: number | null;
  choiceStart: number;
  choiceTest: number;
}

function compute(): Metrics {
  const log = readLog();
  const by = (t: string) => log.filter((e) => e.type === t);
  const starts = by('start').length;
  const qr: Record<string, number> = {};
  FLOOR_IDS.forEach((f) => (qr[f] = log.filter((e) => e.type === 'qr_scan' && e.spot === f).length));
  const solved = by('puzzle_solved');
  const times = solved.map((e) => Number(e.value)).filter((v) => !isNaN(v));
  const finishedSessions = new Set([...solved, ...by('answer_revealed')].map((e) => e.session));
  const hintSessions = new Set(by('hint_used').map((e) => e.session));
  const withHint = [...finishedSessions].filter((s) => hintSessions.has(s)).length;
  const survey = by('survey').map((e) => Number(e.value));
  return {
    participants: starts,
    qrScans: qr,
    solved: solved.length,
    avgSolveSeconds: times.length ? times.reduce((a, b) => a + b, 0) / times.length : null,
    hintRate: finishedSessions.size ? withHint / finishedSessions.size : null,
    completeRate: starts ? by('complete').length / starts : null,
    surveyAverage: survey.length ? survey.reduce((a, b) => a + b, 0) / survey.length : null,
    visitIntentRate: survey.length ? survey.filter((v) => v >= 4).length / survey.length : null,
    surveyCount: survey.length,
    hubViews: by('hub_view').length,
    newsletterTaps: by('newsletter_tap').length,
    newsletterRate: by('hub_view').length ? new Set(by('newsletter_tap').map((e) => e.session)).size / new Set(by('hub_view').map((e) => e.session)).size : null,
    choiceStart: log.filter((e) => e.type === 'hub_choice' && e.value === 'start').length,
    choiceTest: log.filter((e) => e.type === 'hub_choice' && e.value === 'test').length,
    staffRate: starts ? new Set(by('staff_mission').map((e) => e.session)).size / starts : null
  };
}

const pct = (v: number | null) => (v == null ? '—' : Math.round(v * 100) + '');
const num = (v: number | null, d = 1) => (v == null ? '—' : v.toFixed(d));

export function Admin({ settings, setSettings, onExit, onToast }: { settings: Settings; setSettings: (f: (s: Settings) => Settings) => void; onExit: () => void; onToast: (m: string) => void }) {
  const [sample, setSample] = useState(false);
  const [tick, setTick] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const real = useMemo(compute, [tick]);
  const sm = C.sample;
  const m: Metrics = sample
    ? { participants: sm.participants, qrScans: sm.qrScans as Record<string, number>, solved: sm.solved, avgSolveSeconds: sm.avgSolveSeconds, hintRate: sm.hintRate, completeRate: sm.completeRate, surveyAverage: sm.surveyAverage, visitIntentRate: sm.visitIntentRate, surveyCount: sm.participants, hubViews: Math.round(sm.participants * (sm.completeRate as number)), newsletterTaps: Math.round(sm.participants * (sm.completeRate as number) * sm.newsletterRate), newsletterRate: sm.newsletterRate, staffRate: sm.staffRate, choiceStart: sm.choiceStart, choiceTest: sm.choiceTest }
    : real;
  const maxQr = Math.max(1, ...FLOOR_IDS.map((f) => m.qrScans[f] || 0));

  const exportCsv = () => {
    try {
      const blob = new Blob(['﻿' + toCSV(readLog())], { type: 'text/csv' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `tama-demo-log-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch {
      onToast('書き出しに失敗しました');
    }
  };

  return (
    <div className="admin">
      <header className="admin-head">
        <div>
          <span className="label">
            <Icon name="chart" size={16} /> 運営ダッシュボード
          </span>
          <h2>試験導入の計測</h2>
        </div>
        <div className="seg" role="tablist">
          <button className={!sample ? 'on' : ''} onClick={() => setSample(false)}>
            当日の実データ
          </button>
          <button className={sample ? 'on' : ''} onClick={() => setSample(true)}>
            本番想定（3か月）
          </button>
        </div>
        <button className="hud-btn" aria-label="閉じる" onClick={onExit}>
          <Icon name="close" />
        </button>
      </header>
      {sample && <div className="sample-banner">※想定値 ── {sm.label}（多摩の協業先 {sm.partners}者）</div>}

      <div className="kpis kpis-4">
        <div className="kpi kpi-hero kpi-main">
          <span className="kpi-label">最終KPI：メルマガ登録導線</span>
          <span className="kpi-value">
            <b>{pct(m.newsletterRate)}</b>%
          </span>
          <span className="kpi-sub">ゴール到達 {m.hubViews} 人中 登録ボタン {m.newsletterTaps} 回</span>
          <span className="kpi-sub">
            関心：始めたい {m.choiceStart} ／ 試したい {m.choiceTest}
          </span>
        </div>
        <div className="kpi kpi-hero">
          <span className="kpi-label">体験開始数</span>
          <span className="kpi-value">
            <b>{m.participants}</b>人
          </span>
        </div>
        <div className="kpi kpi-hero">
          <span className="kpi-label">コンプリート率（3フロア回遊）</span>
          <span className="kpi-value">
            <b>{pct(m.completeRate)}</b>%
          </span>
        </div>
        <div className="kpi kpi-hero">
          <span className="kpi-label">多摩への来訪意向（4以上）</span>
          <span className="kpi-value">
            <b>{pct(m.visitIntentRate)}</b>%
          </span>
          <span className="kpi-sub">平均 {num(m.surveyAverage)} / 5（回答 {m.surveyCount}）</span>
        </div>
      </div>

      <div className="admin-grid">
        <div className="panel-card">
          <span className="kpi-label">フロアごとのQR読み取り数</span>
          <div className="bars">
            {FLOOR_IDS.map((f) => (
              <div key={f} className="bar-row">
                <span className="bar-key">{f}</span>
                <span className="bar-track">
                  <span className="bar-fill" style={{ width: `${((m.qrScans[f] || 0) / maxQr) * 100}%` }} />
                </span>
                <b className="bar-val">{m.qrScans[f] || 0}</b>
              </div>
            ))}
          </div>
        </div>
        <div className="panel-card mini-kpis">
          <div>
            <span className="kpi-label">謎の正解数</span>
            <span className="kpi-value">
              <b>{m.solved}</b>
            </span>
          </div>
          <div>
            <span className="kpi-label">平均解答時間</span>
            <span className="kpi-value">
              <b>{num(m.avgSolveSeconds, 0)}</b>秒
            </span>
          </div>
          <div>
            <span className="kpi-label">特命達成率（スタッフと会話）</span>
            <span className="kpi-value">
              <b>{pct(m.staffRate)}</b>%
            </span>
          </div>
          <div>
            <span className="kpi-label">ヒント使用率</span>
            <span className="kpi-value">
              <b>{pct(m.hintRate)}</b>%
            </span>
          </div>
        </div>
      </div>

      <p className="admin-note">QRの読み取りログで回遊率を、ゴール時のアンケートで多摩への来訪意向を測ります。メルマガは登録ボタンのタップをここで数え、実際の登録数は登録フォーム側で src=tama-demo の付いた登録を数えます（タブレットのQRから登録した分はフォーム側でのみ集計）。</p>

      <div className="admin-tools">
        <label className="toggle">
          <input type="checkbox" checked={settings.venue} onChange={(e) => setSettings((s) => ({ ...s, venue: e.target.checked }))} />
          <span className="toggle-ui" />
          会場モード（多摩の会場）
        </label>
        <label className="toggle">
          <input type="checkbox" checked={settings.sound} onChange={(e) => setSettings((s) => ({ ...s, sound: e.target.checked }))} />
          <span className="toggle-ui" />
          効果音
        </label>
        <span className="spacer" />
        <button className="btn btn-ghost btn-sm" onClick={() => setTick((t) => t + 1)}>
          <Icon name="reset" size={18} />
          更新
        </button>
        <button className="btn btn-ghost btn-sm" onClick={exportCsv}>
          <Icon name="download" size={18} />
          CSV書き出し
        </button>
        <button className="btn btn-ghost btn-sm btn-danger" onClick={() => setConfirmReset(true)}>
          記録をリセット
        </button>
      </div>

      {confirmReset && (
        <div className="modal-back">
          <div className="modal">
            <p className="modal-title">計測記録をすべて消去しますか？</p>
            <p className="modal-text">この操作は元に戻せません。</p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
                やめる
              </button>
              <button
                className="btn"
                onClick={() => {
                  resetLog();
                  setConfirmReset(false);
                  setTick((t) => t + 1);
                  onToast('記録をリセットしました');
                }}
              >
                消去する
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
