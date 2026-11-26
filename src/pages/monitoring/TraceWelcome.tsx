import React, { useLayoutEffect, useRef } from 'react';
import './TraceWelcome.css';
import { Button, Space } from 'antd';
export default function TraceWelcome({tab: sessionAnalysis, onSelect, confirmation}: {tab: string; onSelect: (question: string) => void; confirmation?: {yes: () => void; no: () => void; target: string}}) {
 const ref = useRef<HTMLElement>(null);
 useLayoutEffect(() => {
   const bubble = ref.current?.closest<HTMLElement>('.trace-entry-welcome');
   let robot = document.querySelector<HTMLElement>('[aria-label="唤起智能填写助手（医小管），可拖拽到任意位置"]');
   if (!bubble) return;
   const place = () => {
     if (!robot?.isConnected || robot.getClientRects().length === 0) {
       bubble.style.visibility = 'hidden';
       return;
     }
     const r = robot.getBoundingClientRect();
     const width = bubble.offsetWidth, height = bubble.offsetHeight;
     bubble.style.left = `${Math.max(8, Math.min(r.left - 12 - width, window.innerWidth - width - 8))}px`;
     bubble.style.top = `${Math.max(8, Math.min(r.top - 12 - height, window.innerHeight - height - 8))}px`;
     bubble.style.right = 'auto';
     bubble.style.bottom = 'auto';
     bubble.style.visibility = 'visible';
   };
   place();
   const observer = new MutationObserver(place);
   const bindRobot = () => {
     robot = document.querySelector<HTMLElement>('[aria-label="唤起智能填写助手（医小管），可拖拽到任意位置"]');
     observer.disconnect();
     // Dock collapse hides an ancestor, leaving the robot mounted with a zero rect.
     for (let anchor = robot; anchor && anchor !== document.body; anchor = anchor.parentElement) {
       observer.observe(anchor, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
     }
     place();
   };
   // The assistant can mount after this portal, or be replaced on navigation.
   const mountObserver = new MutationObserver(bindRobot);
   mountObserver.observe(document.body, { childList: true, subtree: true });
   bindRobot();
   const resize = new ResizeObserver(place);
   resize.observe(bubble);
   window.addEventListener('resize', place);
   return () => { observer.disconnect(); mountObserver.disconnect(); resize.disconnect(); window.removeEventListener('resize', place); };
 }, []);
 if (confirmation) return <section ref={ref} className="trace-welcome" aria-label="诊断确认"><div className="trace-welcome-eyebrow">医小管</div><p>是否需要为你生成诊断报告？</p><p style={{fontSize:11,color:'#8c8c8c',overflowWrap:'anywhere'}}>{confirmation.target}</p><Space><Button type="primary" size="small" onClick={confirmation.yes}>是</Button><Button size="small" onClick={confirmation.no}>否</Button></Space></section>;
 return <section ref={ref} className="trace-welcome"><div className="trace-welcome-eyebrow">医小管</div><h3>你好！我是医小管。</h3><p>{sessionAnalysis === 'Traces' ? '我可以帮你分析链路耗时、定位失败原因并优化调用成本，请选择一个问题开始。' : sessionAnalysis === 'Observations' ? '我可以帮你排查模型与工具调用节点，分析耗时、错误和 Token 消耗，请选择一个问题开始。' : sessionAnalysis === '观测诊断' ? '我可以帮你梳理诊断结果、定位异常根因并制定优化建议，请选择一个问题开始。' : '我能帮你更高效地获取会话信息并提供分析支持，你可以随时向我提问。'}</p><div className="trace-welcome-options">{(sessionAnalysis === 'Traces' ? ['最近一小时内，哪些链路执行失败？原因是什么？', '最近一小时内，哪条链路耗时最长？如何提速？', '最近一小时内，哪条链路成本最高？如何降本？'] : sessionAnalysis === 'Observations' ? ['最近一小时内，哪些调用节点报错？如何修复？', '最近一小时内，哪个调用节点耗时最长？如何优化？', '最近一小时内，哪个模型节点 Token 消耗最高？如何降低？'] : sessionAnalysis === '观测诊断' ? ['当前有哪些诊断异常需要优先处理？', '这些异常的主要根因是什么？如何排查？', '针对当前诊断结果，有哪些可执行的优化建议？'] : ['最近一小时内，哪个会话费用最高？如何降本？', '最近一小时内，哪个会话响应最慢？如何提速？', '最近一小时内，哪个会话跑偏了？如何更准确？']).map((question, index) => <button type="button" key={question} onClick={() => onSelect(question)}><span className="trace-welcome-number">{String(index + 1).padStart(2, '0')}</span><span>{question}</span><span className="trace-welcome-arrow" aria-hidden="true">↗</span></button>)}</div></section>;
}
