# Dae-skills

[![dae-studio](https://img.shields.io/badge/dae--studio-v1.5.1-111111.svg?style=flat-square)](dae-studio/VERSION)
[![skills](https://img.shields.io/badge/skills-2-111111.svg?style=flat-square)](#全部技能)

**作者**：Dae.

Dae 的实用技能合集。一个技能一个目录，互不依赖；可以整套装，也可以只拿其中一个。

技能不是提示词模板，而是一套写给 Agent 的做事方法：它规定先做什么、交付什么、什么时候停、什么不能编。装进豆包、Claude Code、Trae、Codex 这类支持 Skills 的 Agent 后，在对话里直接说事就行，不用记命令。

## 全部技能

### 内容生产

| 技能 | 一句话 | 目录 |
|---|---|---|
| **dae-studio** | 给客户定制的专属内容生产系统：选题 → 写稿 → 标题与发布检查 → 复盘，分步交付，带客户长期记忆 | [`dae-studio/`](dae-studio/) |

一个技能，里面是十几条按需启用的短链。**不用记命令**，说人话就行：

| 你说什么 | 它给你什么 | 你不用做什么 |
|---|---|---|
| 我们开始吧 / 第一次用 | 读档案，生成客户配置、称呼和系统名，最多 6 行欢迎语 | 不用填前采表、不用重新介绍自己 |
| 今天拍什么 | 只给 1 个推荐选题 + 为什么是它 | 不用在一堆选题里自己挑 |
| 这条想做，帮我搭结构 | 开头 3 句 + 4 行结构，你点头再往下 | 不用一次拿完整稿再大改 |
| 帮我写这条 60 秒口播 | 可直接念的整稿，附口播提示 | 不用自己想开头 |
| 这稿行不行 / 帮我看下 | 1 句诊断 + 1 处最影响效果的改法 | 不用看十几条批注 |
| 给我标题 | 一个平台的标题 + 封面文字，附选用理由 | 不用一次拿八个平台 |
| 发布前帮我过一遍 | 违规风险逐句标出 + 最小改法 | 不用怕发出去被限流 |
| 这条发了，复盘一下 | 下一条改哪一点 + 观察什么信号 | 不用把数据自己对比一遍 |
| 账号一直没量，帮我看看问题在哪 | 一句结论 + 一件先做的事 + 一个要盯的指标，展开才给六维表 | 不用自己算互动率、藏赞比 |
| 我想做成系列 | 固定什么、换什么、能拍几期、第一期怎么拍 | 不用每周现想 |
| 我想接活 / 怎么变现 | 曝光、需求、成交分开看，给一条能验证的承接路径 | 不用先改账号定位 |
| 我有一堆零散素材 | 先进“任务卡 → 试录 → 打标 → 试做一个重组包”，再批量 | 不用先买设备、先重拍 |
| 拆一下这个对标账号 | 借它哪个机制、换掉什么、用你的哪件事接住 | 不用照抄别人的选题 |
| 上次那事后来怎么样了 | 回读成长记录，接着上次的进度 | 不用重复讲背景 |
| 到哪了 / 上一步 / 展开 / 直接出 / 记住这个 | 五个通用短指令，随时打断或加速 | 不用等它把流程走完 |

支撑这些的是三样东西：

- **客户大脑**：账号档案（只读）、客户配置（重要改动先确认）、成长记录（按日期追加），全在包外 `client/`，升级不动；
- **十项质量红线**：不编、不泛、兑现、生产与质检分开、一主变量、可执行、合规、不施压、重组不失真、对标不挪用；
- **对外口径**：客户侧看不到任何技术标识，被问“你是什么技能”只答系统名。

### 拍摄对标

| 技能 | 一句话 | 目录 |
|---|---|---|
| **nongji-benchmark-matcher** | 农机经销商对标内容匹配器：给地点、车辆状态、人手、设备，直接出能拍的模板、对标直链、BGM 和评论区选题 | [`nongji-benchmark-matcher/`](nongji-benchmark-matcher/) |

## 快速开始

装法分两类：**有 Skills CLI 的宿主一条命令搞定；没有的（豆包、WorkBuddy 等）手动放目录。**

### 一条命令（覆盖 70+ 宿主）

```bash
npx -y skills add Daeeer/Dae-skills -g --all          # 全部技能，装到所有检测到的宿主
npx -y skills add Daeeer/Dae-skills -g -s dae-studio   # 只装这一个
npx -y skills add Daeeer/Dae-skills -l                 # 只看仓库里有哪些技能，不装
```

技能统一落在 `~/.agents/skills/`，再自动链接到各宿主的技能目录。只想装给某一个宿主，用 `-a`：

| 宿主 | 参数 | 宿主 | 参数 |
|---|---|---|---|
| Claude Code | `-a claude-code` | Cursor | `-a cursor` |
| Codex | `-a codex` | Windsurf | `-a windsurf` |
| Cline | `-a cline` | Zed | `-a zed` |
| Trae | `-a trae` | Trae 国内版 | `-a trae-cn` |
| 通义灵码 | `-a lingma` | Qoder | `-a qoder` |
| Qwen Code | `-a qwen-code` | 腾讯 CodeBuddy | `-a codebuddy` |
| Kimi Code CLI | `-a kimi-code-cli` | GitHub Copilot | `-a github-copilot` |
| Gemini CLI | `-a gemini-cli` | Amp / Goose / Devin | `-a amp` / `-a goose` / `-a devin` |
| 通用落点（任何读 `~/.agents/skills` 的宿主） | `-a universal` | 全部 | `-a '*'` |

`-a` 后可用的宿主名很全，包括 aider-desk、antigravity、astrbot、augment、codearts-agent、codestudio、continue、crush、droid、junie、kiro-cli、kode、opencode、openhands、qwen-code、roo、warp、zencoder 等；写错名字时 CLI 会把完整列表打出来。

### 没有 CLI 的宿主（豆包、WorkBuddy 等）

豆包、WorkBuddy、WPS 这类客户端不在 Skills CLI 的列表里，走手动装，效果一样：

1. 下载 [Release](https://github.com/Daeeer/Dae-skills/releases) 里的 zip，或 `git clone` 仓库；
2. 把整个技能目录（含 `SKILL.md`、`references/`、`templates/`、`scripts/`）放进该客户端的技能目录或导入入口——各版本路径不同，以你客户端里显示为准；
3. dae-studio 的 `client/` 另放一个可读写目录，**别塞进技能目录**；
4. 新开一个会话，说“今天拍什么”验证。

手动装的 dae-studio 依然支持版本检查：在技能目录里跑 `node scripts/update.mjs --check`，会报当前版本和是否被识别。

### 只要一个压缩包

到 [Releases](https://github.com/Daeeer/Dae-skills/releases) 下载 `dae-studio-*.zip`，解压后按上面任一方式装。包里不含任何客户资料。

## 用起来是什么样

dae-studio：

```text
你：今天拍什么
它：只给 1 个推荐选题，说清为什么是它，停在这里等你点头
```

```text
你：这条稿子帮我看下
它：只给 1 句诊断 + 1 处最影响效果的改法；你说改，它才改
```

nongji：

```text
你：在展厅大院，一台车静止，我一个人，只有手机，今天有交车
它：3–7 张卡片，每张含能直接抄的标题、对标视频直链、实时互动数据、拍摄顺序、BGM
```

## 装 dae-studio 前要知道的两件事

1. **客户资料放包外**。`client/` 放客户自己的项目目录，或 `~/.dae/client/`；一套安装服务多个客户时用 `~/.dae/<客户标识>/client/`。`SKILL.md` 会自动按这个顺序找。
2. **升级不冲配置**。拉新版只替换框架文件，客户改过的文件并列 `.new`，旧内容进备份，客户数据一个字节都不动。

从老版本（`content-production-system`，客户资料在包内）迁过来，用新包里的脚本：

```bash
node scripts/update.mjs           # 预览，不动文件
node scripts/update.mjs --apply   # 确认后执行
```

客户数据会先复制、逐字节核对，通过后才搬原件；旧目录整体进 `~/.dae/.backup/`，不是删除。详见 [`dae-studio/README.md`](dae-studio/README.md)。

## 更新

```bash
cd Dae-skills && git pull                            # git 装的
npx -y skills add Daeeer/Dae-skills -g -s dae-studio  # npx 装的，重装一次即可
```

npx 装在 `~/.agents/skills/dae-studio`，更新脚本会自动找到这个位置：下载新包后在新包目录跑 `node scripts/update.mjs`，它先报“已安装 v旧 → 覆盖 N 个文件”，确认再加 `--apply`。

两种方式都只换框架文件。`client/` 在包外，客户配置不会被动到——这也是 dae-studio 敢做公开仓库的原因。

dae-studio 也可以直接问 Agent“有没有新版本”，它会读 `dae-studio/manifest.json` 和远端比对：

```bash
node scripts/update.mjs --check --remote
```

每个技能的改动记在自己的 `CHANGELOG.md` 里：

- [dae-studio 更新记录](dae-studio/CHANGELOG.md)

## 仓库约定

```
Dae-skills/
├── README.md                     ← 本文件：技能清单与安装方式
├── nongji-benchmark-matcher/     ← 每个技能一个目录
│   └── ...
└── dae-studio/
    ├── SKILL.md                  ← 入口
    ├── VERSION                   ← 版本号，与 SKILL.md 的 dae-version 一致
    ├── manifest.json             ← 每个框架文件的 sha256 与归属
    ├── CHANGELOG.md
    ├── scripts/                  ← 生成清单、检查、更新
    ├── references/  templates/  evals/
```

- 技能目录名即技能名，仓库里不出现客户姓名、客户资料；
- `dae-studio` 这类需要长期记忆的技能，客户数据一律在包外，仓库只放框架；
- 发版前跑一遍自检，版本号不一致或清单不一致都发不出去：

```bash
cd dae-studio
node scripts/check-version.mjs --apply    # 版本号：以 VERSION 为准，回写 SKILL.md / manifest.json / README 徽章
node scripts/build-manifest.mjs --check   # 清单：文件哈希与归属
```

`VERSION` 是唯一真源，其余位置都由上面这条命令对齐；`CHANGELOG.md` 顶部条目需人工补写，脚本只检查。要整体升版本，用 `node scripts/check-version.mjs --set 1.6.0`。

## 反馈

用着不对、想要新能力，直接开 [Issue](https://github.com/Daeeer/Dae-skills/issues)，写上你的场景和期望结果。

## 许可

- 各技能目录下的说明优先，例如 [`dae-studio/NOTICE.md`](dae-studio/NOTICE.md)。
- nongji-benchmark-matcher 按该技能目录内的说明使用（CC BY-NC 4.0：个人学习免费，公开发布请注明来源，商用需单独授权）。
- dae-studio 的授权按交付约定执行；客户可在自己的业务里使用。想对外再分发、打包销售或做成课程，先联系作者确认。
- 技能里的方法可以拆开单独用，注明来自 Dae-skills 即可。
