// 只处理正式分支上的自动更新与发布。故障内容只链接任务，不公开原始报错或外部输入。
const tasks = new Map([
  ['.github/workflows/daily-sync.yml', '日报和榜单同步'],
  ['.github/workflows/deploy.yml', '网站发布'],
])
const failures = new Set(['failure', 'timed_out', 'action_required', 'startup_failure'])

export async function updateAlert(github, { repo, payload }) {
  const run = payload.workflow_run
  const task = tasks.get(run.path || payload.workflow?.path)
  if (!task || run.head_branch !== 'main' || run.head_repository?.full_name !== payload.repository.full_name
    || (!failures.has(run.conclusion) && run.conclusion !== 'success')) return '忽略非目标任务、取消或跳过的运行'

  const { data } = await github.rest.actions.listWorkflowRuns({
    ...repo, workflow_id: run.workflow_id, branch: 'main', status: 'completed', per_page: 30,
  })
  // 重新运行沿用 run_number。延迟送达的旧结果不能覆盖新状态，也不把同一轮重试算成两轮。
  const history = data.workflow_runs
  if (history.some(r => (r.run_number > run.run_number && (failures.has(r.conclusion) || r.conclusion === 'success'))
    || (r.id === run.id && r.run_attempt > run.run_attempt))) return '已有更新的运行结果'
  const previous = history.filter(r => r.run_number < run.run_number && (failures.has(r.conclusion) || r.conclusion === 'success'))
    .sort((a, b) => b.run_number - a.run_number)[0]
  const recovered = run.conclusion === 'success'
  if (!recovered && !failures.has(previous?.conclusion)) return '本轮失败，等待下一轮结果'

  const marker = `<!-- ailinkstart-alert:${run.workflow_id} -->`
  const issues = await github.paginate(github.rest.issues.listForRepo, {
    ...repo, state: 'open', creator: 'github-actions[bot]', per_page: 100,
  })
  const issue = issues.find(i => !i.pull_request && i.user?.login === 'github-actions[bot]' && i.body?.startsWith(marker))
  if (recovered) {
    if (!issue) return '当前无待关闭的提醒'
    await github.rest.issues.update({
      ...repo, issue_number: issue.number, state: 'closed', state_reason: 'completed',
      body: `${issue.body}\n\n[第 ${run.run_number} 次任务](${run.html_url}) 已成功，自动关闭此提醒。`,
    })
    return `已关闭提醒 #${issue.number}`
  }
  if (issue) return `已有提醒 #${issue.number}，不重复创建`
  const { data: created } = await github.rest.issues.create({
    ...repo, title: `[网站巡检] ${task}连续失败，请检查`,
    body: `${marker}\n${task}连续两次未成功。请查看[上一次运行](${previous.html_url})和[本次运行](${run.html_url})，核对[线上数据](https://ailinkstart.com/site-health.json)。\n\n下次该任务成功后，此提醒会自动关闭。`,
    ...(payload.repository.owner.type === 'User' ? { assignees: [repo.owner] } : {}),
  })
  return `已创建提醒 #${created.number}`
}
