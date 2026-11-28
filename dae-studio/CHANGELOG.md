# 更新记录

格式按 Keep a Changelog，版本号按语义化：`主.次.修`。
- 主版本：改动交付格式、目录结构或客户配置字段，升级前必须先看变更说明；
- 次版本：新增能力或方法，不影响已有配置；
- 修版本：措辞、错字、检查项微调。

## [1.0.4] · 2026-11-28

修版本。适配 `npx skills add` 的安装方式，不改交付格式和配置字段。

### 修复

- 更新脚本补上 `~/.agents/skills/dae-studio`（`npx skills add` 的通用落点）和 `~/.agents/skills/content-production-system` 两处探测。原先把用 npx 装的技能当成“未安装”，会往 `~/.dae/install/` 再装一份，出现两个入口。

### 验证

- `npx -y skills add Daeeer/Dae-skills -l` 能列出 2 个技能；
- `npx -y skills add Daeeer/Dae-skills -g --all` 两个技能都装好，`SKILL.md`、`VERSION`、`manifest.json`、`scripts/` 完整；
- 装完在技能目录里跑 `node scripts/build-manifest.mjs --check` 通过，`node scripts/update.mjs --check` 能认出这个安装位置。

## [1.0.3] · 2026-11-28

首个对外发布版。开发期间内部迭代过 1.0.0～1.0.2（结构分离 → 更新脚本 → 迁移演练与文档），未单独对外发布，内容合并在此版本。仓库：`https://github.com/Daeeer/Dae-skills` 下的 `dae-studio/`。

### 新增

- **主生产链**：选题 → 写稿 → 标题与发布检查 → 复盘；另有诊断修改、系列、变现、素材库、对标拆解等按需短链。
- **四段式交付**：进度 / 最小成品 / 你只要做一件事 / 下一步直接回我；配“到哪了、上一步、展开、直接出、记住这个”五个通用短指令。
- **客户大脑**：账号档案（只读）、客户配置（重要改动先确认）、成长记录（按日期追加）。
- **素材库生产模式**：默认关闭，按“任务卡 → 试录 → 转写打标 → 试重组 → 批量”设阶段门；片段库与参考拆解按需创建。
- **十项质量红线**：不编、不泛、兑现、生产与质检分开、一主变量、可执行、合规、不施压、重组不失真、对标不挪用。
- **对外口径**：技术标识不出现在客户侧，被问“你是哪个技能”只答系统名。
- **验收用例与评分**：`evals/cases.md`、`evals/rubric.md`。
- `scripts/update.mjs`：一条命令完成“老客户迁移 + 版本更新”。默认预览，`--apply` 才落盘；客户数据先复制再核对、通过后才搬原件，旧目录退役到备份而非删除，客户改过的文件并列 `.new`；`--check --remote` 可对比 GitHub 上的最新版本。
- `scripts/legacy.json`：旧版 `content-production-system` 的文件指纹，用来判断旧目录里的文件是官方原样还是客户改过。
- 更新流程文档：`SKILL.md` 第十节（客户说“更新一下”时怎么走）+ `README.md` 的“老客户怎么升”。

### 变更

- **客户数据移出安装包**：`client/` 改放宿主项目目录或 `~/.dae/`，按顺序自动定位；框架更新不再接触客户资料。
- 版本事实来源固定为两处：frontmatter `dae-version` 与 `VERSION`，必须一致。
- 新增 `manifest.json`：记录每个框架文件的 sha256 与归属（`framework` / `user-editable`），作为判断“客户是否改过某个文件”的依据。
- 新增 `scripts/build-manifest.mjs`：生成与校验清单；包里出现 `client/`、`.zip`、`.backup/` 或 `output/` 时直接报错；带 `.new` 的客户版本只提示“待合并”，不算失败。
- 老版本（`content-production-system`，客户资料在包内）可一条命令迁移：客户数据搬到包外并逐字节核对，旧目录整体进备份，之后只有一个入口，不再出现两个技能抢同一件事。

### 已知限制

- 尚未用真实客户档案做全量模型实测；`evals/` 里的用例是标准，不等于已通过。
- 换宿主、换模型后的文风与判断力会有差异，关键交付建议人工过目。
- 更新只比对清单、不自动下载合并；跨大版本仍需看变更说明后手动确认。
- 远端版本检查（`--check --remote`）依赖网络可达；仓库里还没有本技能时返回 404 属正常。

### 升级备注

- 从旧版升级：在新包目录执行 `node scripts/update.mjs` 预览，确认后加 `--apply`。
- 客户数据落点：`~/.dae/client/`（单客户）或 `~/.dae/<客户标识>/client/`（多客户），可用 `--client-dir` 指定。
- 回滚：把 `~/.dae/.backup/skill-<版本>-<日期>/legacy-content-production-system/` 整个移回 skills 目录即可。
