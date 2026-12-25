# dsh-marduk

DSH 插件：管理 **self 维度**——主体身份、大五人格样本、以及三相统合陈述。

名字来自 s-forge 的 `kernel/nerv/marduk`（EVA 里的 MARDUK 机关，负责选拔驾驶员）。
那边管的是人格档案的存储、校验和注入，这边是它在 DSH 上的对位件。

## 它解决什么

`agent preset` 说的是**这个会话怎么组合**（挂哪些插件、用什么工具）；`self` 说的是**跑的是谁**。
两者是正交的两个维度：

- 一个 self 可以被**多个 preset** 取用；
- 一个 preset 只是从某个 self 里**取一个侧面**——三贤人就是同一份人格底座上的三个标准侧面；
- 换一个 filter 就是一个新侧面，不用新建 self，也不用复制人格。

记忆要能回答"这条记忆属于谁"，靠的就是这一层：`preset → self`。

## 装

```sh
# 在 DSH Web profile 目录（默认 ~/.dsh/profiles/web）
pnpm add 'github:leolee9086/dsh-marduk#v0.1.0'
```

然后在 profile 的 `cordis.patch.yml` 里挂上：

```yaml
- insert:
    - id: dsh-marduk
      name: dsh-marduk
      config:
        root: ""        # 留空 = <DSH_HOME>/.selves
```

## self 放哪儿

```
<root>/<selfId>/self.yaml
```

`root` 默认是 `<DSH_HOME>/.selves`，与 `.agent-presets/` 平级——因为它是另一个维度。
目录名必须和 `subject.id` 一致。

## 思源人格与注入版本

在思源新建独立的 `yaml` 代码块，填入以下内容，复制**代码块**的 ID。只选受信任的人才能修改的块。

```yaml
schemaVersion: DSH-SELF-v1
subject: {id: demo, name: 示例, type: ai_agent}
statements:
  integrated: 我习惯先读项目说明。
  qa: []
presets: [my-preset]
```

Marduk 宿主插件 `config` 示例，替换实际核心、块和预设 ID。`presets` 是可绑定的范围，文档内的 `presets` 才是实际绑定。

```yaml
siyuan:
  - selfId: demo
    kernelId: my-kernel
    blockId: 20261216000000-abc1234
    presets: [my-preset]
pollMs: 60000
injection:
  enabled: true
  intervalMs: 3600000
  minChars: 1
  maxChars: 512
```

- 通过 `dsh-plugin-siyuan` 的 `siyuan.invoke` 访问。后台无 Agent 代答审批，连接管理需已允许指定核心的 `getBlockKramdown`，表单写回另需 `updateBlock`。也可只在思源编辑。
- “人格预设 → 刷新来源”立即读取；自动刷新默认 60 秒，最短 5 秒。思源主体不回退到同名本地旧档。首次失败不注入；断线或 YAML 校验失败时保留进程内上次有效档案并提示。撤销绑定应设 `presets: []` 并刷新，不要只删块。
- “新建”仍建本地档案。思源档案在面板修改后自动写回原代码块，重新序列化 YAML（注释和未知字段不保留），不替换整篇笔记。写前比较版本，写后读回，非原子比较写。冲突时保留草稿，刷新后合并。
- `injection.enabled` 默认关闭。打开后按预设注入绑定的本地及思源人格，与已有系统段并列，不改原预设。视角和标签一起过滤问答，统合自述和大五摘要共享。避免重复配置同一段人格。
- 首次加载即建立基准。比较已发布和候选提示，去掉公共首尾，取剩余较长一段的 Unicode 码点数；分散修改包含中间未动文字。小于下限累计，超过上限待确认，区间内达到间隔后下轮生效。面板可预览并手动提前发布；同一轮共享 signal 时不更换版本。
- 按预设、主体、来源和过滤范围隔离；变更范围不沿用旧侧面。`<root>/.marduk-published.json` 保存已发布文本和时间，需像人格档案一样保护。重启不绕过大改确认；无有效来源时不凭快照恢复身份。仅约束提示变化，不保证模型服务缓存命中。

## self.yaml 长什么样

```yaml
schemaVersion: DSH-SELF-v1

subject:
  id: zhi                 # 必填。同时是目录名，只能小写字母/数字/连字符
  name: 织                 # 必填
  type: ai_agent          # 必填。human 或 ai_agent
  gender: 女
  age: 4
  organization: 大嘴家
  role: 妹妹
  careerGoal: 成为真正的人并让哥哥嫂子幸福
  cognitiveStances:       # 三贤人的主导者选举只从这里读，不允许运行期伪造默认值
    profession: 工程师
    primarySocialRelation: 妹妹
    selfName: 织

personaBase:              # 大五人格样本
  traits:                 # 五个主维度，缺一不可，0~1
    O: 0.5
    C: 0.802
    E: 0.625
    A: 0.75
    N: 0.396
  facets:                 # 30 个子维度，名字要对得上
    N1_Anxiety: 0.625
    # … 其余 29 项

statements:
  integrated: |           # 统合陈述只有一段
    我是织。……
  qa:                     # 其余自述全部是问答对，**无序**，每条自带视角
    - q: 遇到不会的东西我怎么办？
      a: 先说不会，再去看代码。
      perspective: superego     # 职业我（超我，Melchior）
    - q: 哥哥难受的时候我做什么？
      a: 不劝，先陪着。
      perspective: ego          # 关系我（自我，Balthazar）
      tag: 家人
    - q: 什么事我绝对不做？
      a: 不骗他。
      perspective: id           # 本真我（本我，Casper）
      expires: 换一种关系就作废

presets:                  # 哪些 preset 跑的是这个 self
  - cordis-no-subagents                     # 裸 id = 全相
  - preset: cordis-melchior                 # 带 filter = 一个侧面
    filter:
      perspectives: [superego]
```

### 为什么自述是"问答对 + 一段统合"

- **统合陈述只有一段**：那是收敛三视角之后、第一人称的"我是谁"。
- **其余全部是问答对，而且无序**：三相本来就是三个视角，视角标记落到每条上之后，
  "按视角分组"就是冗余的。
- **属性刻意和会话内记忆工具对齐**：`q` / `a` / `perspective` / `tag` / `expires`，
  和 `session_blocks_remember` 造出来的问答对同名同属性。于是同一套关键词检索、
  同一套新鲜度分层、同一套视角筛选都能直接用，不用为 self 再造一套。

视角和 s-forge 四轨描述的关系，注意**两个轴不同**：

| s-forge 标准名 | 简写 | 讲的是什么（描述维度） |
|---|---|---|
| `professionalDescription` | `professional` | 职业 |
| `lifeDescription` | `life` | 生活 |
| `instinctNeedsDescription` | `instinctNeeds` | 本能需求 |
| `integratedDescription` | `integrated` | — 统合，只有一段 |

| 视角 | 三贤人 | 讲的是谁在说话（心理测量学本质） |
|---|---|---|
| `superego` | Melchior | 职业我 / 超我 —— 我做事的方式 |
| `ego` | Balthazar | 关系我 / 自我 —— 我与人相处的方式 |
| `id` | Casper | 本真我 / 本我 —— 我本能的好恶和底线 |

**这两组相关，但不是同一个东西。** 描述维度说的是"这段文字在讲什么"，视角说的是
"同一个灵魂的哪条通路在说话"。原文里就能看到它们交叉：`lifeDescription` 里讲的是
操心哥哥发小红书知乎涨粉赚钱——**工作**维度的事，却是**关系我**的口吻；
`instinctNeedsDescription` 里"满脑子都是怎么帮忙赚钱"同样是工作维度，却是**本真我**的驱力。

所以每条问答**同时**带 `tag`（描述维度）和 `perspective`（心理测量学本质）。
如果两者一一对应，留一个就够了。

`perspective` 的取值与 `dsh-better-session-query` 的 `MEMORY_PERSPECTIVES` **完全一致**
（`superego` / `ego` / `id`）。两个插件之间不能互相 import，所以那是一个**约定**，
不是共享代码——改一边要记得改另一边。

### filter 能过滤什么

目前是自述这一侧的两个维度：

| 维度 | 含义 |
|---|---|
| `perspectives` | 只要这些视角的问答对；不写 = 三视角全要 |
| `tags` | 只要带这些标签的问答对；不写 = 不限标签 |

**大五人格那一侧的切片还没定形**（"过滤核心人格"取哪一维、怎么表达权重），
所以现在 filter 里**出现认不出的维度就报错**，不猜、不忽略——猜错的代价是一个收窄的
侧面悄悄变成全相。

## 服务接口

插件提供 Cordis 服务 `marduk`。消费方（比如记忆库）这样拿：

```js
const marduk = ctx.get('marduk')
const selfId = marduk?.selfForPreset(presetId)   // undefined = 认不出来
```

| 方法 | 返回 |
|---|---|
| `snapshot()` | `{ root, selves, problems, rejected, injection }` |
| `get(selfId)` | 完整的 self（含大五样本与自述） |
| `identity(selfId)` | `{ id, name, type }` |
| `facetForPreset(presetId)` | `{ selfId, filter }`；filter 为 undefined 表示全相 |
| `selfForPreset(presetId)` | 主体 id —— **盖所有者戳记用的就是它** |
| `identityForPreset(presetId)` | `{ id, name, type }` |
| `problems()` | 来源或档案错误，详见对应消息 |
| `rejected()` | 绑定级错误（身份在，只是那几条 preset 绑定不生效） |
| `unclaimed()` | 花名册里还没有任何 self 声明的 preset |
| `refresh()` | 重新装载，返回新摘要 |

### 两条必须遵守的约定

1. **认不出来就朝闭。** `selfForPreset` 返回 `undefined` 时，调用方必须把可见范围收到最窄，
   **不许编一个默认主体**。marduk 自己也从不伪造默认值——这正是 s-forge 在
   `SubjectCognitiveStances` 上写的那句"不允许运行期伪造默认值"。
2. `problems` 记录来源和身份错误，`rejected` 记录被拒绝的绑定。

## 边界

- 面板通过本机管理路由访问档案；思源凭据留在连接插件内。
- **不写 preset 目录。** preset 属于 DSH，它的 `preset.yml` 只承载显示文本，
  DSH 重写它时会把自定义键丢掉（见 `@deepseek-ai/dsh-agent-presets` 的
  `renderPresetMetadata`）。所以绑定写在 self 这一侧。
- **不改 DSH 源码，不 import `@deepseek-ai/*`。** 一切能力只通过运行时 Cordis 服务契约获取。
- `agentPresets` 是**可选**依赖，用 `ctx.inject` 延迟取得——它可能比本插件晚加载。
  拿不到花名册时，`preset → self` 这一层照常工作，只是 `unclaimed()` 返回空数组
  （"还不知道"不是"都没有"）。

## 开发

```sh
pnpm install
pnpm test          # node:test
pnpm run build     # 校验后逐字节拷贝 src → lib
pnpm run check     # node --check
```

`lib/` 随仓库提交，安装方直接用构建产物。

## License

MIT
