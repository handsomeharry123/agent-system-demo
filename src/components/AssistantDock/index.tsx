import { useState, useEffect, type ReactNode } from 'react';
import { Tooltip } from 'antd';
import './style.css';
import AgentRobotIcon from '../../pages/agent-center/smart/AgentRobotIcon';

const storageKey = 'medical-assistant-display-mode';

/** Keep the assistant mounted so docking never clears its conversation or events. */
export default function AssistantDock({ open, left, top, onOpen, children }: {
  open: boolean; left: number; top: number; onOpen: () => void; children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(storageKey) === 'collapsed'; } catch { return false; }
  });
  const change = (value: boolean) => {
    setCollapsed(value);
    try { localStorage.setItem(storageKey, value ? 'collapsed' : 'expanded'); } catch { /* Storage is optional. */ }
  };
  useEffect(() => {
    const expand = () => change(false);
    window.addEventListener('medical-assistant-expand', expand);
    return () => window.removeEventListener('medical-assistant-expand', expand);
  }, []);
  const dockTop = Math.max(16, Math.min(top, window.innerHeight - 110));
  return <>
    <div style={{ display: collapsed && !open ? 'none' : 'contents' }}>{children}</div>
    {!open && !collapsed && <Tooltip title="点击收起" placement="left">
      <button type="button" aria-label="收起医小管" className="medical-assistant-collapse" style={{ left: left + 18, top: top + 66 }} onClick={() => change(true)}>›</button>
    </Tooltip>}
    {!open && collapsed && <>
      <Tooltip title="打开医小管对话" placement="left"><button type="button" aria-label="打开医小管对话" onClick={onOpen} className="medical-assistant-docked" style={{ top: dockTop, bottom: 'auto' }}><span className="medical-assistant-peek"><AgentRobotIcon size={76} /></span></button></Tooltip>
      <Tooltip title="点击展开" placement="left"><button type="button" aria-label="展开医小管" onClick={() => change(false)} className="medical-assistant-expand" style={{ top: dockTop + 43, bottom: 'auto' }}>‹</button></Tooltip>
    </>}
  </>;
}
