# Kiro Language Pack — 简体中文 / 繁體中文 / 日本語 / 한국어

<p align="center">
  <img src="../../media/icon.png" width="96" height="96" alt="Kiro Language Pack" />
</p>
<p align="center">
  <a href="https://open-vsx.org/extension/polang233/kiro-language-pack"><img alt="Open VSX 下载量" src="https://img.shields.io/open-vsx/dt/polang233/kiro-language-pack?label=Open%20VSX&color=C160EF" /></a>
  <a href="https://www.npmjs.com/package/@polang233/kiro-language-pack"><img alt="npm 下载量" src="https://img.shields.io/npm/dt/%40polang233%2Fkiro-language-pack?logo=npm&logoColor=white&label=npm&color=CB3837" /></a>
  <a href="https://github.com/polang233/kiro-language-pack/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/polang233/kiro-language-pack?logo=github&label=stars&color=181717" /></a>
  <a href="https://github.com/polang233/kiro-language-pack/releases/latest"><img alt="当前版本" src="https://img.shields.io/github/v/release/polang233/kiro-language-pack?label=version&color=1f6feb" /></a>
</p>

**Kiro 的多语言工具包（汉化 / 中文翻译）。** 支持简体中文、繁體中文、日本語和 한국어。

安装本插件，可以把编辑器、会话列表、设置、聚焦智能体、规格与指引翻成中文。聊天面板、钩子和能力编辑器、账户与用量弹窗的部分文案需要运行下方的一键安装命令。

## 译文示例

| English | 简体中文 | 繁體中文 | 日本語 | 한국어 |
| --- | --- | --- | --- | --- |
| New Session | 新建会话 | 新建會話 | 新しいセッション | 새 세션 |
| Artifacts | 产物 | 產物 | 成果物 | 결과물 |
| Select Model | 选择模型 | 選擇模型 | モデルを選択 | 모델 선택 |
| Default | 默认 | 預設 | 既定 | 기본값 |
| Quick Spec | 快速规格 | 快速規格 | クイック仕様 | 빠른 사양 |
| Give Feedback | 提供反馈 | 提供意見 | フィードバックを送信 | 피드백 보내기 |

模型菜单、输入框和状态栏的部分译文需要下方的命令行安装器。

## 安装

1. 先移除为同一语言提供工作台译文的其他扩展。
2. 扩展里搜索 **Kiro Language Pack**、**汉化** 或 **中文语言包**，安装。
3. 命令面板 → **Language Pack: Select Display Language** → 选 **中文（简体）**、**中文（繁體）**、**日本語** 或 **한국어** → **完全退出 Kiro 再打开**。

换语言不用重装，改 `kiroLanguagePack.language`（`auto` / `zh-cn` / `zh-tw` / `ja` / `ko` / `en`）后同样要重启。选 `en` 回到英文。

当前翻译对应 Kiro **1.7.76**，此前适配过 1.7.61、1.4.154、1.4.62、1.4.26、1.4.0、1.1.70、1.1.14、1.0.437、1.0.395、1.0.309、1.0.242、1.0.228。更新的版本里，新增界面会先显示英文。

界面语言和 AI 回复语言无关。想让模型说中文，用 `.kiro/steering/language.md` 这类指引文件。

## 一键安装

完全退出 Kiro，在终端运行：

```bash
npx @polang233/kiro-language-pack@latest
```

推荐 Node.js 22+，最低 18.17。日语、韩语系统自动匹配，系统语言为 TW/HK/MO 或 zh-Hant 时默认繁体，其他默认简体。追加 `--locale=zh-cn` 、`--locale=zh-tw`、`--locale=ja` 或 `--locale=ko` 可手动切换。安装后重新打开 Kiro，应用更新后重跑命令。[更多命令](https://github.com/polang233/kiro-language-pack#readme)。

命令行安装会备份并修改本地程序文件。使用补丁后切换语言需重新运行对应的命令。可用 `preview` 预览、`restore` 恢复程序文件。

## 实机效果与喜鹊安装

![Windows Kiro 1.7.61 简体中文实机图，已安装扩展和内嵌界面补丁](https://raw.githubusercontent.com/polang233/kiro-language-pack/main/docs/images/kiro-1761-models.jpg)

[查看新建会话与内置智能体](https://github.com/polang233/kiro-language-pack/blob/main/docs/images/kiro-1761-chat.jpg) · Windows Kiro 1.7.61，语言包 1.4.0，已应用可选补丁。

使用喜鹊（Magpie）的用户可以在插件页添加 `github:polang233/kiro-language-pack`，从侧栏打开[Kiro 中文](https://github.com/polang233/kiro-language-pack/tree/main/integrations/magpie)，选择语言并预览。确认版本、路径和文件清单后，完全退出 Kiro 再应用。喜鹊插件 1.4.1 支持 1.7.76 和 1.7.61，其他版本请先查看兼容说明。

## 日本語・한국어

コマンド パレットで **Language Pack: Select Display Language** を実行し、日本語を選択して Kiro を再起動します。追加パッチには `--locale=ja` を指定してください。

명령 팔레트에서 **Language Pack: Select Display Language**를 실행하고 한국어를 선택한 후 Kiro를 다시 시작하세요. 추가 패치는 `--locale=ko`를 사용합니다.

部分译文使用本地机器翻译辅助生成。欢迎[反馈漏翻和术语建议](https://github.com/polang233/kiro-language-pack/issues)。

## 隐私 / Privacy

扩展在你选择语言后更新 `argv.json` 的 `locale`，不收集对话内容。可选命令行安装器还会备份并修改本地程序文件。

## 许可 / License

MIT. 工作台译文来自 MIT 许可的 [microsoft/vscode-loc](https://github.com/microsoft/vscode-loc)。

社区项目，与 AWS、Microsoft 无隶属关系。

文档: [简体中文](https://github.com/polang233/kiro-language-pack#readme) · [English](https://github.com/polang233/kiro-language-pack/blob/main/README.en.md)
