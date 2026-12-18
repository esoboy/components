import assert from 'node:assert/strict'
import test, { after, before } from 'node:test'
import { createBrowserHarness } from './harness.mjs'

let harness

before(async () => {
    harness = await createBrowserHarness()
})

after(async () => {
    await harness?.dispose()
})

test('in-place model updates only rerun bindings for changed selection keys', async () => {
    const controls = [
        ['uiTree({ multiple: true })', 'value', 'isSelected($el.dataset.key)'],
        ['uiSelect({ multiple: true })', 'value', 'isSelected($el.dataset.key)'],
        ['uiDataTable()', 'selected', 'isRowSelected($el.dataset.key)'],
        [
            'uiTransfer({ items: [{value: 1}, {value: 2}, {value: 3}] })',
            'value',
            "isVisible('target', $el.dataset.key)",
        ],
    ]
    const session = await harness.open({
        body: `<div id="models" x-data="{ picked: [1, 3] }">
            ${controls
                .map(
                    ([factory, prop, read]) => `
                <div x-data="${factory}" x-modelable="${prop}" x-model="picked">
                    ${[1, 2, 3]
                        .map(
                            (id) => `
                        <span data-key="${id}" x-effect="$el.dataset.active = ${read}; $el.dataset.calls = Number($el.dataset.calls || 0) + 1"></span>
                    `,
                        )
                        .join('')}
                </div>`,
                )
                .join('')}
        </div>`,
    })

    try {
        const states = await session.page.evaluate(async () => {
            const root = document.getElementById('models')
            const spans = [...root.querySelectorAll('span')]
            const before = spans.map((el) => Number(el.dataset.calls))
            Alpine.$data(root).picked[0] = '2'
            await Alpine.nextTick()
            return spans.map((el, i) => [el.dataset.active, Number(el.dataset.calls) - before[i]])
        })
        assert.deepEqual(
            states,
            controls.flatMap(() => [
                ['false', 1],
                ['true', 1],
                ['true', 0],
            ]),
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Sidebar toggles collapsed state via trigger and Ctrl+B, and Resizable resizes via keyboard', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiSidebar({ defaultOpen: true, collapsible: 'icon', shortcut: true })" data-slot="sidebar-provider">
                <aside data-slot="sidebar" data-side="left" x-bind:data-open="open ? '' : null" x-bind:data-closed="!open ? '' : null" x-bind:data-collapsible="!open ? collapsible : null">
                    <div data-slot="sidebar-header">App</div>
                </aside>
                <main data-slot="sidebar-inset">
                    <button id="sb-toggle" type="button" x-on:click="toggle()">Toggle</button>
                    <div x-data="uiResizable({ direction: 'horizontal' })" data-slot="resizable-group" data-direction="horizontal" style="width: 400px; height: 100px;">
                        <div id="p1" data-slot="resizable-panel" data-default-size="50" data-min-size="20" data-max-size="80">Left</div>
                        <div id="handle" role="separator" tabindex="0" data-slot="resizable-handle" x-on:keydown="onHandleKeydown($event)"></div>
                        <div id="p2" data-slot="resizable-panel" data-default-size="50" data-min-size="20" data-max-size="80">Right</div>
                    </div>
                </main>
            </div>
        `,
    })

    try {
        const { page } = session
        const sidebar = page.locator('[data-slot="sidebar"]')
        assert.equal(await sidebar.getAttribute('data-open'), '')
        assert.equal(await sidebar.getAttribute('data-closed'), null)

        await page.locator('#sb-toggle').click()
        assert.equal(await sidebar.getAttribute('data-open'), null)
        assert.equal(await sidebar.getAttribute('data-closed'), '')
        assert.equal(await sidebar.getAttribute('data-collapsible'), 'icon')

        await page.keyboard.press('Control+b')
        assert.equal(await sidebar.getAttribute('data-open'), '')
        assert.equal(await sidebar.getAttribute('data-closed'), null)

        const handle = page.locator('#handle')
        await handle.focus()
        await page.keyboard.press('Shift+ArrowRight')
        assert.equal(await page.locator('#p1').getAttribute('data-panel-size'), '60')
        assert.equal(await page.locator('#p2').getAttribute('data-panel-size'), '40')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Carousel navigates slides with scroll-snap, dots, and Mentions inserts selected item', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiCarousel({ orientation: 'horizontal', loop: true })" data-slot="carousel" style="width: 300px;">
                <div x-ref="viewport" data-slot="carousel-content" x-on:scroll.passive="onScroll()">
                    <div data-slot="carousel-item" style="height: 80px;">Slide 1</div>
                    <div data-slot="carousel-item" style="height: 80px;">Slide 2</div>
                    <div data-slot="carousel-item" style="height: 80px;">Slide 3</div>
                </div>
                <button id="c-next" type="button" x-on:click="next()">Next</button>
                <div data-slot="carousel-dots">
                    <button id="d0" type="button" data-slot="carousel-dot" x-bind:data-active="index === 0 ? '' : null" x-on:click="goTo(0)"></button>
                    <button id="d1" type="button" data-slot="carousel-dot" x-bind:data-active="index === 1 ? '' : null" x-on:click="goTo(1)"></button>
                    <button id="d2" type="button" data-slot="carousel-dot" x-bind:data-active="index === 2 ? '' : null" x-on:click="goTo(2)"></button>
                </div>
            </div>

            <div x-data="uiMentions({ trigger: '@' })" data-slot="mentions" style="margin-top: 24px;">
                <textarea id="m-input" x-ref="textarea" x-model="value" x-on:input="onInput($event)" x-on:keydown="onKeydown($event)"></textarea>
                <div x-ref="panel" popover="manual" data-slot="mentions-content">
                    <button type="button" data-slot="mentions-item" data-value="alice" data-label="Alice" x-on:mousedown.prevent="pick('alice')">Alice</button>
                    <button type="button" data-slot="mentions-item" data-value="bob" data-label="Bob" x-on:mousedown.prevent="pick('bob')">Bob</button>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.locator('#c-next').click()
        assert.equal(await page.locator('#d1').getAttribute('data-active'), '')
        await page.locator('#d2').click()
        assert.equal(await page.locator('#d2').getAttribute('data-active'), '')

        const textarea = page.locator('#m-input')
        await textarea.click()
        await textarea.type('Hello @al')
        await page.waitForTimeout(50)
        assert.equal(
            await page
                .locator('[data-slot="mentions-item"][data-value="bob"]')
                .getAttribute('data-hidden'),
            '',
        )
        await page.keyboard.press('Enter')
        assert.equal(await textarea.inputValue(), 'Hello @alice ')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Tree cascades checkboxes, Cascader selects multi-column paths, and Transfer moves & resets items', async () => {
    const treeNodes = JSON.stringify({
        cn: {
            value: 'cn',
            label: 'China',
            disabled: false,
            parent: null,
            path: ['cn'],
            labels: ['China'],
            children: ['zj', 'sh'],
        },
        zj: {
            value: 'zj',
            label: 'Zhejiang',
            disabled: false,
            parent: 'cn',
            path: ['cn', 'zj'],
            labels: ['China', 'Zhejiang'],
            children: ['hz'],
        },
        hz: {
            value: 'hz',
            label: 'Hangzhou',
            disabled: false,
            parent: 'zj',
            path: ['cn', 'zj', 'hz'],
            labels: ['China', 'Zhejiang', 'Hangzhou'],
            children: [],
        },
        sh: {
            value: 'sh',
            label: 'Shanghai',
            disabled: false,
            parent: 'cn',
            path: ['cn', 'sh'],
            labels: ['China', 'Shanghai'],
            children: [],
        },
    })
    const transferItems = JSON.stringify([
        { value: 'r1', label: 'Read', disabled: false },
        { value: 'w1', label: 'Write', disabled: false },
    ])

    const session = await harness.open({
        body: `
            <div x-data='uiTree({ nodes: ${treeNodes}, checkable: true, cascade: true, defaultExpandAll: true })' data-slot="tree">
                <div role="treeitem" data-node-id="cn" x-on:click="select('cn')">
                    <input id="chk-cn" type="checkbox" x-bind:checked="isSelected('cn')" x-effect="$el.indeterminate = isIndeterminate('cn')" />
                    China
                </div>
                <div role="treeitem" data-node-id="hz" x-on:click="select('hz')">
                    <input id="chk-hz" type="checkbox" x-bind:checked="isSelected('hz')" />
                    Hangzhou
                </div>
            </div>

            <div x-data='uiCascader({ nodes: ${treeNodes}, placeholder: "Select region" })' data-slot="cascader">
                <button id="cas-trigger" type="button" x-ref="trigger" x-on:click="toggle()" data-slot="picker-trigger">
                    <span id="cas-val" x-text="displayLabel"></span>
                </button>
                <div x-ref="panel" popover="auto" data-slot="cascader-content">
                    <div data-slot="cascader-column" x-show="isColumnVisible(0)">
                        <div x-show="isGroupVisible(0, '')">
                            <button id="cas-cn" type="button" x-on:click="pick(0, 'cn', true, false)">China</button>
                        </div>
                    </div>
                    <div data-slot="cascader-column" x-show="isColumnVisible(1)">
                        <div x-show="isGroupVisible(1, 'cn')">
                            <button id="cas-sh" type="button" x-on:click="pick(1, 'sh', false, false)">Shanghai</button>
                        </div>
                    </div>
                </div>
            </div>

            <div id="tr-root" x-data='uiTransfer({ items: ${transferItems}, value: ["r1"] })' x-modelable="value" data-slot="transfer">
                <button id="tr-chk-w1" type="button" x-on:click="toggleCheck('source', 'w1', false)">Check W1</button>
                <button id="tr-right" type="button" x-on:click="moveToTarget()">Move Right</button>
                <button id="tr-chk-t-w1" type="button" x-on:click="toggleCheck('target', 'w1', false)">Check Target W1</button>
                <button id="tr-left" type="button" x-on:click="moveToSource()">Move Left</button>
                <span id="tr-out" x-text="value.join(',')"></span>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.locator('[data-node-id="cn"]').click()
        assert.equal(await page.locator('#chk-cn').isChecked(), true)
        assert.equal(await page.locator('#chk-hz').isChecked(), true)

        await page.locator('#cas-trigger').click()
        await page.locator('#cas-cn').click()
        await page.locator('#cas-sh').click()
        assert.equal(await page.locator('#cas-val').textContent(), 'China / Shanghai')

        await page.locator('#tr-chk-w1').click()
        await page.locator('#tr-right').click()
        assert.equal(await page.locator('#tr-out').textContent(), 'r1,w1')

        await page.locator('#tr-chk-t-w1').click()
        await page.locator('#tr-left').click()
        assert.equal(await page.locator('#tr-out').textContent(), 'r1')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('DataTable supports dedicated selection column, Shift+Click range selection, floating selection-bar, Escape clear, client-side column toggle persistence, and collapsible filters', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiDataTable({ persist: 'test-users-cols', minVisibleColumns: 1 })" x-on:keydown.escape.window="onWindowEscape($event)" data-slot="data-table">
                <div id="dt-filters" x-data="uiDisclosure({ open: false })" x-bind:data-open="open ? '' : null" x-bind:data-closed="!open ? '' : null" data-slot="data-table-filters">
                    <div data-slot="data-table-filters-primary">
                        <div data-slot="data-table-filters-fields">
                            <input id="dt-filter-input" type="text" placeholder="Search" />
                        </div>
                        <div data-slot="data-table-filters-actions">
                            <button id="dt-filter-clear" type="button" disabled data-filter-clear>Clear</button>
                            <button id="dt-filter-toggle" type="button" data-filter-toggle x-on:click="toggle()" x-bind:aria-expanded="String(open)">More</button>
                        </div>
                    </div>
                    <div id="dt-filters-collapsed" data-slot="data-table-filters-collapsed" x-show="open" x-cloak>
                        <div data-slot="data-table-filters-panel">
                            <div data-slot="data-table-filters-grid"><input id="dt-extra-filter" type="text" /></div>
                        </div>
                    </div>
                </div>

                <div data-slot="data-table-toolbar">
                    <button id="dt-hide-score" type="button" x-on:click="toggleColumn('score')">Toggle Score</button>
                    <button id="dt-hide-name" type="button" x-bind:disabled="isColumnToggleDisabled('name')" x-on:click="toggleColumn('name')">Toggle Name</button>
                    <button id="dt-move-score-up" type="button" x-on:click="reorderColumn('score', 'name', 'before')">Move Score Before Name</button>
                    <button id="dt-reset-cols" type="button" x-on:click="resetColumns()">Reset Cols</button>
                    <span id="dt-discovered-cols" x-text="hideableColumns.map((c) => c.key + ':' + c.label).join(',')"></span>
                </div>

                <div data-slot="data-table-container">
                    <div x-ref="scroll" data-slot="data-table-scroll" x-on:scroll.passive="onScroll()">
                        <table>
                            <thead x-ref="thead">
                                <tr>
                                    <th id="th-select" data-column-select x-on:click="if ($event.target.tagName !== 'INPUT') togglePageSelection()">
                                        <input id="dt-all" type="checkbox" x-bind:checked="allPageSelected" x-effect="$el.indeterminate = somePageSelected" x-on:change.stop="togglePageSelection()" />
                                    </th>
                                    <th id="th-name" data-column="name" data-hideable>Name</th>
                                    <th id="th-score" data-column="score" data-hideable data-column-label="Total Score">Score</th>
                                </tr>
                            </thead>
                            <tbody x-ref="tbody">
                                <tr data-slot="data-table-row" data-row-key="1" x-bind:data-selected="isRowSelected('1') ? '' : null">
                                    <td data-column-select data-selectable-key="1"><input id="dt-r1" type="checkbox" x-bind:checked="isRowSelected('1')" x-on:click="captureShift($event)" x-on:change.stop="toggleRow('1', consumeShift())" /></td>
                                    <td data-column="name">Charlie</td>
                                    <td id="td-score-1" data-column="score">20</td>
                                </tr>
                                <tr data-slot="data-table-row" data-row-key="2" x-bind:data-selected="isRowSelected('2') ? '' : null">
                                    <td data-column-select data-selectable-key="2"><input id="dt-r2" type="checkbox" x-bind:checked="isRowSelected('2')" x-on:click="captureShift($event)" x-on:change.stop="toggleRow('2', consumeShift())" /></td>
                                    <td data-column="name">Alice</td>
                                    <td data-column="score">95</td>
                                </tr>
                                <tr data-slot="data-table-row" data-row-key="3" x-bind:data-selected="isRowSelected('3') ? '' : null">
                                    <td data-column-select data-selectable-key="3"><input id="dt-r3" type="checkbox" x-bind:checked="isRowSelected('3')" x-on:click="captureShift($event)" x-on:change.stop="toggleRow('3', consumeShift())" /></td>
                                    <td data-column="name">Bob</td>
                                    <td data-column="score">50</td>
                                </tr>
                                <tr data-slot="data-table-row" data-row-key="4" data-disabled>
                                    <td data-column-select data-disabled><input id="dt-r4" type="checkbox" disabled /></td>
                                    <td data-column="name">Locked</td>
                                    <td data-column="score">0</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div id="dt-anchor" data-slot="data-table-selection-anchor" x-show="selected.length > 0" x-cloak>
                    <div id="dt-bar" data-slot="data-table-selection-bar">
                        <div data-slot="data-table-selection-group">
                            <div data-slot="data-table-selection-count">
                                <span id="dt-sel-count" data-slot="data-table-selection-badge" x-text="selected.length"></span>
                                <span>selected</span>
                            </div>
                            <button id="dt-select-all-btn" type="button" data-slot="data-table-selection-btn" data-selection-all x-on:click="selectPageSelection()" x-bind:disabled="allPageSelected || pageRowKeys.length === 0">Select all on this page</button>
                            <button id="dt-clear" type="button" data-slot="data-table-selection-btn" data-selection-clear x-on:click="clearSelection()">Clear selection</button>
                        </div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.evaluate(() => localStorage.clear())

        // 1. Filters collapse/expand and disabled clear button
        assert.equal(await page.locator('#dt-filter-clear').isDisabled(), true)
        assert.equal(await page.locator('#dt-filters-collapsed').isVisible(), false)
        await page.locator('#dt-filter-toggle').click()
        await page.locator('#dt-filters-collapsed').waitFor({ state: 'visible' })
        assert.equal(await page.locator('#dt-filters').getAttribute('data-open'), '')
        assert.equal(await page.locator('#dt-filter-toggle').getAttribute('aria-expanded'), 'true')
        const filterStyles = await page.locator('#dt-filters').evaluate((filters) => {
            const root = getComputedStyle(filters)
            const panel = getComputedStyle(
                filters.querySelector('[data-slot="data-table-filters-panel"]'),
            )
            return {
                border: root.borderWidth,
                padding: root.padding,
                background: root.backgroundColor,
                divider: panel.borderBlockStartWidth,
            }
        })
        assert.deepEqual(filterStyles, {
            border: '0px',
            padding: '0px',
            background: 'rgba(0, 0, 0, 0)',
            divider: '0px',
        })

        // 2. Column discovery + client-side toggle + minVisibleColumns guard + drag/reorder + reset
        assert.equal(
            await page.locator('#dt-discovered-cols').textContent(),
            'name:Name,score:Total Score',
        )
        await page.locator('#dt-hide-score').click()
        assert.equal(await page.locator('#th-score').isVisible(), false)
        assert.equal(await page.locator('#td-score-1').isVisible(), false)
        assert.equal(await page.locator('#dt-hide-name').isDisabled(), true)
        assert.equal(
            await page.evaluate(() =>
                localStorage.getItem('esoboy-ui:data-table:columns:test-users-cols'),
            ),
            '{"hidden":["score"],"order":["name","score"]}',
        )

        // Reorder score before name -> both thead & tbody cells reorder and persist
        await page.locator('#dt-hide-score').click()
        await page.locator('#dt-move-score-up').click()
        assert.deepEqual(
            await page.evaluate(() =>
                Array.from(document.querySelectorAll('thead th[data-column]')).map(
                    (el) => el.dataset.column,
                ),
            ),
            ['score', 'name'],
        )
        assert.deepEqual(
            await page.evaluate(() =>
                Array.from(
                    document.querySelectorAll('tbody tr[data-row-key="1"] td[data-column]'),
                ).map((el) => el.dataset.column),
            ),
            ['score', 'name'],
        )
        assert.equal(
            await page.evaluate(() =>
                localStorage.getItem('esoboy-ui:data-table:columns:test-users-cols'),
            ),
            '{"hidden":[],"order":["score","name"]}',
        )

        await page.locator('#dt-reset-cols').click()
        assert.equal(await page.locator('#th-score').isVisible(), true)
        assert.equal(await page.locator('#td-score-1').isVisible(), true)
        assert.deepEqual(
            await page.evaluate(() =>
                Array.from(document.querySelectorAll('thead th[data-column]')).map(
                    (el) => el.dataset.column,
                ),
            ),
            ['name', 'score'],
        )

        // 3. Dedicated selection column + Shift+Click range selection + indeterminate + sticky pill bar
        assert.equal(await page.locator('#dt-bar').isVisible(), false)
        await page.locator('#dt-r1').click()
        await page.locator('#dt-bar').waitFor({ state: 'visible' })
        assert.equal(await page.locator('#dt-sel-count').textContent(), '1')
        assert.equal(await page.locator('#dt-select-all-btn').isDisabled(), false)
        assert.equal(
            await page.evaluate(() => document.getElementById('dt-all').indeterminate),
            true,
        )

        // Built-in Select All button selects all selectable rows on page and disables itself
        await page.locator('#dt-select-all-btn').click()
        assert.equal(await page.locator('#dt-sel-count').textContent(), '3')
        assert.equal(await page.locator('#dt-all').isChecked(), true)
        assert.equal(await page.locator('#dt-select-all-btn').isDisabled(), true)

        // Clear button right next to Select All clears selection
        await page.locator('#dt-clear').click()
        await page.locator('#dt-bar').waitFor({ state: 'hidden' })

        // Shift+Click row 1 -> row 3 selects range 1..3 (skipping disabled row 4)
        await page.locator('#dt-r1').click()
        await page.locator('#dt-r3').click({ modifiers: ['Shift'] })
        assert.equal(await page.locator('#dt-sel-count').textContent(), '3')
        assert.equal(await page.locator('#dt-all').isChecked(), true)

        // Escape inside an input does NOT clear selection
        await page.locator('#dt-filter-input').focus()
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('#dt-sel-count').textContent(), '3')

        // Clicking header selection cell (in its left padding, outside the checkbox) toggles page selection off
        await page.locator('#th-select').click({ position: { x: 4, y: 20 } })
        await page.locator('#dt-bar').waitFor({ state: 'hidden' })
        assert.equal(await page.locator('#dt-sel-count').textContent(), '0')

        // Select again and press Escape outside editable element -> clears selection
        await page.locator('#dt-r2').click()
        await page.locator('#dt-bar').waitFor({ state: 'visible' })
        await page.locator('#dt-bar').click()
        await page.keyboard.press('Escape')
        await page.locator('#dt-bar').waitFor({ state: 'hidden' })

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('TreeSelect, DataTable, and Cascader share unified search clear, empty-state, and keyboard selection', async () => {
    const nodes = JSON.stringify({
        cn: {
            value: 'cn',
            label: 'China',
            disabled: false,
            parent: null,
            path: ['cn'],
            labels: ['China'],
            children: ['zj', 'sh'],
        },
        zj: {
            value: 'zj',
            label: 'Zhejiang',
            disabled: false,
            parent: 'cn',
            path: ['cn', 'zj'],
            labels: ['China', 'Zhejiang'],
            children: ['hz'],
        },
        hz: {
            value: 'hz',
            label: 'Hangzhou',
            disabled: false,
            parent: 'zj',
            path: ['cn', 'zj', 'hz'],
            labels: ['China', 'Zhejiang', 'Hangzhou'],
            children: [],
        },
        sh: {
            value: 'sh',
            label: 'Shanghai',
            disabled: false,
            parent: 'cn',
            path: ['cn', 'sh'],
            labels: ['China', 'Shanghai'],
            children: [],
        },
    })

    const session = await harness.open({
        body: `
            <div style="display: flex; flex-direction: column; gap: 24px; padding: 24px; width: 320px;">
                <div data-slot="tree-select" x-data='uiTree({ nodes: ${nodes}, popover: true, defaultExpandAll: true, placeholder: "Pick" })'>
                    <button id="ts-trigger" type="button" x-ref="trigger" x-on:click="toggle()" data-slot="picker-trigger">
                        <span id="ts-val" x-text="displayLabel"></span>
                    </button>
                    <div id="ts-panel" x-ref="panel" popover="auto" x-on:toggle="onToggle($event)" x-on:keydown="onKeydown($event)" data-slot="tree-select-content">
                        <div data-slot="search-box" data-variant="embedded" data-size="sm">
                            <input id="ts-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:keydown="onSearchKeydown($event)" data-slot="search-input" />
                            <button id="ts-clear" type="button" tabindex="-1" data-slot="search-clear" x-show="Boolean(query)" x-cloak x-on:mousedown.prevent x-on:click.stop="clearQuery()">×</button>
                        </div>
                        <ul x-ref="tree" role="tree" data-slot="tree-list">
                            <li x-show="matchesFilter('cn')"><div role="treeitem" tabindex="0" data-slot="tree-node-row" data-node-id="cn" x-on:click="select('cn')">China</div></li>
                            <li x-show="matchesFilter('hz')"><div role="treeitem" tabindex="0" data-slot="tree-node-row" data-node-id="hz" x-on:click="select('hz')">Hangzhou</div></li>
                            <li x-show="matchesFilter('sh')"><div role="treeitem" tabindex="0" data-slot="tree-node-row" data-node-id="sh" x-on:click="select('sh')">Shanghai</div></li>
                        </ul>
                        <div id="ts-empty" data-slot="search-empty" x-show="visibleNodeCount === 0" x-cloak>No matches</div>
                    </div>
                </div>

                <div data-slot="cascader" x-data='uiCascader({ nodes: ${nodes}, searchable: true, placeholder: "Pick path" })'>
                    <button id="cs-trigger" type="button" x-ref="trigger" x-on:click="toggle()" data-slot="picker-trigger">
                        <span id="cs-val" x-text="displayLabel"></span>
                    </button>
                    <div id="cs-panel" x-ref="panel" popover="auto" x-on:toggle="onToggle($event)" data-slot="cascader-content">
                        <div data-slot="search-box" data-variant="embedded" data-size="sm">
                            <input id="cs-search" x-ref="search" type="text" role="combobox" x-model="query" x-on:keydown="onSearchKeydown($event)" data-slot="search-input" />
                            <button id="cs-clear" type="button" tabindex="-1" data-slot="search-clear" x-show="Boolean(query)" x-cloak x-on:mousedown.prevent x-on:click.stop="clearQuery()">×</button>
                        </div>
                        <div x-ref="results" data-slot="cascader-results" x-show="isSearching" x-cloak>
                            <template x-for="item in searchResults" :key="item.key">
                                <button type="button" role="option" data-slot="cascader-result" x-on:click="pickPath(item.path, item.disabled)"><span x-text="item.label"></span></button>
                            </template>
                            <div id="cs-empty" data-slot="search-empty" x-show="searchResults.length === 0" x-cloak>No matches</div>
                        </div>
                        <div data-slot="cascader-columns" x-show="!isSearching"></div>
                    </div>
                </div>
            </div>
        `,
    })

    try {
        const { page } = session

        // TreeSelect search + empty state + Enter pick
        await page.click('#ts-trigger')
        await page.waitForFunction(() =>
            document.getElementById('ts-panel').matches(':popover-open'),
        )
        await page.fill('#ts-search', 'nonexistent')
        await page.locator('#ts-empty').waitFor({ state: 'visible' })
        assert.equal(await page.locator('#ts-empty').isVisible(), true)
        await page.click('#ts-clear')
        await page.locator('#ts-empty').waitFor({ state: 'hidden' })
        assert.equal(await page.locator('#ts-empty').isVisible(), false)
        await page.fill('#ts-search', 'shang')
        await page.keyboard.press('ArrowDown')
        await page.keyboard.press('Enter')
        assert.equal(await page.textContent('#ts-val'), 'Shanghai')

        // Cascader multi-token path search + Enter pick
        await page.click('#cs-trigger')
        await page.waitForFunction(() =>
            document.getElementById('cs-panel').matches(':popover-open'),
        )
        await page.fill('#cs-search', 'zhe hang')
        await page.waitForFunction(
            () => document.querySelectorAll('#cs-panel [data-slot="cascader-result"]').length === 1,
        )
        await page.keyboard.press('Enter')
        assert.equal(await page.textContent('#cs-val'), 'China / Zhejiang / Hangzhou')

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Sidebar opens off-canvas mobile drawer on narrow viewport and closes on backdrop click and Escape', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiSidebar({ defaultOpen: true, collapsible: 'offcanvas' })" data-slot="sidebar-provider">
                <div id="sb-backdrop" data-slot="sidebar-backdrop" x-bind:data-mobile-open="mobileOpen ? '' : null" x-on:click="closeMobile()"></div>
                <aside id="sb-aside" data-slot="sidebar" data-side="left" x-bind:data-open="open ? '' : null" x-bind:data-closed="!open ? '' : null" x-bind:data-mobile-open="mobileOpen ? '' : null">
                    <div data-slot="sidebar-header">Mobile Nav</div>
                </aside>
                <main data-slot="sidebar-inset">
                    <button id="sb-mob-trigger" type="button" data-slot="sidebar-trigger" x-on:click="toggle()" x-bind:aria-expanded="String(isMobile() ? mobileOpen : open)">Menu</button>
                </main>
            </div>
        `,
    })

    try {
        const { page } = session
        assert.equal(await page.locator('#sb-mob-trigger').getAttribute('aria-expanded'), 'true')

        await page.setViewportSize({ width: 375, height: 812 })
        await page.waitForFunction(
            () =>
                document.getElementById('sb-mob-trigger').getAttribute('aria-expanded') === 'false',
        )

        await page.locator('#sb-mob-trigger').click()
        assert.equal(await page.locator('#sb-aside').getAttribute('data-mobile-open'), '')
        assert.equal(await page.locator('#sb-backdrop').getAttribute('data-mobile-open'), '')
        assert.equal(await page.locator('#sb-mob-trigger').getAttribute('aria-expanded'), 'true')

        await page.keyboard.press('Escape')
        await page.waitForFunction(
            () => !document.getElementById('sb-aside').hasAttribute('data-mobile-open'),
        )
        assert.equal(await page.locator('#sb-mob-trigger').getAttribute('aria-expanded'), 'false')

        await page.locator('#sb-mob-trigger').click()
        assert.equal(await page.locator('#sb-aside').getAttribute('data-mobile-open'), '')
        assert.equal(await page.locator('#sb-mob-trigger').getAttribute('aria-expanded'), 'true')
        await page.evaluate(() => {
            const el = document.getElementById('sb-aside')
            return Promise.allSettled((el?.getAnimations() ?? []).map((a) => a.finished))
        })
        await page.locator('#sb-backdrop').click({ position: { x: 340, y: 200 } })
        await page.waitForFunction(
            () => !document.getElementById('sb-aside').hasAttribute('data-mobile-open'),
        )
        assert.equal(await page.locator('#sb-mob-trigger').getAttribute('aria-expanded'), 'false')

        await page.setViewportSize({ width: 1280, height: 800 })
        await page.waitForFunction(
            () =>
                document.getElementById('sb-mob-trigger').getAttribute('aria-expanded') === 'true',
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('DataTable preserves hidden columns and updates select-all when morphing page rows', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiDataTable()" data-slot="data-table">
                <button id="dt-toggle-email" type="button" x-on:click="toggleColumn('email')">Hide Email</button>
                <table>
                    <thead x-ref="thead">
                        <tr>
                            <th>
                                <input id="dt-sel-all" type="checkbox" x-bind:checked="allPageSelected" x-effect="$el.indeterminate = somePageSelected" x-on:change.stop="togglePageSelection()" />
                            </th>
                            <th data-column="name">Name</th>
                            <th id="th-email" data-column="email" data-hideable>Email</th>
                        </tr>
                    </thead>
                    <tbody id="dt-morph-body" x-ref="tbody">
                        <tr data-slot="data-table-row" data-row-key="1"><td data-column-select data-selectable-key="1"><input id="dt-m1" type="checkbox" x-bind:checked="isRowSelected('1')" x-on:change.stop="toggleRow('1')" /></td><td data-column="name">Alice</td><td data-column="email">a@example.com</td></tr>
                        <tr data-slot="data-table-row" data-row-key="2"><td data-column-select data-selectable-key="2"><input id="dt-m2" type="checkbox" x-bind:checked="isRowSelected('2')" x-on:change.stop="toggleRow('2')" /></td><td data-column="name">Bob</td><td data-column="email">b@example.com</td></tr>
                    </tbody>
                </table>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.locator('#dt-toggle-email').click()
        assert.equal(await page.locator('#th-email').isVisible(), false)

        await page.locator('#dt-sel-all').click()
        assert.equal(await page.locator('#dt-sel-all').isChecked(), true)

        // Simulate Livewire page 2 morph with 2 new rows while email is reordered before name
        await page.evaluate(() => {
            const root = document.querySelector('[data-slot="data-table"]')
            window.Alpine.$data(root).reorderColumn('email', 'name', 'before')
        })
        await page.evaluate(() => {
            document.getElementById('dt-morph-body').innerHTML =
                '<tr data-slot="data-table-row" data-row-key="3"><td data-column-select data-selectable-key="3"><input type="checkbox" /></td><td data-column="name">Cara</td><td id="td-email-3" data-column="email">c@example.com</td></tr>' +
                '<tr data-slot="data-table-row" data-row-key="4"><td data-column-select data-selectable-key="4"><input type="checkbox" /></td><td data-column="name">Dan</td><td data-column="email">d@example.com</td></tr>'
        })
        await page.waitForFunction(() => !document.getElementById('dt-sel-all').checked)
        assert.equal(await page.locator('#td-email-3').isVisible(), false)
        assert.deepEqual(
            await page.evaluate(() =>
                Array.from(
                    document.querySelectorAll(
                        '#dt-morph-body tr[data-row-key="3"] td[data-column]',
                    ),
                ).map((el) => el.dataset.column),
            ),
            ['email', 'name'],
        )
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('FileUpload adds files, enforces accept/maxSize/maxFiles, removes items, and validates required questionnaire steps', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiQuestionnaire({ requiredText: 'Required!' })" data-slot="questionnaire">
                <section id="fu-step-1" data-slot="questionnaire-question">
                    <div
                        id="fu-root"
                        data-slot="file-upload"
                        data-required
                        x-data="uiFileUpload({ multiple: true, accept: '.txt,image/*', maxSize: 100, maxFiles: 2, required: true, messages: { size: 'Too large: :name', type: 'Bad type: :name', maxFiles: 'Max :max' } })"
                    >
                        <input id="fu-input" x-ref="input" type="file" multiple accept=".txt,image/*" x-on:change="onInputChange($event)" />
                        <button id="fu-pick" x-ref="dropzone" type="button" x-on:click="openPicker()">Pick</button>
                        <p id="fu-error" x-show="errorMessage" x-text="errorMessage"></p>
                        <ul id="fu-list">
                            <template x-for="(item, idx) in files" :key="item.id">
                                <li data-slot="file-upload-item">
                                    <span data-slot="attachment-name" x-text="item.name"></span>
                                    <button type="button" data-remove x-on:click="remove(idx)">Remove</button>
                                </li>
                            </template>
                        </ul>
                    </div>
                </section>
                <section id="fu-step-2" data-slot="questionnaire-question">Uploaded</section>
                <button id="fu-next" type="button" x-on:click="next()">Next</button>
            </div>
        `,
    })

    try {
        const { page } = session

        // Empty required upload blocks questionnaire step advance and marks invalid
        await page.click('#fu-next')
        assert.equal(await page.locator('#fu-step-1').getAttribute('data-hidden'), null)
        assert.equal(await page.locator('#fu-root').getAttribute('data-invalid'), '')

        // Oversized file rejected
        await page.setInputFiles('#fu-input', {
            name: 'huge.txt',
            mimeType: 'text/plain',
            buffer: Buffer.alloc(150, 'a'),
        })
        assert.equal(await page.locator('#fu-error').textContent(), 'Too large: huge.txt')
        assert.equal(await page.locator('#fu-list li').count(), 0)

        // Wrong type rejected
        await page.setInputFiles('#fu-input', {
            name: 'script.exe',
            mimeType: 'application/octet-stream',
            buffer: Buffer.from('hi'),
        })
        assert.equal(await page.locator('#fu-error').textContent(), 'Bad type: script.exe')

        // Valid files accepted and clear invalid state
        await page.setInputFiles('#fu-input', [
            { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
            { name: 'b.txt', mimeType: 'text/plain', buffer: Buffer.from('world') },
        ])
        await page.waitForFunction(() => document.querySelectorAll('#fu-list li').length === 2)
        assert.equal(await page.locator('#fu-root').getAttribute('data-invalid'), null)

        // Adding a 3rd file triggers maxFiles error
        await page.setInputFiles('#fu-input', {
            name: 'c.txt',
            mimeType: 'text/plain',
            buffer: Buffer.from('extra'),
        })
        assert.equal(await page.locator('#fu-error').textContent(), 'Max 2')
        assert.equal(await page.locator('#fu-list li').count(), 2)

        // Remove first file -> 1 remains, step advance now succeeds
        await page.locator('#fu-list li [data-remove]').first().click()
        await page.waitForFunction(() => document.querySelectorAll('#fu-list li').length === 1)
        await page.click('#fu-next')
        assert.equal(await page.locator('#fu-step-1').getAttribute('data-hidden'), '')
        assert.equal(await page.locator('#fu-step-2').getAttribute('data-hidden'), null)
        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('P0 regressions: Sidebar mobile inset/RTL/header tooltip, Cascader ArrowRight visibility, DataTable same-count pagination, Carbon ISO time, and Tour wire:model open', async () => {
    const casNodes = JSON.stringify({
        a: {
            value: 'a',
            label: 'A',
            disabled: false,
            parent: null,
            path: ['a'],
            labels: ['A'],
            children: ['a1'],
        },
        a1: {
            value: 'a1',
            label: 'A1',
            disabled: false,
            parent: 'a',
            path: ['a', 'a1'],
            labels: ['A', 'A1'],
            children: [],
        },
        b: {
            value: 'b',
            label: 'B',
            disabled: false,
            parent: null,
            path: ['b'],
            labels: ['B'],
            children: ['b1'],
        },
        b1: {
            value: 'b1',
            label: 'B1',
            disabled: false,
            parent: 'b',
            path: ['b', 'b1'],
            labels: ['B', 'B1'],
            children: [],
        },
    })

    const session = await harness.open({
        body: `
            <div dir="rtl" data-slot="sidebar-provider">
                <aside id="sb-inset" data-slot="sidebar" data-variant="inset" data-side="right" data-mobile-open>
                    <div data-slot="sidebar-header">
                        <div data-slot="tooltip"><div id="sb-header-tip" data-slot="tooltip-content" popover="manual" style="display:block;">Tip</div></div>
                    </div>
                </aside>
            </div>

            <div id="cas-kb" x-data='uiCascader({ nodes: ${casNodes}, value: ["b"] })' data-slot="cascader">
                <div id="cas-kb-panel" x-ref="panel" x-on:keydown="onPanelKeydown($event)">
                    <div data-slot="cascader-column">
                        <div data-slot="cascader-menu">
                            <button id="cas-a" type="button" data-slot="cascader-option" x-on:click="pick(0, 'a', true, false)">A</button>
                            <button id="cas-b" type="button" data-slot="cascader-option" data-active x-on:click="pick(0, 'b', true, false)">B</button>
                        </div>
                    </div>
                    <div data-slot="cascader-column" x-show="isColumnVisible(1)">
                        <div data-slot="cascader-menu" x-show="isGroupVisible(1, 'a')">
                            <button id="cas-a1" type="button" data-slot="cascader-option">A1</button>
                        </div>
                        <div data-slot="cascader-menu" x-show="isGroupVisible(1, 'b')">
                            <button id="cas-b1" type="button" data-slot="cascader-option">B1</button>
                        </div>
                    </div>
                </div>
            </div>

            <div id="dt-page" x-data="uiDataTable()" data-slot="data-table">
                <input id="dt-page-all" type="checkbox" x-bind:checked="allPageSelected" x-on:change.stop="togglePageSelection()" />
                <table>
                    <tbody id="dt-page-body" x-ref="tbody">
                        <tr data-slot="data-table-row" data-row-key="1"><td>Row 1</td></tr>
                        <tr data-slot="data-table-row" data-row-key="2"><td>Row 2</td></tr>
                    </tbody>
                </table>
            </div>

            <div id="iso-dt" x-data="uiCalendar({ value: '2026-04-15T14:30:05.000000Z', withTime: true, withSeconds: true })">
                <span id="iso-hms" x-text="hour + ':' + minute + ':' + second"></span>
            </div>

            <button id="tour-target-btn" type="button" style="margin-top: 20px;">Target</button>
            <div id="tour-ext" x-data="uiTour({ open: false })" x-modelable="open" data-slot="tour">
                <div data-slot="tour-steps">
                    <div data-slot="tour-step" data-target="#tour-target-btn" data-title="Step 1" data-description="Hello"></div>
                </div>
                <div id="tour-ext-card" x-ref="card" data-slot="tour-card" x-show="open" x-bind:style="cardStyle"></div>
            </div>
        `,
    })

    try {
        const { page } = session
        await page.setViewportSize({ width: 375, height: 700 })
        const sb = await page.evaluate(() => {
            const aside = document.getElementById('sb-inset')
            const cs = getComputedStyle(aside)
            const tip = getComputedStyle(document.getElementById('sb-header-tip'))
            return { bg: cs.backgroundColor, transform: cs.transform, tipDisplay: tip.display }
        })
        assert.notEqual(sb.bg, 'rgba(0, 0, 0, 0)')
        assert.ok(
            sb.transform === 'none' || sb.transform === 'matrix(1, 0, 0, 1, 0, 0)',
            `Got transform: ${sb.transform}`,
        )
        assert.notEqual(sb.tipDisplay, 'none')
        await page.evaluate(() =>
            document.getElementById('sb-inset').removeAttribute('data-mobile-open'),
        )

        // 2. Cascader ArrowRight from 'b' focuses visible 'cas-b1', NOT hidden 'cas-a1'
        await page.locator('#cas-b').focus()
        await page.keyboard.press('ArrowRight')
        assert.equal(await page.evaluate(() => document.activeElement?.id), 'cas-b1')

        // 3. DataTable select-all resets when Livewire morphs same number of new rows (page 1 -> page 2)
        await page.locator('#dt-page-all').click()
        assert.equal(await page.locator('#dt-page-all').isChecked(), true)
        await page.evaluate(() => {
            document.getElementById('dt-page-body').innerHTML =
                '<tr data-slot="data-table-row" data-row-key="3"><td>Row 3</td></tr>' +
                '<tr data-slot="data-table-row" data-row-key="4"><td>Row 4</td></tr>'
        })
        await page.waitForFunction(() => !document.getElementById('dt-page-all').checked)

        // 4. Laravel/Carbon ISO-8601 timestamp parses time accurately
        assert.equal(await page.locator('#iso-hms').textContent(), '14:30:05')

        // 5. Tour external wire:model (open = true) runs start(0) and computes cardStyle
        await page.evaluate(() => {
            window.Alpine.$data(document.getElementById('tour-ext')).open = true
        })
        await page.waitForFunction(() =>
            document.getElementById('tour-ext-card').getAttribute('style')?.includes('top:'),
        )

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Tree and TreeSelect keep consistent vertical gap between parent row and child rows', async () => {
    const nodes = JSON.stringify({
        root: {
            value: 'root',
            label: 'Root',
            parent: null,
            children: ['c1', 'c2'],
            disabled: false,
        },
        c1: { value: 'c1', label: 'Child 1', parent: 'root', children: [], disabled: false },
        c2: { value: 'c2', label: 'Child 2', parent: 'root', children: [], disabled: false },
        other: { value: 'other', label: 'Other', parent: null, children: [], disabled: false },
    })

    const renderList = (prefix) => `
        <ul role="tree" data-slot="tree-list">
            <li role="treeitem" data-node-id="root">
                <div id="${prefix}-root" data-slot="tree-node-row">Root</div>
                <ul role="group" data-slot="tree-children" x-show="isExpanded('root')">
                    <li role="treeitem" data-node-id="c1">
                        <div id="${prefix}-c1" data-slot="tree-node-row">Child 1</div>
                    </li>
                    <li role="treeitem" data-node-id="c2">
                        <div id="${prefix}-c2" data-slot="tree-node-row">Child 2</div>
                    </li>
                </ul>
            </li>
            <li role="treeitem" data-node-id="other">
                <div id="${prefix}-other" data-slot="tree-node-row">Other</div>
            </li>
        </ul>
    `

    const session = await harness.open({
        body: `
            <div x-data='uiTree({ nodes: ${nodes}, defaultExpandAll: true })' data-slot="tree">
                ${renderList('tr-row')}
            </div>

            <div data-slot="tree-select" x-data='uiTree({ nodes: ${nodes}, popover: true, defaultExpandAll: true })'>
                <button id="ts-gap-trigger" type="button" x-ref="trigger" x-on:click="toggle()" data-slot="picker-trigger">Open</button>
                <div x-ref="panel" popover="auto" data-slot="tree-select-content">
                    ${renderList('ts-row')}
                </div>
            </div>
        `,
    })

    try {
        const { page } = session
        const measure = (prefix) =>
            page.evaluate((p) => {
                const root = document.getElementById(`${p}-root`).getBoundingClientRect()
                const c1 = document.getElementById(`${p}-c1`).getBoundingClientRect()
                const c2 = document.getElementById(`${p}-c2`).getBoundingClientRect()
                const other = document.getElementById(`${p}-other`).getBoundingClientRect()
                return {
                    parentToFirstChild: Math.round((c1.top - root.bottom) * 100) / 100,
                    childToChild: Math.round((c2.top - c1.bottom) * 100) / 100,
                    lastChildToNextSibling: Math.round((other.top - c2.bottom) * 100) / 100,
                }
            }, prefix)

        const treeGaps = await measure('tr-row')
        assert.ok(
            treeGaps.parentToFirstChild > 0,
            `Expected positive tree gap, got ${treeGaps.parentToFirstChild}`,
        )
        assert.equal(treeGaps.parentToFirstChild, treeGaps.childToChild)
        assert.equal(treeGaps.lastChildToNextSibling, treeGaps.childToChild)

        await page.locator('#ts-gap-trigger').click()
        const treeSelectGaps = await measure('ts-row')
        assert.ok(
            treeSelectGaps.parentToFirstChild > 0,
            `Expected positive tree-select gap, got ${treeSelectGaps.parentToFirstChild}`,
        )
        assert.equal(treeSelectGaps.parentToFirstChild, treeSelectGaps.childToChild)
        assert.equal(treeSelectGaps.lastChildToNextSibling, treeSelectGaps.childToChild)
        assert.equal(treeSelectGaps.parentToFirstChild, treeGaps.parentToFirstChild)

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})

test('Sidebar parent menu button and submenu items share uniform vertical spacing', async () => {
    const session = await harness.open({
        body: `
            <div x-data="uiSidebar({ defaultOpen: true, collapsible: 'icon', shortcut: false })" data-slot="sidebar-provider">
                <aside data-slot="sidebar" data-side="left" data-open="">
                    <div data-slot="sidebar-content">
                        <div data-slot="sidebar-group">
                            <div data-slot="sidebar-group-content">
                                <ul data-slot="sidebar-menu">
                                    <li data-slot="sidebar-menu-item">
                                        <button id="sb-direct-parent" type="button" data-slot="sidebar-menu-button">Direct</button>
                                        <ul data-slot="sidebar-menu-sub">
                                            <li data-slot="sidebar-menu-sub-item">
                                                <a id="sb-direct-c1" href="#c1" data-slot="sidebar-menu-sub-button">Child 1</a>
                                            </li>
                                            <li data-slot="sidebar-menu-sub-item">
                                                <a id="sb-direct-c2" href="#c2" data-slot="sidebar-menu-sub-button">Child 2</a>
                                            </li>
                                        </ul>
                                    </li>
                                    <li data-slot="sidebar-menu-item">
                                        <button id="sb-direct-other" type="button" data-slot="sidebar-menu-button">Other</button>
                                    </li>
                                    <li data-slot="sidebar-menu-item">
                                        <div data-slot="collapsible">
                                            <div data-slot="collapsible-trigger">
                                                <button id="sb-col-parent" type="button" data-slot="sidebar-menu-button">Collapsible</button>
                                            </div>
                                            <div data-slot="collapsible-content">
                                                <ul data-slot="sidebar-menu-sub">
                                                    <li data-slot="sidebar-menu-sub-item">
                                                        <a id="sb-col-c1" href="#cc1" data-slot="sidebar-menu-sub-button">Sub 1</a>
                                                    </li>
                                                    <li data-slot="sidebar-menu-sub-item">
                                                        <a id="sb-col-c2" href="#cc2" data-slot="sidebar-menu-sub-button">Sub 2</a>
                                                    </li>
                                                </ul>
                                            </div>
                                        </div>
                                    </li>
                                    <li data-slot="sidebar-menu-item">
                                        <button id="sb-col-other" type="button" data-slot="sidebar-menu-button">Next</button>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        `,
    })

    try {
        const { page } = session
        const measure = (prefix) =>
            page.evaluate((p) => {
                const parent = document.getElementById(`${p}-parent`).getBoundingClientRect()
                const c1 = document.getElementById(`${p}-c1`).getBoundingClientRect()
                const c2 = document.getElementById(`${p}-c2`).getBoundingClientRect()
                const other = document.getElementById(`${p}-other`).getBoundingClientRect()
                return {
                    parentToFirstChild: Math.round((c1.top - parent.bottom) * 100) / 100,
                    childToChild: Math.round((c2.top - c1.bottom) * 100) / 100,
                    lastChildToNextSibling: Math.round((other.top - c2.bottom) * 100) / 100,
                }
            }, prefix)

        for (const prefix of ['sb-direct', 'sb-col']) {
            const gaps = await measure(prefix)
            assert.ok(
                gaps.parentToFirstChild > 0,
                `Expected positive sidebar submenu gap for ${prefix}, got ${gaps.parentToFirstChild}`,
            )
            assert.equal(gaps.parentToFirstChild, gaps.childToChild)
            assert.equal(gaps.lastChildToNextSibling, gaps.childToChild)
        }

        assert.deepEqual(session.errors, [])
    } finally {
        await session.close()
    }
})
