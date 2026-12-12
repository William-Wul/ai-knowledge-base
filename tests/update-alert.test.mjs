import test from 'node:test'
import assert from 'node:assert/strict'
import { updateAlert } from '../scripts/update-alert.mjs'

function fixture() {
  const repo = { owner: 'test-owner', repo: 'test-repo' }
  const repository = { full_name: 'test-owner/test-repo', owner: { type: 'User' } }
  const history = []
  const issues = []
  const github = {
    rest: {
      actions: {
        listWorkflowRuns: async params => ({ data: { workflow_runs: history.filter(r => r.workflow_id === params.workflow_id) } }),
      },
      issues: {
        listForRepo: () => {},
        create: async params => {
          const issue = { ...params, number: issues.length + 1, state: 'open', user: { login: 'github-actions[bot]' } }
          issues.push(issue)
          return {data: issue}
        },
        update: async params => Object.assign(issues.find(i => i.number === params.issue_number), params),
      },
    },
    paginate: async () => issues.filter(i => i.state === 'open'),
  }
  async function finish(number, conclusion, task = 1, patch = {}) {
    const run = { id: number, run_number: number, run_attempt: 1, conclusion,
      workflow_id: task, head_repository: repository, head_branch: 'main',
      html_url: 'https://example.test/' + number,
      path: '.github/workflows/' + (task === 1 ? 'daily-sync.yml' : 'deploy.yml'), ...patch }
    history.unshift(run)
    return updateAlert(github, {repo, payload:{ repository, workflow_run: run }})
  }
  return {finish, issues}
}

test('连续失败一次提醒，后续不刷屏，恢复自动关闭，再次出错重新计数', async () => {
  const {finish, issues} = fixture()
  await finish(1, 'failure')
  await finish(1, 'failure', 1, {run_attempt: 2})
  assert.equal(issues.length, 0)
  await finish(2, 'timed_out')
  await finish(3, 'failure')
  assert.equal(issues.length, 1)
  assert.deepEqual(issues[0].assignees, ['test-owner'])
  assert.match(issues[0].body,/example.test\/1.*example.test\/2/)
  await finish(4, 'success')
  assert.equal(issues[0].state, 'closed')
  await finish(5, 'failure')
  assert.equal(issues.length, 1)
  await finish(6, 'failure')
  assert.equal(issues.length, 2)
  await finish(4, 'success', 1, { run_attempt: 2 })
  assert.equal(issues[1].state, 'open')
})

test('同步和部署分别处理，取消不等于恢复，手工创建的同名提醒不动', async () => {
  const {finish, issues} = fixture()
  issues.push({number:1, user:{login:'test-owner'}, body:'<!-- ailinkstart-alert:1 -->', state:'open'})
  for (const task of [1, 2]) {
    await finish(1, 'failure', task)
    await finish(2, 'failure', task)
  }
  assert.equal(issues.length,3)
  await finish(3, 'success')
  await finish(3, 'cancelled', 2)
  assert.deepEqual(issues.map(i => i.state), ['open','closed','open'])
  await finish(4, 'success', 2)
  assert.equal(issues[2].state,'closed')
})

test('非本仓库、非正式分支或未知任务不产生提醒', async () => {
  const {finish, issues} = fixture()
  await finish(1, 'failure')
  await finish(2, 'failure', 1, {head_branch:'feature'})
  await finish(3, 'failure', 1, {head_repository:{full_name:'other/repo'}})
  await finish(4, 'failure', 1, {path:'other.yml'})
  assert.equal(issues.length, 0)
})
