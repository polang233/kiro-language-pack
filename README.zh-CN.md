# Kiro Language Pack

Kiro IDE 语言包，支持简体中文、繁體中文、日本語和 한국어，覆盖编辑器、会话、设置、规格与指引界面。

[English](https://github.com/polang233/kiro-language-pack/blob/main/README.en.md)

<p align="center">
  <img src="https://raw.githubusercontent.com/polang233/kiro-language-pack/main/media/icon.png" width="96" height="96" alt="Kiro Language Pack 图标" />
</p>
<p align="center">
  <a href="https://open-vsx.org/extension/polang233/kiro-language-pack"><img alt="Open VSX 下载量" src="https://img.shields.io/open-vsx/dt/polang233/kiro-language-pack?label=Open%20VSX&color=C160EF" /></a>
  <a href="https://www.npmjs.com/package/@polang233/kiro-language-pack"><img alt="npm 下载量" src="https://img.shields.io/npm/dt/%40polang233%2Fkiro-language-pack?logo=npm&logoColor=white&label=npm&color=CB3837" /></a>
  <a href="https://github.com/polang233/kiro-language-pack/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/polang233/kiro-language-pack?logo=github&label=stars&color=181717" /></a>
  <a href="https://github.com/polang233/kiro-language-pack/releases/latest"><img alt="当前版本" src="https://img.shields.io/github/v/release/polang233/kiro-language-pack?label=version&color=1f6feb" /></a>
</p>

在 Kiro 扩展中搜索 **Kiro Language Pack**，认准作者 **polang233**。要翻译聊天输入框、模型选项和沙盒状态等内嵌界面，可以继续使用下方的命令行安装器。

| English | 简体中文 | 繁體中文 | 日本語 | 한국어 |
| --- | --- | --- | --- | --- |
| New Session | 新建会话 | 新建會話 | 新しいセッション | 새 세션 |
| Artifacts | 产物 | 產物 | 成果物 | 결과물 |
| Select Model | 选择模型 | 選擇模型 | モデルを選択 | 모델 선택 |
| Default | 默认 | 預設 | 既定 | 기본값 |
| Quick Spec | 快速规格 | 快速規格 | クイック仕様 | 빠른 사양 |
| Give Feedback | 提供反馈 | 提供意見 | フィードバックを送信 | 피드백 보내기 |

模型名称和用量数值保持原样。比如 `Experimental preview of DeepSeek V3.2` 会显示为「DeepSeek V3.2 实验预览版」，`0.25x Credit` 显示为「0.25 倍额度」。

## 实机效果与喜鹊安装

![Windows Kiro 1.7.61 简体中文实机图，已安装扩展和内嵌界面补丁](https://raw.githubusercontent.com/polang233/kiro-language-pack/main/docs/images/kiro-1761-models.jpg)

[查看新建会话与内置智能体](https://github.com/polang233/kiro-language-pack/blob/main/docs/images/kiro-1761-chat.jpg) · Windows Kiro 1.7.61，语言包 1.4.0，已应用可选补丁。

使用喜鹊（Magpie）的用户可以在插件页添加 `github:polang233/kiro-language-pack`，从侧栏打开[Kiro 中文](https://github.com/polang233/kiro-language-pack/tree/main/integrations/magpie)，选择语言并预览。确认版本、路径和文件清单后，完全退出 Kiro 再应用。喜鹊插件 1.4.1 支持 1.7.76 和 1.7.61，其他版本请先查看兼容说明。

## 选择安装方式

- **只装扩展**可以翻译菜单、会话列表、设置、规格和指引等界面。安装步骤见下方「扩展安装」。
- **命令行安装**包含扩展，并修改本地程序文件，进一步翻译聊天、钩子、记忆、代码审查和工作流等界面。先用 `preview` 查看路径和改动。额外翻译按脚本内容校验，文件不匹配时可能保留英文。
- 使用过补丁后，改语言请重新运行对应的安装命令。只切换扩展语言不会改变补丁。使用 `restore` 还原程序文件后，可在编辑器中另行切换语言或卸载扩展。

## 命令行安装

推荐 Node.js 22+，最低 18.17。先完全退出 Kiro。

```bash
npx @polang233/kiro-language-pack@latest
```

默认执行 `install`，安装语言包并翻译程序内的文案。包内自带本版本 VSIX，无需下载源码或构建。手动切换语言，或指定安装目录：

```bash
npx @polang233/kiro-language-pack@latest --locale=zh-cn
npx @polang233/kiro-language-pack@latest --locale=zh-tw
npx @polang233/kiro-language-pack@latest --locale=ja
npx @polang233/kiro-language-pack@latest --locale=ko
npx @polang233/kiro-language-pack@latest --dir="安装目录"
```

| 子命令 | 用途 |
| --- | --- |
| `preview` | 预览改动 |
| `status` | 查看状态 |
| `restore` | 只恢复程序文件 |

日语和韩语系统分别自动选 `ja` 和 `ko`，TW/HK/MO 或 zh-Hant 选 `zh-tw`，其他选 `zh-cn`。可用 `--locale` 指定。`--dir` 指向含 `resources/app` 的安装目录，macOS 为 `Kiro.app/Contents`。

安装后重新打开 Kiro；应用更新后重跑安装命令。扩展和显示语言可在应用内切换，`restore` 不会卸载扩展或重置显示语言。

安装成功后默认保留当前版本和最近两个版本的备份，可用 `--keep-backups=N` 调整总数。未完成的恢复记录会额外保留。`status` 会检查应用进程；恢复时若只有旧版本记录，会提示确认原安装目录。

可在仓库内联调源码入口，准备步骤见 [npm 维护说明](https://github.com/polang233/kiro-language-pack/blob/main/docs/npm.md)：

```bash
node bin/cli.mjs preview --locale=zh-tw
```

## 扩展安装

1. 先移除为同一语言提供编辑器翻译的其他语言包，避免冲突。
2. 在扩展中搜索 **Kiro Language Pack** 或 **汉化**，也可从 [GitHub Releases](https://github.com/polang233/kiro-language-pack/releases) 下载 VSIX，通过 **Extensions: Install from VSIX…** 安装。
3. 命令面板运行 **Language Pack: Select Display Language**，选择简体中文、繁體中文、日本語或 한국어，完全退出 Kiro 后重新打开。

扩展 id 保持 `polang233.kiro-language-pack`。也可用设置 `kiroLanguagePack.language` 选择 `auto`、`zh-cn`、`zh-tw`、`ja`、`ko` 或 `en`，切换后重启。仅安装扩展时，部分写死在程序里的英文需要命令行安装才能翻译。

部分译文使用本地机器翻译辅助生成，欢迎通过 Issue 提供截图、操作路径和建议译法。当前译文对应 Kiro **1.7.76**（Code OSS 1.145.0）。新增或未覆盖的文案会显示英文。界面语言不影响 AI 回复语言，可通过 `.kiro/steering/language.md` 指定回复语言。

## 开发与许可

[维护与源码测试](https://github.com/polang233/kiro-language-pack/blob/main/docs/npm.md) · [发布](https://github.com/polang233/kiro-language-pack/blob/main/docs/publishing.zh-CN.md) · [架构](https://github.com/polang233/kiro-language-pack/blob/main/docs/architecture.zh-CN.md) · [贡献](https://github.com/polang233/kiro-language-pack/blob/main/CONTRIBUTING.md)

MIT。工作台译文来自 [microsoft/vscode-loc](https://github.com/microsoft/vscode-loc)，见 [NOTICE](https://github.com/polang233/kiro-language-pack/blob/main/NOTICE)。社区项目，与 AWS、Microsoft 无隶属关系。
