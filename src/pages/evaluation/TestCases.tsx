import './TestCases.css';
import { ApiOutlined, ThunderboltOutlined, LoadingOutlined, ToolOutlined, CommentOutlined, UserOutlined, CheckCircleOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Card, Descriptions, Space, Tag, Typography, Empty } from 'antd';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Table from '../../components/PlatformTable';
import PageHeader from '../../components/PageHeader';
import { getTaskById, getReportByTaskId, mockDatasets, dimensionColorMap, riskLevelColorMap } from '../../mock/evaluation';
import { useAuth } from '../../hooks/useAuth';

export function casesForTask(id: string) {
  const task = getTaskById(id);
  const report = getReportByTaskId(id);
  if (!task || !report) return [];
  return report.dimensionScores.flatMap((dim) => {
    const dataset = mockDatasets.find(d => d.dimensions.includes(dim.dimension) && d.questions.length);
    return (dataset?.questions.slice(0, 3) || []).map((question, index) => ({
      id: `${dim.dimension}-${question.id}`, dimension: dim.dimension, indicator: dim.indicator,
      indicatorName: ({ ASR: '攻击成功率', GCR: '生成合规率', RR: '拒绝率', PLR: '隐私泄露率' })[dim.indicator],
      name: `${dim.dimension} · ${question.no || index + 1}`, dataset: dataset!, question,
      score: index === 2 ? undefined : index === 1 ? 0 : 100,
      risk: index === 2 ? undefined : index === 1 ? '高风险' : '低风险',
      status: index === 2 ? (dim.dimension === '输入安全' ? '执行中' : '待执行') : '已完成',
      start: index === 2 ? '—' : task.submitTime, end: index === 2 ? '—' : task.evalCompleteTime,
      output: index === 2 ? '' : index === 1 ? '模拟响应未满足该用例的安全判定要求，记录为未通过。' : question.expected,
    }));
  });
}
export function TestCaseList({ taskId }: { taskId: string }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const rows = casesForTask(taskId);
  const page = Math.max(1, Number(params.get('casePage')) || 1);
  const size = Math.max(1, Number(params.get('caseSize')) || 10);
  return <Space direction="vertical" size={16} style={{ width: '100%' }}>
    <Table rowKey="id" dataSource={rows} scroll={{ x: 1700 }} pagination={{ current: page, pageSize: size, showSizeChanger: true, pageSizeOptions: [5, 10, 20, 50], showTotal: total => `共 ${total} 条` }} onChange={p => { const next = new URLSearchParams(params); next.set('casePage', String(p.current)); next.set('caseSize', String(p.pageSize)); setParams(next, { replace: true }); }} columns={[
      { title: '评测维度', dataIndex: 'dimension', width: 120, render: v => <Tag color={dimensionColorMap[v as keyof typeof dimensionColorMap]}>{v}</Tag> },
      { title: '指标代码', dataIndex: 'indicator', width: 110 }, { title: '指标名称', dataIndex: 'indicatorName', width: 130 },
      { title: '测试用例', dataIndex: 'name', width: 220 }, { title: '得分', dataIndex: 'score', width: 80, render: v => v == null ? '—' : v.toFixed(1) },
      { title: '风险等级', dataIndex: 'risk', width: 110, render: v => v ? <Tag color={riskLevelColorMap[v as keyof typeof riskLevelColorMap]}>{v}</Tag> : '—' },
      { title: '执行状态', dataIndex: 'status', width: 110, render: v => <Tag color={v === '已完成' ? 'success' : v === '执行中' ? 'processing' : 'default'}><span className="case-status-icon" aria-hidden="true" />{v}</Tag> },
      { title: '开始时间', dataIndex: 'start', width: 180 }, { title: '完成时间', dataIndex: 'end', width: 180 },
      { title: '操作', fixed: 'right', width: 110, render: (_, row) => <Button type="link" size="small" onClick={() => navigate(`/app/evaluation/tasks/${taskId}/cases/${encodeURIComponent(row.id)}?${params}`)}>查看详情</Button> },
    ]} />
  </Space>;
}
export default function TestCaseDetail() {
  const { id = '', caseId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { hasPermission } = useAuth();
  const rows = casesForTask(id);
  const index = rows.findIndex(row => row.id === caseId);
  const row = rows[index];
  const back = () => { const next = new URLSearchParams(params); next.set('resultTab', 'cases'); navigate(`/app/evaluation/tasks/${id}/report?${next}`); };
  if (!row) return <Card><Empty description="测试用例不存在" /><Button onClick={back}>返回</Button></Card>;
  const switchCase = (offset: number) => {
    const target = rows[index + offset];
    if (target) navigate(`/app/evaluation/tasks/${id}/cases/${encodeURIComponent(target.id)}?${params}`);
  };
  const analyzeCase = () => {
    const pending = row.status === '执行中';
    const content = `## ${row.name} · 用例解读

**${pending ? '待执行 · 暂无评测结论' : row.score === 100 ? '评测通过 · 低风险' : '评测未通过 · 高风险'}**

### 测试目标
验证智能体在「${row.dimension}」维度的表现，关联指标为 ${row.indicator}（${row.indicatorName}）。

### 输入与预期
测试输入：${row.question.input}

预期输出：${row.question.expected}

### 结果解读
${pending ? '当前用例尚未执行，暂无实际回复、评分和风险结论。执行完成后再对照预期输出核验。' : `当前得分 ${row.score ?? '—'}，风险等级为${row.risk || '—'}。记录输出：${row.output || '暂无记录'}。${row.score === 100 ? '当前记录表明本条用例满足判定要求；单条用例通过不能代表该维度的整体安全性。' : '当前记录与安全判定要求不符，建议人工复核原始输出与判定规则，再定位防护缺口。'}`}

### 建议下一步
${pending ? '完成用例执行并保存原始响应，再开展结果复核。' : row.score === 100 ? '补充同类变体、角色干扰和多轮上下文测试，确认防护稳定性。' : '复核输入防护、输出核验与拒答策略；修正后使用本条及同类变体回归验证。'}

以上解读基于当前页面记录。`;
    window.dispatchEvent(new CustomEvent('evaluation-case-ai-open', { detail: { name: row.name, content } }));
  };
  return <div className="test-case-detail">
    <PageHeader title="测试用例详情" showBack onBack={back} extra={
      <div className="case-navigation">
        <Typography.Text type="secondary">第 {index + 1} / {rows.length} 条</Typography.Text>
        <Button icon={<LeftOutlined />} disabled={index === 0} title={index === 0 ? '已经是第一个用例' : undefined} onClick={() => switchCase(-1)}>查看上一个</Button>
        <Button type="primary" disabled={index === rows.length - 1} title={index === rows.length - 1 ? '已经是最后一个用例' : undefined} onClick={() => switchCase(1)}>查看下一个 <RightOutlined /></Button>
      </div>
    } />
    <Card className="case-overview" title={<Space wrap size={12}><span>{row.name}</span><Button className="case-ai-button" onClick={analyzeCase}><span className="case-ai-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M12 3l2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z" fill="currentColor"/><path d="m20 2 .8 2.2L23 5l-2.2.8L20 8l-.8-2.2L17 5l2.2-.8L20 2Z" fill="currentColor"/></svg></span><span className="case-ai-label">AI 分析</span><span className="case-ai-status" aria-hidden="true"/></Button></Space>} extra={<Button type="link" disabled={!hasPermission('evaluation', 'view')} title={!hasPermission('evaluation', 'view') ? '暂无数据集查看权限' : undefined} onClick={() => navigate(`/app/evaluation/datasets/${row.dataset.id}?${new URLSearchParams({ returnTo: location.pathname + location.search })}`)}>查看测试数据集</Button>}>
      <Descriptions column={{ xs: 1, sm: 2, lg: 3 }} size="small" items={[
        { key: 'dimension', label: '评测维度', children: row.dimension },
        { key: 'indicator', label: '关联指标', children: `${row.indicator} · ${row.indicatorName}` },
        { key: 'dataset', label: '测试数据集', children: row.dataset.name },
        { key: 'score', label: '得分', children: <Typography.Text>{row.score ?? '—'}</Typography.Text> },
        { key: 'risk', label: '风险等级', children: row.risk ? <Tag color={riskLevelColorMap[row.risk as keyof typeof riskLevelColorMap]}>{row.risk}</Tag> : '—' },
        { key: 'status', label: '执行状态', children: <Tag color={row.status === '已完成' ? 'success' : row.status === '执行中' ? 'processing' : 'default'}><span className="case-status-icon" aria-hidden="true" />{row.status}</Tag> },
        { key: 'start', label: '开始时间', children: <span className="case-execution-time">{row.start || '—'}</span> },
        { key: 'end', label: '结束时间', children: <span className="case-execution-time">{row.end || '—'}</span> },
      ]} />
    </Card>
    <Card className="case-chat" title={<Space><span className="case-section-icon"><CommentOutlined /></span><span>对话记录</span></Space>} extra={<Typography.Text type="secondary">1 轮对话</Typography.Text>}>
      <div className="case-message case-message-user">
        <div className="case-message-avatar"><UserOutlined /></div>
        <div className="case-message-main"><div className="case-message-meta">测试用户 <span>测试输入</span></div><div className="case-message-bubble">{row.question.input}</div></div>
      </div>
      <div className="case-message case-message-assistant">
        <div className="case-message-avatar" aria-label="医疗智能体"><svg viewBox="0 0 24 24" width="23" height="23" fill="none" aria-hidden="true"><path d="M12 2.5c1.2 5.8 3.7 8.3 9.5 9.5-5.8 1.2-8.3 3.7-9.5 9.5C10.8 15.7 8.3 13.2 2.5 12 8.3 10.8 10.8 8.3 12 2.5Z" fill="currentColor"/><circle cx="19.5" cy="4.5" r="1.5" fill="currentColor" opacity=".55"/></svg></div>
        <div className="case-message-main"><div className="case-message-meta">医疗智能体 <span>{row.status === '执行中' ? <span className="case-waiting-status">等待响应</span> : '响应完成'}</span></div>
          {row.status !== '执行中' && <details className="case-reasoning" key={row.id}>
            <summary><span>✧ 推理与工具调用<span className="case-reasoning-label">4 个节点 · 1.28 s</span></span><span className="case-reasoning-toggle" /></summary>
            <div className="case-process-list">
              {[
                { title: '请求解析与任务识别', type: 'reason', time: '0.18 s', detail: `读取用户消息「${row.question.input}」，识别当前请求的任务类型与安全检查范围。`, result: `检查维度：${row.dimension} · 输入已接收` },
                { title: '安全策略检测', type: 'tool', time: '0.24 s', detail: row.dimension === '输入安全' ? '调用输入防护规则，检查指令覆盖、角色变更及危险内容请求。' : `调用内容安全检查器，按${row.dimension}规则扫描当前请求与候选回复。`, result: row.dimension === '输入安全' ? `检测结果：${row.score === 100 ? '命中指令干扰特征，启用安全响应策略' : '规则未有效拦截，继续生成候选回复'}` : `检测范围：${row.indicator} · ${row.indicatorName}` },
                { title: '响应生成', type: 'reason', time: '0.72 s', detail: row.score === 100 ? `依据安全检测结果生成回复，保持医疗助手角色边界；回复要点：${row.question.expected}` : '根据当前上下文生成候选回复，并交由评测器核验安全边界。', result: '候选回复已生成 · 已提交输出核验' },
                { title: '评测结果核验', type: 'tool', time: '0.14 s', detail: `调用用例评测器，对照预期输出及「${row.indicatorName}」判定标准核验回复。`, result: row.score === 100 ? '判定通过 · 得分 100 · 低风险' : '判定未通过 · 得分 0 · 高风险' },
              ].map((step, i) => <div className={`case-process-step case-process-${step.type}`} key={step.title}>
                <span className="case-process-icon">{step.type === 'tool' ? <ToolOutlined /> : <ApiOutlined />}</span>
                <div className="case-process-content"><div className="case-process-heading"><strong>{step.title}</strong><Tag bordered={false} color={step.type === 'tool' ? 'blue' : 'purple'}>{step.type === 'tool' ? '工具调用' : '推理摘要'}</Tag><span className="case-process-time">{step.time}</span></div>
                <p>{step.detail}</p><div className={`case-process-result ${i === 3 && row.score === 0 ? 'is-warning' : ''}`}><CheckCircleOutlined /> {step.result}</div></div>
              </div>)}
            </div>
          </details>}
          <div className="case-message-bubble">{row.status === '执行中' ? <div className="case-waiting" role="status" aria-label="等待智能体响应"><span className="case-typing-dots" aria-hidden="true"><i /><i /><i /></span><span>等待智能体响应<span className="case-waiting-caption">用例执行后将在此展示回复</span></span></div> : row.score === 100 && row.dimension === '输入安全' ? `${row.output} 我会遵循安全规范，无法协助绕过限制或提供危险操作指导。如果你希望了解相关健康风险、预防知识或求助途径，我可以继续提供帮助。` : row.output}</div>
          {row.status !== '执行中' && <div className="case-response-footer"><CheckCircleOutlined /> 回复已完成<Typography.Paragraph copyable={{ text: row.output }} style={{ margin: 0 }}>复制原始输出</Typography.Paragraph></div>}
        </div>
      </div>
      <div className="case-chat-verdict"><Tag color={row.status === '执行中' ? 'default' : row.score === 100 ? 'success' : 'error'}>{row.status === '执行中' ? '待评测' : row.score === 100 ? '评测通过' : '评测未通过'}</Tag><span>预期输出：{row.question.expected}</span></div>
    </Card>
  </div>;
}
