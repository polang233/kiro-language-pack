# Changelog

## [1.4.1] - Unreleased

- 适配 Kiro 1.7.76，更新四种语言的公告页、工作流设置及自动压缩阈值说明。
- 补充会话间消息、投递状态、代码审查和 MCP 工具提示，并保留 1.7.61 的脚本索引。

## [1.4.0] - 2026-12-19

- 补充模型选择、输入提示、内置智能体名称、沙盒状态和用量更新时间的翻译。保留模型名称和原始倍率。
- 适配 Kiro 1.7.61（Code OSS 1.145.0），更新简体与繁体中文。
- 新增日语和韩语，支持系统语言识别、命令行指定和扩展内切换。
- 增加聊天、权限提示、规格审阅、钩子、工作流、记忆和代码审查等内嵌界面翻译。按文件摘要和界面文本位置校验后再写入。

## [1.3.0] - 2026-11-18

- 安装成功后按版本保留备份，默认保留当前版本与最近两个版本，支持 `--keep-backups=N`。
- 改进安装与恢复的写入锁，检测并处理已被复用的进程编号。
- 识别应用更新后残留的旧补丁，恢复时继续处理有可靠备份的文件，并提示未完成的部分。
- 确认目标应用正在运行时暂停安装或恢复，退出应用后可重试。

All notable changes to this project are documented here.
This project follows [Semantic Versioning](https://semver.org/).

The version number tracks the language pack itself, not the Kiro release it targets. The
verified Kiro versions are listed in `config.json` under `target.verifiedKiroVersions`.
Aligning with a new Kiro IDE build is a patch bump.

## [1.2.3] - 2026-11-13

- 适配 Kiro 1.4.154，补齐会话中心、项目管理、云端会话和信任提示的 149 条简繁体译文。
- 补齐“代我批准”命令、组织 MCP 设置提示及“记忆设置”入口，更新“关于”窗口的 Kiro Agent 版本信息。
- 统一 README 与扩展商店页面的展示及安装说明。

## [1.2.2] - 2026-10-29

- Verify Kiro 1.4.62 and update two telemetry descriptions to reflect client-side usage data sent to AWS.
- Add 25 Simplified and Traditional Chinese inline manifest translations covering workflows, recipes, memories, Markdown review, artifacts, feedback, command timeouts and workspace permissions.
- Translate the revised autonomy tooltips while preserving their HTML structure and the difference between automatic edits and accepting or rejecting each change.
- Check inline manifest coverage during local verification, including fields outside package.nls.json, and verify the shipped npm patch dictionaries.

## [1.2.1] - 2026-10-25

- Use a new patch version because Open VSX permanently reserved the previously removed 1.2.0 identity.
- Replace first-publication notices with working npm instructions and document both locale overrides.
- Verify public-registry tarballs and actual npx installs, automatic locale selection, manual switching and restore.
- Enable the authorized GitHub Actions trusted publisher and verify public npx installs on Windows, macOS and Linux after each npm release.

## [1.2.0] - 2026-10-25

- Verify Kiro 1.4.26 and update the workflow message to retain its long-running and additional-credit notice.
- Backfill 14 workbench messages per locale and two TypeScript walkthroughs; Simplified and Traditional Chinese now cover the entire localizable workbench and built-in manifests.
- Archive upgrade baselines and report changed English, module moves and built-in extension source changes.

- Add the npm CLI `@polang233/kiro-language-pack`, with bundled VSIX, automatic system language selection, preview, status and restore commands.
- Make repeated installation, language switching and application upgrades reuse verified originals stored in the user profile.
- Build and test the npm tarball alongside the VSIX on release. Registry publication stays disabled until the npm publisher is configured.

## [1.1.5]

Verified against Kiro **1.4.0** (Code OSS 1.131.0), in addition to **1.1.70**, **1.1.14**, **1.0.437**, **1.0.395**, **1.0.309**, **1.0.242** and **1.0.228**.
`engines.vscode` stays `^1.107.0` so the pack still installs on the older builds.

### Kiro 1.4.0

- Translated 95 new Kiro-authored core strings: memory settings, managed agent settings, What's New, the workflows announcement, and feedback. Recovered the remote-trust prompt onto its new module, including the added connection-type placeholders. `kiro core` coverage is **1449/1449 (100%)** for both `zh-cn` and `zh-tw`; `kiro.kiroAgent` is **83/83 (100%)**.
- Translated 3 new `kiro.kiroAgent` commands: user sandbox config and finding available powers.
- Keys 1.4.0 removed are left in place: the build filters them out.

## [1.1.4]

Verified against Kiro **1.1.70** (Code OSS 1.131.0), in addition to **1.1.14**, **1.0.437**, **1.0.395**, **1.0.309**, **1.0.242** and **1.0.228**.
`engines.vscode` stays `^1.107.0` so the pack still installs on the older builds.

### Kiro 1.1.70

- Translated 60 new Kiro-authored core strings: the workflow activity pane, session overview, and the workflows toggle. `kiro core` coverage is **1412/1412 (100%)** for both `zh-cn` and `zh-tw`; `kiro.kiroAgent` is **80/80 (100%)**.
- Keys 1.1.70 removed are left in place: the build filters them out.

### Changed

- The GitHub README is Simplified Chinese. English is in `README.en.md`.

## [1.1.3]

Verified against Kiro **1.1.14** (Code OSS 1.131.0), in addition to **1.0.437**, **1.0.395**, **1.0.309**, **1.0.242** and **1.0.228**.
`engines.vscode` stays `^1.107.0` so the pack still installs on the older builds.

### Kiro 1.1.14

- Translated 658 new Kiro-authored core strings: local web portal / gateway, automations, recipes, agent-host tool cards, sessions chrome, voice input, plan review, and AI customizations. Recovered 59 translations whose module path moved. `kiro core` coverage is **1365/1365 (100%)** for both `zh-cn` and `zh-tw`; `kiro.kiroAgent` is **80/80 (100%)**.
- Updated 6 existing translations whose English source dropped `$(codicon)` markers or switched to `{0}` / `{1}` placeholders.
- Older authored keys 1.1.14 removed or moved are left in place: the build filters them out.

## [1.1.2]

Verified against Kiro **1.0.437** (Code OSS 1.109.5), in addition to **1.0.395**, **1.0.309**, **1.0.242** and **1.0.228**.
`engines.vscode` stays `^1.107.0` so the pack still installs on the older builds.

### Kiro 1.0.437

- Translated the 1 Kiro-authored core string added between 1.0.395 and 1.0.437: the cloud-session compose failure notice. `kiro core` coverage is **1336/1336 (100%)** for both `zh-cn` and `zh-tw`; `kiro.kiroAgent` is **80/80 (100%)**.

## [1.1.1]

Verified against Kiro **1.0.395** (Code OSS 1.109.5), in addition to **1.0.309**, **1.0.242** and **1.0.228**.
`engines.vscode` stays `^1.107.0` so the pack still installs on the older builds.

### Kiro 1.0.395

- Translated the 177 Kiro-authored core strings added between 1.0.309 and 1.0.395: My Tasks, Task Trackers, session search, rail section reorder, experiments, workflows, cloud-config notices, artifacts, and Open VSX publisher-identity warnings. `kiro core` coverage is **1335/1335 (100%)** for both `zh-cn` and `zh-tw`; `kiro.kiroAgent` is **80/80 (100%)**.
- 1 authored key 1.0.395 removed (`kiro.agentConfig.cloudReadOnly`) is left in place: the build filters it out.

## [1.1.0]

Verified against Kiro **1.0.309** (Code OSS 1.109.5), in addition to **1.0.228** and **1.0.242**.
`engines.vscode` stays `^1.107.0` so the pack still installs on the older builds.

### Kiro 1.0.309

- Translated the 315 Kiro-authored core strings (and 1 `kiro.kiroAgent` command) added between 1.0.242 and 1.0.309: session pinning, collapsible sessions rail, attention cards, in-app updates, Cloud Sessions in Agent Focus, the integrated browser, and chat hooks / skills settings. `kiro core` coverage is **1159/1159 (100%)** for both `zh-cn` and `zh-tw`; `kiro.kiroAgent` is **80/80 (100%)**.
- Recovered 29 translations whose module path moved (prompt-header hover → validator, Copilot plan names, Open with Kiro CLI, and a handful of chat chrome strings).
- 183 authored keys 1.0.309 removed outright are left in place: the build filters them out, and they light up again if those views return.

### Changed

- Open VSX listing is live at [polang233/kiro-language-pack](https://open-vsx.org/extension/polang233/kiro-language-pack). README install instructions now send people to search inside Kiro first; GitHub Releases remain a `.vsix` fallback. Version and download badges added.

## [1.0.0]

First public release. Verified against Kiro **1.0.228** (Code OSS 1.107.1) and
**1.0.242** (Code OSS 1.108.2). `engines.vscode` is `^1.107.0` so the pack installs on both.
Later Kiro builds are expected to work in most cases; re-run `npm run check-upgrade` after
upgrading.

### Kiro 1.0.242

- **Recovered ~470 translations the upgrade had taken out of range.** 1.0.242 reorganised the chat
  contrib into `widget/`, `attachments/`, `tools/`, `accessibility/`, `widgetHosts/`, `model/` and
  `actions/` subfolders. Module paths are part of the translation key, so 65 modules stopped
  matching and the build dropped their strings - the chat UI had quietly reverted to English in
  large parts. Fixed by renaming the module ids; no string was retranslated, and all recovered
  strings still match their English source structurally.
- Translated the 75 strings that were genuinely new or newly uncovered, per locale: the Agent
  Settings pane and its config model (steering / MCP / hooks / skills / powers domains, connection
  states, icon badges), the simple-browser element picker overlay, the model picker, Kiro CLI and
  cloud-session entries in the session list, worktree trust messages, and the new session view
  toggles. `kiro core` coverage is back to **979/979 (100%)** for both `zh-cn` and `zh-tw`.
- Translated the 7 new `kiro.kiroAgent` editor context menu commands (Ask Kiro, Fix Grammar /
  Spelling, Write Comments, Write a Docstring, Fix this Code, Optimize this Code, Ask Kiro to Fix).
  `kiro.kiroAgent` coverage is **79/79 (100%)**.
- Added the 6 matching `editorActions.prompts.*` setting descriptions to the optional patcher's
  data - Kiro ships those as inline literals, so no language pack can reach them.
- 39 keys belonging to session-list views 1.0.242 removed outright are left in place: the build
  filters them out, and they light up again if the views return.

### Added

- Simplified Chinese (`zh-cn`) translations for **1404 Code OSS core strings the upstream
  baseline does not cover**: session and project list, Settings panel, Agent Focus
  (聚焦智能体), spec and steering toolbars, supervised diff review, welcome carousel,
  license editor, and chat surfaces Kiro rewrote. Those keys live under the `vscode`
  translation id because Kiro compiled its UI into the Code OSS core.
- Traditional Chinese (`zh-tw`) on the same surface, with vscode-loc zh-hant as the workbench
  baseline and Taiwan-oriented product terms (e.g. 聚焦智慧體).
- Chinese translations for all externalized `kiro.kiroAgent` manifest strings (**79/79**).
- A single self-contained extension that declares every enabled locale; the host picks by
  display language and untranslated keys fall back to English.
- Build pipeline: `detect`, `extract`, `audit`, `gap`, `sync`, `build`, `validate`,
  `coverage`, `package`, `publish`.
- Marker repair for inherited vscode-loc strings whose placeholders or command links no
  longer match the installed Kiro English source.
- Language picker (`kiroLanguagePack.language` + **Language Pack: Select Display Language**)
  that writes only the `locale` field of `argv.json`, plus a conflicting-pack warning.
- Optional install-directory patcher (`npm run patch`) for strings no language pack can
  reach. Unsupported; reverted by Kiro updates; not part of the `.vsix`.
- `npm run patch -- --list`: every Kiro installation found, its version and patch state, plus
  the locales that have patch data.
- The patcher asks which installation and which language to use whenever there is more than one
  option. `--apply` finishes setup after the rewrite: uninstalls conflicting language packs
  (`--keep-official` to skip) and sets `locale` in `argv.json` (`--no-set-locale` to skip).
- Eleven more locales pre-declared in `config.json` for community contributions.
- Optional `companion` build mode (disabled by default): `kiro.kiroAgent` only, coexists
  with the official VS Code language pack but cannot reach core Kiro UI.

### Changed

- Product naming: Agent Focus is **聚焦智能体** / **聚焦智慧體** (not 「智能体聚焦模式」).
- Colloquial zh-cn terminology pass (自动模式, 确认模式, 修 Bug, 指引, 工作区管理, …).
- Published pack is self-contained and **replaces** the official VS Code language pack
  (required to own the `vscode` translation id).
- Store page and search metadata rewritten to be multilingual: `src/marketplace/README.md`
  carries English, Simplified and Traditional Chinese, plus short lines in languages not yet
  covered. `pack.displayName`, `pack.description` and keywords include 中文 / 汉化 / 漢化 / 语言包.
- READMEs, docs index and the patch guides restructured around the two delivery paths
  (extension, extension + patch).

### Fixed

- Settings panel and session list are core NLS modules, not unreachable webviews. The
  genuinely unreachable surfaces remain the chat panel, hook/powers editors, and
  account/usage popup.
- `--no-webview` was documented but had no effect: both `no-webview` and `webview=false`
  spellings now work for every flag. The patch-data toggle is `--no-extension-strings`
  (no longer `--extension=false`), so it is not confused with `--no-extension`.
- The patcher no longer falls back to the first enabled locale when `--locale` is omitted.

[1.1.5]: https://github.com/polang233/kiro-language-pack/releases/tag/v1.1.5
[1.1.4]: https://github.com/polang233/kiro-language-pack/releases/tag/v1.1.4
[1.1.3]: https://github.com/polang233/kiro-language-pack/releases/tag/v1.1.3
[1.1.2]: https://github.com/polang233/kiro-language-pack/releases/tag/v1.1.2
[1.1.1]: https://github.com/polang233/kiro-language-pack/releases/tag/v1.1.1
[1.1.0]: https://github.com/polang233/kiro-language-pack/releases/tag/v1.1.0
[1.0.0]: https://github.com/polang233/kiro-language-pack/releases/tag/v1.0.0
