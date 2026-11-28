# Dae-skills

[![dae-studio](https://img.shields.io/badge/dae--studio-v1.0.3-111111.svg?style=flat-square)](dae-studio/VERSION)
[![skills](https://img.shields.io/badge/skills-2-111111.svg?style=flat-square)](#全部技能)

**作者**：Dae.

Dae 的实用技能合集。一个技能一个目录，互不依赖；可以整套装，也可以只拿其中一个。

技能不是提示词模板，而是一套写给 Agent 的做事方法：它规定先做什么、交付什么、什么时候停、什么不能编。装进豆包、Claude Code、Trae、Codex 这类支持 Skills 的 Agent 后，在对话里直接说事就行，不用记命令。

## 全部技能

### 内容生产

| 技能 | 一句话 | 目录 |
|---|---|---|
| **dae-studio** | 给客户定制的专属内容生产系统：选题 → 写稿 → 标题与发布检查 → 复盘，分步交付，带客户长期记忆 | [`dae-studio/`](dae-studio/) |

dae-studio 的几个特点：

- 每次只走一步，每步只交一个能用的东西，用户确认了再往下；
- 客户档案、客户配置、成长记录放在**包外**的 `client/`，升级框架不会碰客户资料；
- 客户改过的模板不会被覆盖，新版本并列 `.new` 等客户合并；
- 十项质量红线：不编、不泛、兑现、可执行、合规、不施压等；
- 客户侧看不到任何技术标识，被问“你是什么技能”只答系统名。

### 拍摄对标

| 技能 | 一句话 | 目录 |
|---|---|---|
| **nongji-benchmark-matcher** | 农机经销商对标内容匹配器：给地点、车辆状态、人手、设备，直接出能拍的模板、对标直链、BGM 和评论区选题 | [`nongji-benchmark-matcher/`](nongji-benchmark-matcher/) |

## 快速开始

三种装法，选一种即可。

**1）有 Skills 目录的 Agent（Claude Code、Trae 等）**

```bash
git clone https://github.com/Daeeer/Dae-skills.git
cp -r Dae-skills/dae-studio ~/.claude/skills/dae-studio
```

把 `dae-studio` 换成你要装的技能目录名。装完新开一个会话，直接说“今天拍什么”或“写条稿子”。

**2）豆包等支持知识库 / 文件的宿主**

把技能目录整体上传为技能或知识库，`SKILL.md` 设为指令。dae-studio 的 `client/` 要单独放一个可读写目录，别塞进技能包里。

**3）只要一个压缩包**

到 [Releases](https://github.com/Daeeer/Dae-skills/releases) 下载 `dae-studio.zip`，解压后按上面任一方式装。包里不含任何客户资料。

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
cd Dae-skills && git pull
```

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
- 发版前跑一次自检，清单不一致就发不出去：

```bash
cd dae-studio && node scripts/build-manifest.mjs --check
```

## 反馈

用着不对、想要新能力，直接开 [Issue](https://github.com/Daeeer/Dae-skills/issues)，写上你的场景和期望结果。

## 许可

- 各技能目录下的说明优先，例如 [`dae-studio/NOTICE.md`](dae-studio/NOTICE.md)。
- nongji-benchmark-matcher 按该技能目录内的说明使用（CC BY-NC 4.0：个人学习免费，公开发布请注明来源，商用需单独授权）。
- dae-studio 的授权按交付约定执行；客户可在自己的业务里使用。想对外再分发、打包销售或做成课程，先联系作者确认。
- 技能里的方法可以拆开单独用，注明来自 Dae-skills 即可。
