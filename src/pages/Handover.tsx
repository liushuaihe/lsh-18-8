import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMonitorStore } from '@/store/useMonitorStore';
import { TopBar } from '@/components/TopBar/TopBar';
import {
  SHIFT_LABELS, SHIFT_TIME_RANGES, ShiftType,
  UnresolvedItem, OperationLog,
} from '@/types';
import {
  ArrowLeft, Users, Clock, AlertTriangle, ShieldAlert,
  Bell, Link, CheckCircle, XCircle, Send, FileText,
  History, Activity, ChevronDown, ChevronUp,
} from 'lucide-react';

const UNRESOLVED_ICONS: Record<UnresolvedItem['type'], React.ReactNode> = {
  fault: <ShieldAlert size={14} />,
  fuse: <ShieldAlert size={14} />,
  unacked_alert: <Bell size={14} />,
  blocked: <Link size={14} />,
};

const UNRESOLVED_LABELS: Record<UnresolvedItem['type'], string> = {
  fault: '设备故障',
  fuse: '熔断保护',
  unacked_alert: '未确认报警',
  blocked: '依赖阻断',
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function durationText(startTs: number): string {
  const ms = Date.now() - startTs;
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  if (h > 0) return `${h}小时${m}分钟`;
  return `${m}分钟`;
}

const ACTION_LABELS: Record<OperationLog['action'], string> = {
  HANDOVER_SUBMIT: '交班成功',
  HANDOVER_BLOCKED: '交班拒绝',
  SHIFT_START: '班次开始',
  ALERT_ACK: '报警确认',
  DEVICE_TOGGLE: '设备操作',
  FUSE_RESET: '熔断恢复',
  FAULT_SIMULATE: '故障模拟',
};

const ACTION_COLORS: Record<OperationLog['action'], string> = {
  HANDOVER_SUBMIT: 'text-emerald-400',
  HANDOVER_BLOCKED: 'text-rose-400',
  SHIFT_START: 'text-cyber-cyan',
  ALERT_ACK: 'text-amber-400',
  DEVICE_TOGGLE: 'text-sky-400',
  FUSE_RESET: 'text-violet-400',
  FAULT_SIMULATE: 'text-orange-400',
};

export default function Handover() {
  const navigate = useNavigate();
  const {
    currentShift, handoverRecords, operationLogs,
    getUnresolvedItems, getAvailableTeams, getNextShiftType, submitHandover,
    acknowledgeAlert,
  } = useMonitorStore();

  const unresolved = getUnresolvedItems();
  const teams = getAvailableTeams();

  const defaultNextShift = getNextShiftType(currentShift.shiftType);
  const defaultNextTeam = teams.find(t => t.id !== currentShift.team.id) || teams[0];

  const [toShiftType, setToShiftType] = useState<ShiftType>(defaultNextShift);
  const [toTeamId, setToTeamId] = useState<string>(defaultNextTeam.id);
  const [toOperator, setToOperator] = useState<string>(defaultNextTeam.leader);
  const [remarks, setRemarks] = useState<string>('');
  const [resultMsg, setResultMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showRecords, setShowRecords] = useState(true);
  const [showLogs, setShowLogs] = useState(true);
  const [showBrowserDetail, setShowBrowserDetail] = useState<string | null>(null);

  const selectedTeam = teams.find(t => t.id === toTeamId) || teams[0];
  const hasUnresolved = unresolved.length > 0;
  const critCount = unresolved.filter(i => i.level === 'critical').length;

  const handleOperatorChange = (teamId: string) => {
    const team = teams.find(t => t.id === teamId);
    if (team) {
      setToTeamId(teamId);
      setToOperator(team.leader);
    }
  };

  const handleSubmit = () => {
    if (!toOperator.trim()) {
      setResultMsg({ type: 'error', text: '请输入接岗操作员姓名' });
      return;
    }
    const result = submitHandover({
      toShiftType,
      toTeam: selectedTeam,
      toOperator: toOperator.trim(),
      remarks: remarks.trim(),
    });
    if (result.success) {
      setResultMsg({ type: 'success', text: `交班成功！已交接给 ${selectedTeam.name} - ${toOperator}` });
      setRemarks('');
      setTimeout(() => {
        setResultMsg(null);
        navigate('/');
      }, 2000);
    } else {
      setResultMsg({ type: 'error', text: result.reason || '交班失败' });
    }
  };

  const handleQuickAckAlert = (alertId: string) => {
    acknowledgeAlert(alertId);
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-cyber-bg overflow-hidden relative">
      <div className="absolute inset-0 pointer-events-none cyber-grid opacity-30" />
      <div className="absolute inset-0 pointer-events-none bg-noise" />

      <TopBar />

      <div className="flex-1 overflow-auto relative z-10 p-5">
        <div className="max-w-[1400px] mx-auto flex flex-col gap-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/')}
                className="w-10 h-10 rounded-lg border border-cyber-cyan/40 bg-cyber-cyan/5 flex items-center justify-center
                  text-cyber-cyan hover:bg-cyber-cyan/15 hover:border-cyber-cyan/60 transition-all"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <h1 className="font-orbitron text-xl tracking-[0.2em] text-cyber-cyan neon-text-cyan">
                  班组交接控制台
                </h1>
                <p className="text-xs font-mono text-slate-500 mt-0.5 tracking-wider">
                  SHIFT HANDOVER CONSOLE · CYBER WORKSHOP v2.077
                </p>
              </div>
            </div>

            {resultMsg && (
              <div className={`px-4 py-2 rounded-md border font-mono text-sm flex items-center gap-2 animate-pulse
                ${resultMsg.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/50 text-rose-300'
                }`}>
                {resultMsg.type === 'success' ? <CheckCircle size={16} /> : <XCircle size={16} />}
                {resultMsg.text}
              </div>
            )}
          </div>

          <div className="grid grid-cols-12 gap-5">
            {/* LEFT COLUMN: Current Shift + Unresolved */}
            <div className="col-span-12 lg:col-span-7 flex flex-col gap-5">
              {/* Current Shift Card */}
              <div className="rounded-xl border border-cyber-cyan/30 bg-cyber-card/70 backdrop-blur-sm overflow-hidden">
                <div className="px-5 py-3 border-b border-cyber-line/60 bg-cyber-cyan/5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users size={15} className="text-cyber-cyan" />
                    <span className="font-orbitron text-sm tracking-widest text-cyber-cyan">当前班次</span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                    <Activity size={9} className="animate-pulse-led" />
                    ACTIVE
                  </span>
                </div>
                <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
                  <InfoCell
                    label="班次类型"
                    value={SHIFT_LABELS[currentShift.shiftType]}
                    sub={SHIFT_TIME_RANGES[currentShift.shiftType]}
                    icon={<Clock size={13} />}
                  />
                  <InfoCell
                    label="值班班组"
                    value={currentShift.team.name}
                    sub={`组长: ${currentShift.team.leader}`}
                    icon={<Users size={13} />}
                  />
                  <InfoCell
                    label="当前操作员"
                    value={currentShift.operator}
                    sub={`成员 ${currentShift.team.members.length} 人`}
                    icon={<FileText size={13} />}
                  />
                  <InfoCell
                    label="当班时长"
                    value={durationText(currentShift.startTime)}
                    sub={formatTime(currentShift.startTime)}
                    icon={<History size={13} />}
                  />
                </div>
              </div>

              {/* Unresolved Items */}
              <div className={`rounded-xl border overflow-hidden
                ${hasUnresolved
                  ? critCount > 0
                    ? 'border-rose-500/50 bg-rose-950/20'
                    : 'border-amber-500/50 bg-amber-950/15'
                  : 'border-emerald-500/40 bg-emerald-950/10'
                }`}>
                <div className={`px-5 py-3 border-b flex items-center justify-between
                  ${hasUnresolved
                    ? critCount > 0
                      ? 'border-rose-500/30 bg-rose-500/10'
                      : 'border-amber-500/30 bg-amber-500/10'
                    : 'border-emerald-500/30 bg-emerald-500/10'
                  }`}>
                  <div className="flex items-center gap-2">
                    <AlertTriangle size={15} className={hasUnresolved ? (critCount > 0 ? 'text-rose-400 animate-blink-led' : 'text-amber-400') : 'text-emerald-400'} />
                    <span className={`font-orbitron text-sm tracking-widest
                      ${hasUnresolved ? (critCount > 0 ? 'text-rose-300' : 'text-amber-300') : 'text-emerald-300'}`}>
                      未清项检查 · {unresolved.length} 项
                      {critCount > 0 && <span className="ml-2 text-rose-400">(严重 {critCount})</span>}
                    </span>
                  </div>
                  {hasUnresolved ? (
                    <span className="text-[10px] font-mono text-rose-300 px-2 py-0.5 rounded border border-rose-500/40 bg-rose-500/10 animate-blink-led">
                      ⚠ 禁止交班
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/40 bg-emerald-500/10">
                      ✓ 允许交班
                    </span>
                  )}
                </div>

                <div className="p-4">
                  {!hasUnresolved ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-2 text-emerald-400">
                      <CheckCircle size={40} className="opacity-70" />
                      <div className="font-mono text-sm">所有项已处理，状态良好</div>
                      <div className="text-[11px] text-slate-500">系统无未清故障、熔断或未确认报警</div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 max-h-[340px] overflow-auto pr-1">
                      {unresolved.map(item => (
                        <div
                          key={item.id}
                          className={`p-3 rounded-lg border flex items-start gap-3 transition-all hover:bg-white/5
                            ${item.level === 'critical'
                              ? 'border-rose-500/40 bg-rose-500/5'
                              : 'border-amber-500/40 bg-amber-500/5'
                            }`}
                        >
                          <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5
                            ${item.level === 'critical'
                              ? 'bg-rose-500/15 text-rose-300 border border-rose-500/40'
                              : 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                            }`}>
                            {UNRESOLVED_ICONS[item.type]}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded
                                ${item.level === 'critical'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                }`}>
                                {UNRESOLVED_LABELS[item.type]}
                              </span>
                              <span className={`text-sm font-medium
                                ${item.level === 'critical' ? 'text-rose-200' : 'text-amber-200'}`}>
                                {item.title}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-1 font-mono break-all">
                              {item.detail}
                            </div>
                          </div>
                          {item.type === 'unacked_alert' && item.refId && (
                            <button
                              onClick={() => handleQuickAckAlert(item.refId!)}
                              className="flex-shrink-0 px-2.5 py-1 text-[10px] rounded border border-cyber-cyan/40 bg-cyber-cyan/10
                                text-cyber-cyan hover:bg-cyber-cyan/20 hover:border-cyber-cyan/60 transition-all font-mono"
                            >
                              确认
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Handover Records */}
              <div className="rounded-xl border border-cyber-line/60 bg-cyber-card/50 overflow-hidden">
                <button
                  onClick={() => setShowRecords(v => !v)}
                  className="w-full px-5 py-3 border-b border-cyber-line/60 bg-cyber-panel/40 flex items-center justify-between hover:bg-cyber-panel/60 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <History size={15} className="text-cyber-cyan" />
                    <span className="font-orbitron text-sm tracking-widest text-cyber-cyan">
                      历史交接记录 · {handoverRecords.length}
                    </span>
                  </div>
                  {showRecords ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                </button>
                {showRecords && (
                  <div className="max-h-[300px] overflow-auto">
                    {handoverRecords.length === 0 ? (
                      <div className="py-8 text-center text-xs font-mono text-slate-500">暂无交接记录</div>
                    ) : (
                      <div className="divide-y divide-cyber-line/40">
                        {handoverRecords.map(rec => (
                          <div key={rec.id} className="p-4 hover:bg-white/5 transition-colors">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border
                                    ${rec.status === 'success'
                                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                                    }`}>
                                    {rec.status === 'success' ? '成功' : '失败'}
                                  </span>
                                  <span className="text-sm text-slate-200">
                                    {SHIFT_LABELS[rec.fromShift.shiftType]} {rec.fromShift.team.name}
                                    <span className="mx-1.5 text-cyber-cyan">→</span>
                                    {SHIFT_LABELS[rec.toShift.shiftType]} {rec.toShift.team.name}
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                                  <span>交班人: {rec.handoverOperator}</span>
                                  <span>接班人: {rec.takeoverOperator}</span>
                                  <span>{formatTime(rec.timestamp)}</span>
                                </div>
                                {rec.remarks && (
                                  <div className="text-[11px] font-mono text-slate-400 mt-1.5 bg-cyber-panel/50 px-2 py-1 rounded border-l-2 border-cyber-cyan/50">
                                    📝 {rec.remarks}
                                  </div>
                                )}
                                {rec.failureReason && (
                                  <div className="text-[11px] font-mono text-rose-400 mt-1.5">
                                    ✗ {rec.failureReason}
                                  </div>
                                )}
                                {rec.unresolvedItemsSnapshot.length > 0 && (
                                  <div className="text-[10px] font-mono text-amber-400 mt-1">
                                    快照: {rec.unresolvedItemsSnapshot.length} 项未清
                                    {rec.unresolvedItemsSnapshot.some(i => i.level === 'critical') && (
                                      <span className="text-rose-400 ml-1">
                                        (含严重 {rec.unresolvedItemsSnapshot.filter(i => i.level === 'critical').length})
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              <button
                                onClick={() => setShowBrowserDetail(v => v === rec.id ? null : rec.id)}
                                className="text-[10px] font-mono text-slate-500 hover:text-cyber-cyan transition-colors px-2 py-0.5 border border-cyber-line/40 rounded hover:border-cyber-cyan/40"
                              >
                                {showBrowserDetail === rec.id ? '隐藏留痕' : '留痕'}
                              </button>
                            </div>
                            {showBrowserDetail === rec.id && (
                              <div className="mt-3 p-3 rounded-lg bg-cyber-panel/70 border border-cyber-line/40 text-[10px] font-mono space-y-1.5">
                                <div className="text-slate-500">BROWSER FINGERPRINT · 留痕信息</div>
                                <div><span className="text-slate-500">提交时间:</span> <span className="text-slate-300">{formatTime(rec.browserInfo.timestamp)}</span></div>
                                <div><span className="text-slate-500">页面URL:</span> <span className="text-cyber-cyan break-all">{rec.browserInfo.location}</span></div>
                                <div className="pt-1 border-t border-cyber-line/30">
                                  <span className="text-slate-500">User-Agent:</span>
                                  <div className="text-slate-400 mt-1 break-all leading-relaxed p-2 bg-black/30 rounded">{rec.browserInfo.userAgent}</div>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Handover Form + Operation Logs */}
            <div className="col-span-12 lg:col-span-5 flex flex-col gap-5">
              {/* Handover Form */}
              <div className={`rounded-xl border overflow-hidden
                ${hasUnresolved ? 'border-rose-500/40' : 'border-cyber-cyan/40'}`}>
                <div className={`px-5 py-3 border-b flex items-center gap-2
                  ${hasUnresolved
                    ? 'border-rose-500/30 bg-rose-500/8'
                    : 'border-cyber-cyan/30 bg-cyber-cyan/8'
                  }`}>
                  <Send size={15} className={hasUnresolved ? 'text-rose-400' : 'text-cyber-cyan'} />
                  <span className={`font-orbitron text-sm tracking-widest
                    ${hasUnresolved ? 'text-rose-300' : 'text-cyber-cyan'}`}>
                    执行交班
                  </span>
                </div>

                <div className="p-5 space-y-4">
                  {/* Shift Type */}
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-2 uppercase tracking-wider">
                      下一班次
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['morning', 'afternoon', 'night'] as ShiftType[]).map(s => (
                        <button
                          key={s}
                          onClick={() => setToShiftType(s)}
                          className={`p-2.5 rounded-lg border transition-all
                            ${toShiftType === s
                              ? 'border-cyber-cyan/60 bg-cyber-cyan/15 text-cyber-cyan'
                              : 'border-cyber-line/60 bg-cyber-panel/40 text-slate-300 hover:border-cyber-cyan/30 hover:bg-cyber-panel/70'
                            }`}
                        >
                          <div className="text-sm font-medium">{SHIFT_LABELS[s]}</div>
                          <div className="text-[9px] font-mono opacity-70 mt-0.5">{SHIFT_TIME_RANGES[s]}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Team */}
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-2 uppercase tracking-wider">
                      接班班组
                    </label>
                    <select
                      value={toTeamId}
                      onChange={e => handleOperatorChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-cyber-line/60 bg-cyber-panel/50
                        text-slate-200 font-mono text-sm focus:border-cyber-cyan/60 focus:outline-none
                        focus:bg-cyber-panel/80 transition-all cursor-pointer"
                    >
                      {teams.map(t => (
                        <option key={t.id} value={t.id} className="bg-cyber-panel">
                          {t.name} · 组长 {t.leader}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Operator */}
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-2 uppercase tracking-wider">
                      接岗操作员
                    </label>
                    <select
                      value={toOperator}
                      onChange={e => setToOperator(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-lg border border-cyber-line/60 bg-cyber-panel/50
                        text-slate-200 font-mono text-sm focus:border-cyber-cyan/60 focus:outline-none
                        focus:bg-cyber-panel/80 transition-all cursor-pointer"
                    >
                      {selectedTeam.members.map(m => (
                        <option key={m} value={m} className="bg-cyber-panel">
                          {m}{m === selectedTeam.leader ? ' (组长)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Summary */}
                  <div className="p-3 rounded-lg bg-cyber-panel/50 border border-cyber-line/50">
                    <div className="text-[10px] font-mono text-slate-500 mb-1.5 uppercase tracking-wider">交接预览</div>
                    <div className="font-mono text-sm flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-slate-300">{currentShift.team.name}</span>
                      <span className="text-cyber-cyan">[{currentShift.operator}]</span>
                      <span className="text-slate-500">→</span>
                      <span className="text-emerald-300">{selectedTeam.name}</span>
                      <span className="text-cyber-cyan">[{toOperator || '-'}]</span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 mt-1.5">
                      {SHIFT_LABELS[currentShift.shiftType]} → {SHIFT_LABELS[toShiftType]}
                    </div>
                  </div>

                  {/* Remarks */}
                  <div>
                    <label className="block text-[11px] font-mono text-slate-400 mb-2 uppercase tracking-wider">
                      交接备注
                    </label>
                    <textarea
                      value={remarks}
                      onChange={e => setRemarks(e.target.value)}
                      rows={3}
                      placeholder="输入班次关键事项、设备状态说明、注意事项等..."
                      className="w-full px-3 py-2.5 rounded-lg border border-cyber-line/60 bg-cyber-panel/50
                        text-slate-200 font-mono text-sm focus:border-cyber-cyan/60 focus:outline-none
                        focus:bg-cyber-panel/80 transition-all resize-none placeholder:text-slate-600"
                    />
                  </div>

                  {/* Submit */}
                  <button
                    onClick={handleSubmit}
                    disabled={hasUnresolved || !toOperator.trim()}
                    className={`w-full py-3.5 rounded-lg border font-orbitron text-sm tracking-[0.2em] flex items-center justify-center gap-2
                      transition-all duration-200
                      ${hasUnresolved || !toOperator.trim()
                        ? 'border-slate-700 bg-slate-800/50 text-slate-600 cursor-not-allowed'
                        : 'border-emerald-500/60 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-500/80 shadow-[0_0_20px_rgba(16,185,129,0.15)]'
                      }`}
                  >
                    {hasUnresolved ? (
                      <><XCircle size={16} /> 存在未清项 · 禁止交班</>
                    ) : (
                      <><CheckCircle size={16} /> 确认并提交交班</>
                    )}
                  </button>

                  {hasUnresolved && (
                    <div className="text-[11px] font-mono text-rose-400 text-center px-3">
                      ⚠ 请先处理所有未清项（故障、熔断、依赖阻断、未确认报警）后方可交班
                    </div>
                  )}
                </div>
              </div>

              {/* Operation Logs */}
              <div className="rounded-xl border border-cyber-line/60 bg-cyber-card/50 overflow-hidden flex-1 min-h-[300px]">
                <button
                  onClick={() => setShowLogs(v => !v)}
                  className="w-full px-5 py-3 border-b border-cyber-line/60 bg-cyber-panel/40 flex items-center justify-between hover:bg-cyber-panel/60 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Activity size={15} className="text-cyber-cyan" />
                    <span className="font-orbitron text-sm tracking-widest text-cyber-cyan">
                      操作留痕日志 · {operationLogs.length}
                    </span>
                  </div>
                  {showLogs ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                </button>
                {showLogs && (
                  <div className="max-h-[380px] overflow-auto">
                    {operationLogs.length === 0 ? (
                      <div className="py-8 text-center text-xs font-mono text-slate-500">暂无操作日志</div>
                    ) : (
                      <div className="divide-y divide-cyber-line/40">
                        {operationLogs.map(log => (
                          <div key={log.id} className="p-3 hover:bg-white/5 transition-colors">
                            <div className="flex items-start gap-2.5">
                              <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-cyber-cyan/60 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className={`text-[10px] font-mono font-bold ${ACTION_COLORS[log.action]}`}>
                                    [{ACTION_LABELS[log.action]}]
                                  </span>
                                  {log.target && (
                                    <span className="text-[10px] font-mono text-violet-300 bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 rounded">
                                      {log.target}
                                    </span>
                                  )}
                                  <span className="text-[10px] font-mono text-slate-500 ml-auto">
                                    {formatTime(log.timestamp)}
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono text-slate-300 mt-1 break-all leading-relaxed">
                                  {log.detail}
                                </div>
                                <div className="flex items-center gap-3 mt-1.5 text-[9px] font-mono text-slate-600">
                                  <span>操作员: {log.operator}</span>
                                  <span className="truncate">UA: {log.browserInfo.userAgent.slice(0, 50)}...</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface InfoCellProps {
  label: string;
  value: string;
  sub?: string;
  icon?: React.ReactNode;
}

function InfoCell({ label, value, sub, icon }: InfoCellProps) {
  return (
    <div className="p-3 rounded-lg bg-cyber-panel/50 border border-cyber-line/40">
      <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500 uppercase tracking-wider mb-1.5">
        {icon}
        {label}
      </div>
      <div className="text-base font-medium text-slate-100 leading-tight">{value}</div>
      {sub && <div className="text-[11px] font-mono text-cyber-cyan/80 mt-1">{sub}</div>}
    </div>
  );
}
