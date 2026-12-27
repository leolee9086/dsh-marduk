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

## 安装

在 DSH 的插件管理中安装并启用 `dsh-marduk` bundle（私有仓库需要访问权限）。用 CLI 安装到桌面版时，`dsh plugin --profile desktop add <来源>` 负责安装包，再在插件管理中启用该 bundle。默认档案根目录为 `<DSH_HOME>/.selves`。

## 从界面绑定人格

1. 在思源默认核心给一篇普通文档加文档标签 `agent-persona`，直接写正文；也可用其他已接入的提供者。
2. 打开「人格预设」的「预设默认人格」，选择预设、来源与版本策略，预览已发布正文后点「确认绑定」。当前跟随预设的会话在下轮直接替换预设人格。再点「调整版本」可切换跟随或冻结。
3. 在「发布策略」设置间隔及上下限。默认只使用手动确认的绑定。开启附加的自动绑定后，档案和来源声明的预设也能生效；同一预设仍以手动选择为准。

Marduk 将绑定键和发布策略保存在 `<root>/.marduk-settings.json`。撤回来源时停用相应描述，面板保留可解除的关联；恢复同一条目后继续使用。

## self 放哪儿

```
<root>/<selfId>/self.yaml
```

`root` 默认是 `<DSH_HOME>/.selves`，与 `.agent-presets/` 平级——因为它是另一个维度。
目录名必须和 `subject.id` 一致。

## 会话选择和版本策略是两件事

在新会话输入框上方右侧或已有会话标题栏的人形图标打开「会话人格」。已选工作区的空白会话可在第一条消息前保存。

- **跟随来源**（默认）：固定来源 ID，按发布策略接收新版本。切换 Agent Preset 仍使用这个来源。
- **冻结版本**：保存已预览正文，直到主动恢复跟随。手写或修改预览后保存为独立正文。旧版仅存标题的快照仍为独立正文，重新选择一次来源即可跟随。
- **使用预设原文**：跳过 Marduk 的预设默认人格。**恢复跟随预设**则清除会话选择，使用当前预设绑定。
- 优先级：会话明确选择 → 手动绑定的默认人格 → 启用的声明式绑定 → 原始人格。插件只在一个组装入口替换人格，避免重复追加。
- 临时离线、读取失败或格式错误时沿用上次成功发布的正文。成功扫描确认撤回时停用，重新出现同一来源后恢复。撤回与主动冻结是两种不同语义。

- 从下一轮组装开始生效。按 Session ID 保存在 `<root>/.marduk-overrides.json`（明文；请保护和发布记录所在目录）。会话归档后仍保留记录，需删除时先恢复跟随预设。
- 只替换宿主的 `deployment:persona-prefix`、`deployment:persona-suffix` 和 Marduk 人格段。保留其它系统段、上下文、工具和主体身份。子代理和侧会话跳过覆盖；回退产生的新会话使用自己的 ID。
- 独立于预设自动注入开关。`complete: true` 会锁定整个系统提示，宿主忽略中间件变换，面板在首次组装后提示这一限制。

## 人格来源接口

Marduk 负责制式解释、身份与视角、预设发布及会话覆盖。来源插件负责发现、解析存储载体、授权、读写、冲突检查和刷新通知。

```js
ctx.inject(["marduk"], scope => {
  scope.effect(() => scope.get("marduk").registerPersonaProvider({
    id: "handbook",
    formats: { read: ["text", "markdown"] },
    list: () => [{ id: "editor", name: "编辑", format: "text", presets: ["my-preset"] }],
    async read(id, signal) { return { revision: "1", content: "我擅长简洁写作。" }; },
  }));
});
```

- 以 `(provider.id, item.id)` 标识来源条目。`formats.read` 声明支持的任意非空子集；`formats.write` 可省略，或取 read 子集，同时实现 `write(id, { format, revision, content }, signal)` 并返回写后读回的 `{ content, revision }`。条目可以声明 `writable: false`。`subscribe(invalidate)` 返回解绑函数，注册函数也返回卸载函数。
- `text` 和 `markdown` 直接返回字符串，`presets` 是生效的绑定。正文优先于同预设的结构化自述，主体仍由 Self 身份索引决定。来源可以只用于手动选择。
- `DSH-SELF-v1` 返回反序列化后的对象。描述符的 `selfId` 必须吻合，`presets` 为档案可声明的预设白名单。按视角、标签共同过滤问答，统合描述共享。本地 `local` 内置提供者保留现有目录和编辑器。
- 通过 `snapshot().providers`、`snapshot().personas` 获取能力与目录。`persona(key)` 取最终文本，`sessionPersona(id)` 读覆盖状态，`setSessionPersona(id, { text })` 设置，传 `null` 清除。

## 预设注入与缓存

发布策略由面板设置：默认间隔 3600 秒，变化下限 1 字，上限 512 字。

- 首次加载即建立基准。比较已发布和候选提示，去掉公共首尾，取剩余较长一段的 Unicode 码点数；分散修改包含中间未动文字。小于下限累计，超过上限待确认，区间内达到间隔后下轮生效。面板可预览并手动提前发布；同一轮共享 signal 时不更换版本。
- 同一来源的完整正文按 Provider 与条目 ID 共享发布时钟，带过滤条件的侧面仍独立。会话专用来源也可在「人格预设」确认发布。`<root>/.marduk-published.json` 保存已发布文本、时间和撤回标记。离线重启沿用已发布版本；候选文本仍须满足发布条件。记录只用于人格描述，主体归属保持独立。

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
  `renderPresetMetadata`）。所以主体绑定保存在档案内，描述选择保存在 Marduk 的设置里。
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
