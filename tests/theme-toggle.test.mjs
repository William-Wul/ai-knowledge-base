import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createSSRApp } from 'vue'
import { parse } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'
import { SITE_NAV } from '../docs/.vitepress/navigationData.js'

function template(name) {
  const file = new URL(`../docs/.vitepress/theme/components/${name}.vue`, import.meta.url)
  return parse(readFileSync(file, 'utf8')).descriptor.template.content
}

// 静态页面按浅色生成。用相同的导航模板模拟两种初始偏好，防止日月图标
// 再次生成不同的节点，导致浏览器接管页面时中断，密码表单无法响应。
for (const name of ['HomeNav', 'SidebarHeader']) {
  test(`${name} 在深浅两种初始偏好下生成相同的导航结构`, async () => {
    function render(isDark) {
      const ThemeToggle = {
        template: template('ThemeToggle'),
        props: ['size'],
        setup: () => ({ isDark, label: '切换深浅模式' }),
      }
      return renderToString(createSSRApp({
        template: template(name),
        components: { ThemeToggle },
        setup: () => ({ isDark, SITE_NAV, shortcutKey: '⌘ K' }),
      }))
    }
    assert.equal(await render(true), await render(false))
  })
}
