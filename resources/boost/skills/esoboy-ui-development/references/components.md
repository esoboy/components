# Esoboy UI 2.1 组件示例速查

按功能分组提供全部 `<x-ui::*>` 组件的典型 2.1.0 用法。完整 prop 列表见 `vendor/esoboy/ui/resources/views/components/`。

## 1. 基础、排版与反馈

```blade
{{-- Button / ButtonGroup --}}
<x-ui::button variant="default" size="md">保存</x-ui::button>
<x-ui::button variant="outline" status="danger" wire:click="delete" loading>删除</x-ui::button>
<x-ui::button href="/dashboard" wire:navigate variant="link">返回控制台</x-ui::button>

<x-ui::button-group>
    <x-ui::button variant="outline" size="sm">列表</x-ui::button>
    <x-ui::button variant="outline" size="sm">卡片</x-ui::button>
</x-ui::button-group>

{{-- Badge / Heading / Text / Statistic / Kbd / Icon / Spinner / Skeleton / Separator --}}
<x-ui::badge variant="secondary" status="success">已发布</x-ui::badge>
<x-ui::heading level="2" size="xl">概览</x-ui::heading>
<x-ui::text size="sm" status="classic">最近 30 天数据</x-ui::text>
<x-ui::statistic label="总营收" value="128,400" prefix="¥" status="success" />
<x-ui::kbd.group><x-ui::kbd>⌘</x-ui::kbd><x-ui::kbd>K</x-ui::kbd></x-ui::kbd.group>
<x-ui::icon name="sparkles" size="md" />
<x-ui::spinner size="md" />
<x-ui::skeleton class="h-4 w-48" />
<x-ui::separator />

{{-- Alert / Progress / Empty --}}
<x-ui::alert status="warning" variant="outline">
    <x-ui::alert.title>即将到期</x-ui::alert.title>
    <x-ui::alert.description>请在 3 天内续费以保留服务。</x-ui::alert.description>
</x-ui::alert>

<x-ui::progress :value="65" status="info">
    <x-ui::progress.label>同步进度</x-ui::progress.label>
    <x-ui::progress.value>65%</x-ui::progress.value>
</x-ui::progress>

<x-ui::empty>
    <x-ui::empty.header>
        <x-ui::empty.media variant="icon"><x-ui::icon name="inbox" size="xl" /></x-ui::empty.media>
        <x-ui::empty.title>暂无数据</x-ui::empty.title>
        <x-ui::empty.description>创建第一条记录开始使用。</x-ui::empty.description>
    </x-ui::empty.header>
</x-ui::empty>
```

## 2. Livewire 4 表单与 Field 上下文

```blade
<form wire:submit="save">
    <x-ui::field.set>
        <x-ui::field.legend variant="default">账号资料</x-ui::field.legend>
        <x-ui::field.group>
            <x-ui::field name="email" required>
                <x-ui::field.label>邮箱</x-ui::field.label>
                <x-ui::input type="email" wire:model="email" placeholder="you@example.com" />
                <x-ui::field.error />
            </x-ui::field>

            <x-ui::field name="password" required>
                <x-ui::field.label>密码</x-ui::field.label>
                <x-ui::password-input wire:model="password" />
                <x-ui::field.error />
            </x-ui::field>

            <x-ui::field name="bio">
                <x-ui::field.label>简介</x-ui::field.label>
                <x-ui::textarea wire:model="bio" rows="3" />
                <x-ui::field.error />
            </x-ui::field>

            <x-ui::field name="quantity">
                <x-ui::field.label>数量</x-ui::field.label>
                <x-ui::number-input wire:model="quantity" :min="1" :max="99" />
            </x-ui::field>

            <x-ui::field.set>
                <x-ui::field.legend variant="label">套餐</x-ui::field.legend>
                <x-ui::field name="plan" required>
                    <x-ui::radio-group>
                        <x-ui::label><x-ui::radio-group.item wire:model="plan" value="free" /> 免费版</x-ui::label>
                        <x-ui::label><x-ui::radio-group.item wire:model="plan" value="pro" /> 专业版</x-ui::label>
                    </x-ui::radio-group>
                    <x-ui::field.error />
                </x-ui::field>
            </x-ui::field.set>

            <x-ui::label><x-ui::checkbox wire:model="remember" /> 记住登录状态</x-ui::label>
            <x-ui::label><x-ui::switch wire:model="notify" /> 开启消息通知</x-ui::label>
        </x-ui::field.group>
    </x-ui::field.set>

    <x-ui::button type="submit" loading>保存</x-ui::button>
</form>
```

### 输入组、OTP、标签、颜色、评分、滑块、开关组、提及与问卷

```blade
<x-ui::input-group>
    <x-ui::input-group.addon align="inline-start">https://</x-ui::input-group.addon>
    <x-ui::input-group.input wire:model="domain" />
</x-ui::input-group>

<x-ui::native-select wire:model="country">
    <x-ui::native-select.option value="cn">中国</x-ui::native-select.option>
    <x-ui::native-select.option value="us">美国</x-ui::native-select.option>
</x-ui::native-select>

<x-ui::input-otp :length="6" wire:model="code" />
<x-ui::tags-input wire:model="tags" placeholder="回车添加标签" />
<x-ui::color-picker wire:model="brandColor" />
<x-ui::rating :max="5" wire:model="score" />
<x-ui::slider :min="0" :max="1000" range wire:model="priceRange" />

<x-ui::field name="align">
    <x-ui::field.label>对齐方式</x-ui::field.label>
    <x-ui::toggle-group wire:model="align" variant="outline">
        <x-ui::toggle-group.item value="left">左</x-ui::toggle-group.item>
        <x-ui::toggle-group.item value="center">中</x-ui::toggle-group.item>
        <x-ui::toggle-group.item value="right">右</x-ui::toggle-group.item>
    </x-ui::toggle-group>
    <x-ui::field.error />
</x-ui::field>

<x-ui::toggle wire:model="bold" variant="outline" aria-label="加粗">
    <x-ui::icon name="bold" size="sm" />
</x-ui::toggle>

<x-ui::mentions wire:model="comment">
    <x-ui::mentions.item value="alice" label="Alice" />
</x-ui::mentions>

<form wire:submit="submitSurvey">
    <x-ui::questionnaire>
        <x-ui::questionnaire.question title="满意度">
            <x-ui::rating wire:model="q1" required />
        </x-ui::questionnaire.question>
        <x-slot:submit>
            <x-ui::button type="submit" size="sm" loading>提交问卷</x-ui::button>
        </x-slot:submit>
    </x-ui::questionnaire>
</form>
```

## 3. 选择器与日期时间

```blade
{{-- Select / Combobox / IconSelect（组合式插槽） --}}
<x-ui::select wire:model="status" clearable>
    <x-ui::select.group>
        <x-ui::select.label>文章状态</x-ui::select.label>
        <x-ui::select.option value="draft">草稿</x-ui::select.option>
        <x-ui::select.option value="published">已发布</x-ui::select.option>
    </x-ui::select.group>
</x-ui::select>

<x-ui::combobox multiple wire:model="selectedTags" clearable>
    <x-ui::combobox.option value="laravel">Laravel</x-ui::combobox.option>
    <x-ui::combobox.option value="livewire">Livewire</x-ui::combobox.option>
</x-ui::combobox>

<x-ui::icon-select wire:model="icon" clearable>
    <x-ui::icon-select.option name="house" label="首页" />
    <x-ui::icon-select.option name="settings" label="设置" />
</x-ui::icon-select>

{{-- Calendar / DatePicker / TimePicker / DatetimePicker --}}
<x-ui::calendar wire:model="date" />
<x-ui::date-picker mode="range" wire:model="dateRange" clearable />
<x-ui::time-picker with-seconds wire:model="startTime" />
<x-ui::datetime-picker with-seconds wire:model="publishAt" clearable />
```

## 4. 文件上传（Livewire 4 `WithFileUploads`）

```blade
<x-ui::field name="attachments" required>
    <x-ui::field.label>附件</x-ui::field.label>
    <x-ui::file-upload
        wire:model="attachments"
        multiple
        accept="image/*,.pdf"
        max-size="5MB"
        :max-files="5"
    />
    <x-ui::field.error />
</x-ui::field>
```

## 5. 结构化数据组件与 Livewire DataTable（Tree / TreeSelect / Cascader / Transfer / MediaPreview / DataTable）

```blade
{{-- Tree / TreeSelect / Cascader / Transfer：统一 :options 与 option-* 字段映射 --}}
<x-ui::tree :options="$departments" checkable wire:model="departmentIds" />
<x-ui::tree-select :options="$departments" wire:model="deptId" clearable />
<x-ui::cascader :options="$regions" wire:model="regionPath" clearable />
<x-ui::transfer :options="$allPermissions" searchable wire:model="assignedPermissions" />

{{-- MediaPreview：按文件类型在 Blade 直接渲染 img / video / audio --}}
<x-ui::media-preview :items="[
    ['src' => '/media/cover.jpg', 'alt' => '封面图'],
    ['src' => '/media/demo.mp4'],
    ['src' => '/media/podcast.mp3', 'type' => 'audio/mpeg'],
]">
    <x-ui::button variant="outline" x-on:click="openAt(0)">预览媒体（3 项）</x-ui::button>
</x-ui::media-preview>

{{-- DataTable：纯 Livewire 4 组合式数据表（可选搭配 Esoboy\Ui\Concerns\WithDataTable Trait） --}}
<x-ui::data-table
    wire:model="selected"
    persist="users-table"
    wire:loading.attr="data-loading"
    wire:target="search, status, role, sort, perPage, gotoPage, nextPage, previousPage"
>
    <x-ui::data-table.filters
        collapsible
        default-collapsed
        clearable
        :active-count="$this->activeFilterCount"
        :collapsed-active-count="$this->collapsedFilterCount"
    >
        <x-slot:primary>
            <x-ui::input wire:model.live.debounce.300ms="search" size="sm" placeholder="搜索用户..." clearable />
            <x-ui::select wire:model.live="status" size="sm" placeholder="状态" clearable>
                <x-ui::select.option value="active">启用</x-ui::select.option>
                <x-ui::select.option value="inactive">停用</x-ui::select.option>
            </x-ui::select>
        </x-slot:primary>
        <x-slot:toolbar>
            <x-ui::data-table.column-toggle />
            <x-ui::button size="sm" wire:click="create">新建用户</x-ui::button>
        </x-slot:toolbar>
        <x-slot:collapsed>
            <x-ui::select wire:model.live="role" size="sm" placeholder="角色" clearable>
                <x-ui::select.option value="admin">管理员</x-ui::select.option>
                <x-ui::select.option value="member">成员</x-ui::select.option>
            </x-ui::select>
        </x-slot:collapsed>
    </x-ui::data-table.filters>

    <x-ui::data-table.table>
        <x-ui::data-table.columns>
            <x-ui::data-table.column-select pin="start" />
            <x-ui::data-table.column name="name" sortable :sorted="$sortBy === 'name'" :direction="$sortDirection" wire:click="sort('name')">
                用户
            </x-ui::data-table.column>
            <x-ui::data-table.column name="status" hideable>状态</x-ui::data-table.column>
            <x-ui::data-table.column name="created_at" align="right" hideable sortable :sorted="$sortBy === 'created_at'" :direction="$sortDirection" wire:click="sort('created_at')">
                创建时间
            </x-ui::data-table.column>
        </x-ui::data-table.columns>

        <x-ui::data-table.rows>
            @forelse ($this->users as $user)
                <x-ui::data-table.row :key="$user->id" wire:key="user-{{ $user->id }}">
                    <x-ui::data-table.cell-select :value="$user->id" pin="start" />
                    <x-ui::data-table.cell name="name">{{ $user->name }}</x-ui::data-table.cell>
                    <x-ui::data-table.cell name="status">
                        <x-ui::badge :status="$user->active ? 'success' : 'classic'">
                            {{ $user->active ? '启用' : '停用' }}
                        </x-ui::badge>
                    </x-ui::data-table.cell>
                    <x-ui::data-table.cell name="created_at" align="right" numeric>
                        {{ $user->created_at->toDateString() }}
                    </x-ui::data-table.cell>
                </x-ui::data-table.row>
            @empty
                <x-ui::data-table.empty>暂无符合条件的用户</x-ui::data-table.empty>
            @endforelse
        </x-ui::data-table.rows>
    </x-ui::data-table.table>

    <x-ui::data-table.selection-bar select-all-action="selectAllMatching" :total="$this->users->total()">
        <x-ui::button size="xs" variant="outline" status="danger" wire:click="deleteSelected">
            批量删除
        </x-ui::button>
    </x-ui::data-table.selection-bar>

    <x-ui::data-table.footer :paginator="$this->users" livewire>
        <x-ui::data-table.count />
        <x-ui::data-table.page-rows wire:model.live="perPage" :options="$this->perPageOptions()" />
        <x-ui::data-table.pagination jumpable />
    </x-ui::data-table.footer>
</x-ui::data-table>
```

```php
<?php

use App\Models\User;
use Esoboy\Ui\Concerns\WithDataTable;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Livewire\Attributes\Computed;
use Livewire\Attributes\Url;
use Livewire\Component;
use Livewire\WithPagination;

class UsersTable extends Component
{
    use WithDataTable;
    use WithPagination; // 分页需显式混入（无需 URL 页码时可叠加 WithoutUrlPagination）

    #[Url(except: '')]
    public string $search = '';

    #[Url(except: null)]
    public ?string $status = null;

    #[Url(except: null)]
    public ?string $role = null;

    /** @return list<string> */
    protected function filterProperties(): array
    {
        return ['search', 'status', 'role'];
    }

    /** @return list<string> */
    protected function collapsedFilterProperties(): array
    {
        return ['role'];
    }

    /** 凡启用排序必须显式声明白名单（默认 [] 为 Fail-Closed 禁止排序） */
    protected function sortableColumns(): array
    {
        return ['name', 'created_at'];
    }

    /** 默认 URL 无关；覆写返回 true 即通过 Livewire queryString 同步 sortBy / sortDirection / perPage */
    protected function syncUrlState(): bool
    {
        return true;
    }

    #[Computed]
    public function users(): LengthAwarePaginator
    {
        [$column, $direction] = $this->resolveSort(default: 'created_at', defaultDirection: 'desc');

        return User::query()
            ->when($this->search !== '', fn ($q) => $q->where('name', 'like', "%{$this->search}%"))
            ->when($this->status !== null, fn ($q) => $q->where('active', $this->status === 'active'))
            ->when($this->role !== null, fn ($q) => $q->where('role', $this->role))
            ->orderBy($column, $direction)
            ->paginate($this->perPage);
    }
}
```

## 6. 分页与展示列表

```blade
{{-- Pagination：直接传 paginate() / simplePaginate() / cursorPaginate() 结果 --}}
<x-ui::pagination :paginator="$posts" />
<x-ui::pagination :paginator="$posts" livewire :on-each-side="1" jumpable />
<x-ui::pagination :paginator="$cursorPosts" livewire />
<x-ui::pagination :paginator="$simplePosts" navigate />

{{-- Card / DescriptionList / Avatar --}}
<x-ui::card>
    <x-ui::card.header>
        <x-ui::card.title>账单信息</x-ui::card.title>
        <x-ui::card.description>当前计费周期汇总</x-ui::card.description>
    </x-ui::card.header>
    <x-ui::card.content>
        <x-ui::description-list>
            <x-ui::description-list.item>
                <x-ui::description-list.term>套餐</x-ui::description-list.term>
                <x-ui::description-list.detail>专业版</x-ui::description-list.detail>
            </x-ui::description-list.item>
        </x-ui::description-list>
    </x-ui::card.content>
</x-ui::card>

<x-ui::avatar size="md">
    <x-ui::avatar.image src="/avatar.jpg" alt="Alice" />
    <x-ui::avatar.fallback>AL</x-ui::avatar.fallback>
    <x-ui::avatar.badge status="success" />
</x-ui::avatar>

{{-- Table（简洁组合式原生表格） --}}
<x-ui::table>
    <x-ui::table.caption>最近订单</x-ui::table.caption>
    <x-ui::table.header>
        <x-ui::table.row>
            <x-ui::table.head>单号</x-ui::table.head>
            <x-ui::table.head class="text-right">金额</x-ui::table.head>
        </x-ui::table.row>
    </x-ui::table.header>
    <x-ui::table.body>
        <x-ui::table.row>
            <x-ui::table.cell class="font-medium">#1024</x-ui::table.cell>
            <x-ui::table.cell class="text-right">¥299.00</x-ui::table.cell>
        </x-ui::table.row>
    </x-ui::table.body>
    <x-ui::table.footer>
        <x-ui::table.row>
            <x-ui::table.cell>合计</x-ui::table.cell>
            <x-ui::table.cell class="text-right">¥299.00</x-ui::table.cell>
        </x-ui::table.row>
    </x-ui::table.footer>
</x-ui::table>

{{-- Item（通用列表条目） --}}
<x-ui::item.group>
    <x-ui::item variant="outline" href="/projects/1" wire:navigate>
        <x-ui::item.media variant="icon"><x-ui::icon name="folder" size="md" /></x-ui::item.media>
        <x-ui::item.content>
            <x-ui::item.title>文档门户</x-ui::item.title>
            <x-ui::item.description>最近更新于 5 分钟前</x-ui::item.description>
        </x-ui::item.content>
        <x-ui::item.actions>
            <x-ui::badge status="success">运行中</x-ui::badge>
        </x-ui::item.actions>
    </x-ui::item>
</x-ui::item.group>

{{-- Steps（工作流步骤：使用 state，不占用 status） --}}
<x-ui::steps :current="2">
    <x-ui::steps.item :step="1" state="complete">
        <x-ui::steps.title>账号信息</x-ui::steps.title>
        <x-ui::steps.description>已完成验证</x-ui::steps.description>
    </x-ui::steps.item>
    <x-ui::steps.item :step="2" state="current">
        <x-ui::steps.title>团队配置</x-ui::steps.title>
    </x-ui::steps.item>
    <x-ui::steps.item :step="3" state="error">
        <x-ui::steps.title>支付方式</x-ui::steps.title>
    </x-ui::steps.item>
</x-ui::steps>

{{-- Timeline / Trace --}}
<x-ui::timeline>
    <x-ui::timeline.item status="success">
        <x-ui::timeline.indicator />
        <x-ui::timeline.content>
            <x-ui::timeline.title>部署上线</x-ui::timeline.title>
            <x-ui::timeline.time>10:30</x-ui::timeline.time>
            <x-ui::timeline.description>v2.0.0 已发布至生产环境。</x-ui::timeline.description>
        </x-ui::timeline.content>
    </x-ui::timeline.item>
</x-ui::timeline>

<x-ui::trace>
    <x-ui::trace.step title="检索知识库" state="running" duration="1.2s" open>
        命中 4 篇相关文档片段。
    </x-ui::trace.step>
    <x-ui::trace.step title="生成总结" state="completed" duration="0.8s" />
</x-ui::trace>

{{-- Carousel（原生 scroll-snap 轮播） --}}
<x-ui::carousel loop>
    <x-ui::carousel.content>
        <x-ui::carousel.item><x-ui::image src="/slides/1.jpg" alt="幻灯片 1" ratio="16 / 9" /></x-ui::carousel.item>
        <x-ui::carousel.item><x-ui::image src="/slides/2.jpg" alt="幻灯片 2" ratio="16 / 9" /></x-ui::carousel.item>
    </x-ui::carousel.content>
    <x-ui::carousel.previous />
    <x-ui::carousel.next />
    <x-ui::carousel.dots :count="2" />
</x-ui::carousel>
```

## 7. 导航、布局与弹层

```blade
{{-- Breadcrumb / NavigationMenu --}}
<x-ui::breadcrumb>
    <x-ui::breadcrumb.list>
        <x-ui::breadcrumb.item><x-ui::breadcrumb.link href="/" wire:navigate>首页</x-ui::breadcrumb.link></x-ui::breadcrumb.item>
        <x-ui::breadcrumb.separator />
        <x-ui::breadcrumb.item><x-ui::breadcrumb.page>设置</x-ui::breadcrumb.page></x-ui::breadcrumb.item>
    </x-ui::breadcrumb.list>
</x-ui::breadcrumb>

<x-ui::navigation-menu>
    <x-ui::navigation-menu.list>
        <x-ui::navigation-menu.item>
            <x-ui::navigation-menu.trigger>产品</x-ui::navigation-menu.trigger>
            <x-ui::navigation-menu.content>
                <x-ui::navigation-menu.link href="/analytics" wire:navigate>数据分析</x-ui::navigation-menu.link>
            </x-ui::navigation-menu.content>
        </x-ui::navigation-menu.item>
        <x-ui::navigation-menu.item>
            <x-ui::navigation-menu.link href="/pricing" active>定价</x-ui::navigation-menu.link>
        </x-ui::navigation-menu.item>
    </x-ui::navigation-menu.list>
</x-ui::navigation-menu>

{{-- Tabs / Accordion / Collapsible / ScrollArea / Resizable / Sidebar --}}
<x-ui::tabs value="general">
    <x-ui::tabs.list variant="line">
        <x-ui::tabs.trigger value="general">通用</x-ui::tabs.trigger>
        <x-ui::tabs.trigger value="security">安全</x-ui::tabs.trigger>
    </x-ui::tabs.list>
    <x-ui::tabs.content value="general">通用配置</x-ui::tabs.content>
    <x-ui::tabs.content value="security">安全配置</x-ui::tabs.content>
</x-ui::tabs>

<x-ui::accordion value="billing">
    <x-ui::accordion.item value="billing">
        <x-ui::accordion.trigger>计费方式</x-ui::accordion.trigger>
        <x-ui::accordion.content>支持按月与按年订阅。</x-ui::accordion.content>
    </x-ui::accordion.item>
    <x-ui::accordion.item value="refund">
        <x-ui::accordion.trigger>退款政策</x-ui::accordion.trigger>
        <x-ui::accordion.content>14 天内支持全额退款。</x-ui::accordion.content>
    </x-ui::accordion.item>
</x-ui::accordion>

<x-ui::collapsible>
    <x-ui::collapsible.trigger><x-ui::button variant="ghost" size="sm">展开高级选项</x-ui::button></x-ui::collapsible.trigger>
    <x-ui::collapsible.content>自定义 Webhook 与重试策略</x-ui::collapsible.content>
</x-ui::collapsible>

<x-ui::scroll-area class="h-48">
    长列表内容区域
</x-ui::scroll-area>

<x-ui::resizable.group direction="horizontal" class="h-64">
    <x-ui::resizable.panel :default-size="35">左侧目录</x-ui::resizable.panel>
    <x-ui::resizable.handle with-handle />
    <x-ui::resizable.panel :default-size="65">右侧正文</x-ui::resizable.panel>
</x-ui::resizable.group>

<x-ui::sidebar.provider>
    <x-ui::sidebar variant="sidebar">
        <x-ui::sidebar.content>
            <x-ui::sidebar.menu>
                <x-ui::sidebar.menu-item>
                    <x-ui::sidebar.menu-button href="/dashboard" active>仪表盘</x-ui::sidebar.menu-button>
                </x-ui::sidebar.menu-item>
            </x-ui::sidebar.menu>
        </x-ui::sidebar.content>
    </x-ui::sidebar>
    <x-ui::sidebar.inset>
        <x-ui::sidebar.trigger />
        <div>页面主体</div>
    </x-ui::sidebar.inset>
</x-ui::sidebar.provider>

{{-- Dialog / AlertDialog / Sheet / Drawer --}}
<x-ui::dialog>
    <x-ui::dialog.trigger><x-ui::button>打开弹窗</x-ui::button></x-ui::dialog.trigger>
    <x-ui::dialog.content size="md">
        <x-ui::dialog.header>
            <x-ui::dialog.title>编辑项目</x-ui::dialog.title>
            <x-ui::dialog.description>保存后立即生效。</x-ui::dialog.description>
        </x-ui::dialog.header>
        <x-ui::dialog.footer>
            <x-ui::dialog.close><x-ui::button variant="outline">取消</x-ui::button></x-ui::dialog.close>
            <x-ui::button wire:click="save" loading>保存</x-ui::button>
        </x-ui::dialog.footer>
    </x-ui::dialog.content>
</x-ui::dialog>

<x-ui::alert-dialog>
    <x-ui::alert-dialog.trigger><x-ui::button variant="outline" status="danger">删除账号</x-ui::button></x-ui::alert-dialog.trigger>
    <x-ui::alert-dialog.content size="sm">
        <x-ui::alert-dialog.header>
            <x-ui::alert-dialog.media status="danger"><x-ui::icon name="triangle-alert" /></x-ui::alert-dialog.media>
            <x-ui::alert-dialog.title>确认删除？</x-ui::alert-dialog.title>
            <x-ui::alert-dialog.description>此操作不可撤销。</x-ui::alert-dialog.description>
        </x-ui::alert-dialog.header>
        <x-ui::alert-dialog.footer>
            <x-ui::alert-dialog.cancel><x-ui::button variant="outline">取消</x-ui::button></x-ui::alert-dialog.cancel>
            <x-ui::alert-dialog.action><x-ui::button status="danger" wire:click="destroy">确认删除</x-ui::button></x-ui::alert-dialog.action>
        </x-ui::alert-dialog.footer>
    </x-ui::alert-dialog.content>
</x-ui::alert-dialog>

<x-ui::sheet>
    <x-ui::sheet.trigger><x-ui::button variant="outline">筛选面板</x-ui::button></x-ui::sheet.trigger>
    <x-ui::sheet.content side="right" size="md">
        <x-ui::sheet.header>
            <x-ui::sheet.title>高级筛选</x-ui::sheet.title>
            <x-ui::sheet.description>按条件组合过滤记录。</x-ui::sheet.description>
        </x-ui::sheet.header>
        <x-ui::sheet.footer>
            <x-ui::sheet.close><x-ui::button variant="outline">关闭</x-ui::button></x-ui::sheet.close>
        </x-ui::sheet.footer>
    </x-ui::sheet.content>
</x-ui::sheet>

<x-ui::drawer side="bottom">
    <x-ui::drawer.trigger><x-ui::button variant="outline">底部抽屉</x-ui::button></x-ui::drawer.trigger>
    <x-ui::drawer.content>
        <x-ui::drawer.header>
            <x-ui::drawer.title>快捷操作</x-ui::drawer.title>
            <x-ui::drawer.description>向下拖拽可关闭抽屉。</x-ui::drawer.description>
        </x-ui::drawer.header>
        <x-ui::drawer.footer>
            <x-ui::drawer.close><x-ui::button variant="outline">完成</x-ui::button></x-ui::drawer.close>
        </x-ui::drawer.footer>
    </x-ui::drawer.content>
</x-ui::drawer>

{{-- Popover / HoverCard / Tooltip / DropdownMenu / ContextMenu / Menubar / Command / Tour --}}
<x-ui::popover>
    <x-ui::popover.trigger><x-ui::button variant="outline">快速设置</x-ui::button></x-ui::popover.trigger>
    <x-ui::popover.content side="bottom" align="start">
        <x-ui::popover.header>
            <x-ui::popover.title>显示密度</x-ui::popover.title>
            <x-ui::popover.description>调整表格行高。</x-ui::popover.description>
        </x-ui::popover.header>
        <x-ui::popover.close><x-ui::button size="xs" variant="outline">完成</x-ui::button></x-ui::popover.close>
    </x-ui::popover.content>
</x-ui::popover>

<x-ui::hover-card>
    <x-ui::hover-card.trigger><x-ui::text href="/users/alice">@alice</x-ui::text></x-ui::hover-card.trigger>
    <x-ui::hover-card.content>Alice · 产品架构师</x-ui::hover-card.content>
</x-ui::hover-card>

<x-ui::tooltip>
    <x-ui::tooltip.trigger><x-ui::button size="icon-sm" variant="ghost" aria-label="帮助"><x-ui::icon name="circle-question-mark" size="sm" /></x-ui::button></x-ui::tooltip.trigger>
    <x-ui::tooltip.content side="top">查看快捷键说明</x-ui::tooltip.content>
</x-ui::tooltip>

<x-ui::dropdown-menu>
    <x-ui::dropdown-menu.trigger><x-ui::button variant="outline">更多</x-ui::button></x-ui::dropdown-menu.trigger>
    <x-ui::dropdown-menu.content>
        <x-ui::dropdown-menu.item wire:click="duplicate">复制</x-ui::dropdown-menu.item>
        <x-ui::dropdown-menu.separator />
        <x-ui::dropdown-menu.item status="danger" wire:click="delete">删除</x-ui::dropdown-menu.item>
    </x-ui::dropdown-menu.content>
</x-ui::dropdown-menu>

<x-ui::context-menu>
    <x-ui::context-menu.trigger><div>在此区域右键打开上下文菜单</div></x-ui::context-menu.trigger>
    <x-ui::context-menu.content>
        <x-ui::context-menu.item wire:click="rename">重命名</x-ui::context-menu.item>
        <x-ui::context-menu.separator />
        <x-ui::context-menu.item status="danger" wire:click="delete">删除</x-ui::context-menu.item>
    </x-ui::context-menu.content>
</x-ui::context-menu>

<x-ui::menubar>
    <x-ui::menubar.menu>
        <x-ui::menubar.trigger>文件</x-ui::menubar.trigger>
        <x-ui::menubar.content>
            <x-ui::menubar.item wire:click="create">新建<x-ui::menubar.shortcut>⌘N</x-ui::menubar.shortcut></x-ui::menubar.item>
            <x-ui::menubar.separator />
            <x-ui::menubar.checkbox-item :checked="$autoSave" wire:click="toggleAutoSave">自动保存</x-ui::menubar.checkbox-item>
        </x-ui::menubar.content>
    </x-ui::menubar.menu>
</x-ui::menubar>

<x-ui::command>
    <x-ui::command.input placeholder="搜索命令或页面..." />
    <x-ui::command.list>
        <x-ui::command.empty>未找到匹配项</x-ui::command.empty>
        <x-ui::command.group heading="快捷跳转">
            <x-ui::command.item value="dashboard" href="/dashboard" wire:navigate>仪表盘</x-ui::command.item>
            <x-ui::command.item value="settings" href="/settings" wire:navigate>系统设置</x-ui::command.item>
        </x-ui::command.group>
    </x-ui::command.list>
</x-ui::command>

<x-ui::tour>
    <x-slot:trigger><x-ui::button variant="outline" size="sm">功能引导</x-ui::button></x-slot:trigger>
    <x-ui::tour.step target="#search-bar" title="全局检索" description="使用快捷键快速跳转任意页面。" />
    <x-ui::tour.step title="准备就绪" description="无 target 时居中展示欢迎卡片。" />
</x-ui::tour>
```

## 8. Toast 通知（Livewire 4 与 Session Flash）

```blade
{{-- 布局中放置一次动态容器 --}}
<x-ui::toaster position="bottom-right" />

{{-- 静态声明式 Toast 卡片 --}}
<x-ui::toast status="success" variant="outline">
    <x-ui::toast.icon><x-ui::icon name="circle-check" size="md" /></x-ui::toast.icon>
    <x-ui::toast.content>
        <x-ui::toast.title>同步完成</x-ui::toast.title>
        <x-ui::toast.description>已更新 12 条记录。</x-ui::toast.description>
    </x-ui::toast.content>
    <x-ui::toast.close><x-ui::button variant="ghost" size="icon-xs" aria-label="关闭"><x-ui::icon name="x" size="xs" /></x-ui::button></x-ui::toast.close>
</x-ui::toast>
```

```php
use Esoboy\Ui\Support\Toast;

// Livewire 4 组件内：唤醒、更新与关闭
$id = Toast::to($this)->loading('正在导出...', id: 'export-job');
Toast::to($this)->success('导出完成', id: $id);
Toast::to($this)->dismiss($id);
Toast::to($this)->clear();

// 链式带动作按钮
Toast::make('已移入回收站', '30 天内可恢复')
    ->status('warning')
    ->duration(6000)
    ->action('撤销', event: 'restore-item', detail: ['id' => $item->id])
    ->dispatch($this);

// 控制器 Redirect Flash
Toast::success('配置已更新');
return redirect()->route('settings');
```

## 9. 富文本、代码、二维码、媒体与聊天

```blade
{{-- Editor（独立 Tiptap Web Component；必须显式声明 input-type 与 output-type：html | markdown） --}}
<x-ui::editor wire:model="content" input-type="html" output-type="html" toolbar-preset="full" />

{{-- RichText（必须显式声明 input-type：html | markdown；markdown 默认剥离原生 HTML 并禁用不安全链接，受信任混合 Markdown 可显式加 allow-html） --}}
<x-ui::rich-text :value="$post->html" input-type="html" size="md" />
<x-ui::rich-text :value="$post->markdown" input-type="markdown" size="md" />
<x-ui::rich-text :value="$editorMarkdown" input-type="markdown" allow-html size="md" />
<x-ui::rich-text input-type="markdown" size="sm">
    ## 更新日志

    - 支持 **Markdown** 与富文本来源
</x-ui::rich-text>
<x-ui::rich-text input-type="html" size="md">
    {!! $sanitizedHtml !!}
</x-ui::rich-text>

{{-- CodeBlock / QrCode / Attachment / Image --}}
<x-ui::code-block language="php" title="routes/web.php">{{ $snippet }}</x-ui::code-block>
<x-ui::qr-code :value="$inviteUrl" level="M" size="lg" caption="扫码加入" />
<x-ui::attachment name="report.pdf" file-size="2.4 MB" type="application/pdf" href="/downloads/report.pdf" />
<x-ui::image src="/banner.jpg" alt="宣传图" fit="cover" radius="lg" ratio="16 / 9" />

{{-- Cropper / Signature（通过 DOM 实例方法导出，支持 toFile / toBlob / toDataURL / toCanvas） --}}
<div x-data="{ async saveAvatar() { const file = await $refs.cropper.toFile('avatar.png'); if (file) $wire.upload('avatar', file) } }">
    <x-ui::cropper x-ref="cropper" :src="$photoUrl" aspect-ratio="1:1" shape="circle">
        <x-slot:actions>
            <x-ui::button size="xs" x-on:click="saveAvatar()">确认裁剪</x-ui::button>
        </x-slot:actions>
    </x-ui::cropper>
</div>

<div x-data="{ saveSign() { const url = $refs.signature.toDataURL(); if (url) $wire.set('signatureData', url) } }">
    <x-ui::signature x-ref="signature" trim>
        <x-slot:actions>
            <x-ui::button size="xs" x-on:click="saveSign()">保存签名</x-ui::button>
        </x-slot:actions>
    </x-ui::signature>
</div>

{{-- Message / MessageScroller / Bubble / Marker --}}
<x-ui::message-scroller>
    <x-ui::message role="user" author="Alice" timestamp="10:01">
        你好，请问订单什么时候发货？
    </x-ui::message>
    <x-ui::bubble placement="start" variant="secondary">
        预计今天下午发出，详见 <x-ui::marker status="info" href="/orders/1024">#1024</x-ui::marker>。
    </x-ui::bubble>
</x-ui::message-scroller>
```
