# Kiro Language Pack

Kiro IDE in Simplified Chinese, Traditional Chinese, Japanese and Korean. Includes editor menus, sessions, settings, specs and steering.

[简体中文](README.md)

<p align="center">
  <img src="https://raw.githubusercontent.com/polang233/kiro-language-pack/main/media/icon.png" width="96" height="96" alt="Kiro Language Pack icon" />
</p>
<p align="center">
  <a href="https://open-vsx.org/extension/polang233/kiro-language-pack"><img alt="Open VSX downloads" src="https://img.shields.io/open-vsx/dt/polang233/kiro-language-pack?label=Open%20VSX&color=C160EF" /></a>
  <a href="https://www.npmjs.com/package/@polang233/kiro-language-pack"><img alt="npm downloads" src="https://img.shields.io/npm/dt/%40polang233%2Fkiro-language-pack?logo=npm&logoColor=white&label=npm&color=CB3837" /></a>
  <a href="https://github.com/polang233/kiro-language-pack/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/polang233/kiro-language-pack?logo=github&label=stars&color=181717" /></a>
  <a href="https://github.com/polang233/kiro-language-pack/releases/latest"><img alt="version" src="https://img.shields.io/github/v/release/polang233/kiro-language-pack?label=version&color=1f6feb" /></a>
</p>

Search for **Kiro Language Pack** by **polang233** in Kiro. The optional CLI patch extends coverage to the chat composer, model picker, and sandbox status. Model IDs and numeric rates stay unchanged.

| English | 简体中文 | 繁體中文 | 日本語 | 한국어 |
| --- | --- | --- | --- | --- |
| New Session | 新建会话 | 新建會話 | 新しいセッション | 새 세션 |
| Artifacts | 产物 | 產物 | 成果物 | 결과물 |
| Select Model | 选择模型 | 選擇模型 | モデルを選択 | 모델 선택 |
| Default | 默认 | 預設 | 既定 | 기본값 |
| Quick Spec | 快速规格 | 快速規格 | クイック仕様 | 빠른 사양 |
| Give Feedback | 提供反馈 | 提供意見 | フィードバックを送信 | 피드백 보내기 |

## Windows preview and Magpie integration

![Kiro 1.7.61 on Windows with the Simplified Chinese model selector](https://raw.githubusercontent.com/polang233/kiro-language-pack/main/docs/images/kiro-1761-models.jpg)

[New session](https://github.com/polang233/kiro-language-pack/blob/main/docs/images/kiro-1761-chat.jpg) · Kiro IDE 1.7.61 with Language Pack 1.4.0 and the optional patch.

In Magpie, add `github:polang233/kiro-language-pack` to manage translations from the [Kiro sidebar plugin](https://github.com/polang233/kiro-language-pack/tree/main/integrations/magpie). Preview the file list and quit Kiro before applying changes. Magpie plugin 1.4.1 supports Kiro 1.7.76 and 1.7.61.

## Command-line installation

Node.js 22+ is recommended; the minimum is 18.17. Quit Kiro completely first.

```bash
npx @polang233/kiro-language-pack@latest
```

The default command is `install`. It installs the language pack and translates text in the app files. Each npm version includes its matching VSIX, so users do not need to download or build the source. To switch languages or specify the install directory:

```bash
npx @polang233/kiro-language-pack@latest --locale=zh-cn
npx @polang233/kiro-language-pack@latest --locale=zh-tw
npx @polang233/kiro-language-pack@latest --locale=ja
npx @polang233/kiro-language-pack@latest --locale=ko
npx @polang233/kiro-language-pack@latest --dir="path/to/install"
```

| Subcommand | Purpose |
| --- | --- |
| `preview` | Preview changes |
| `status` | Report the current state |
| `restore` | Restore only the app files |

Japanese and Korean systems select `ja` and `ko` respectively. TW/HK/MO and zh-Hant select `zh-tw`; all others select `zh-cn`. Override this with `--locale`. `--dir` selects the install directory containing `resources/app`, or `Kiro.app/Contents` on macOS.

Reopen Kiro after installation. Rerun the install command after an app update. Switch extensions and display language inside the app; `restore` does not uninstall the extension or reset the display language.

Successful installs retain backups for the current build and two recent builds. Use `--keep-backups=N` to set the total. Incomplete recovery records are kept separately. `status` checks for running app processes; restore reports when only older build records exist.

Test the source entry point from the repository. See [npm maintenance](docs/npm.md) for preparation:

```bash
node bin/cli.mjs preview --locale=zh-tw
```

## Extension installation

1. Remove other extensions providing workbench translations for the same language to avoid conflicts.
2. Search Extensions for **Kiro Language Pack** or **汉化**, or download a VSIX from [GitHub Releases](https://github.com/polang233/kiro-language-pack/releases) and use **Extensions: Install from VSIX…**.
3. Run **Language Pack: Select Display Language**, select your language, then quit Kiro completely and reopen it.

The extension id remains `polang233.kiro-language-pack`. The setting `kiroLanguagePack.language` also accepts `auto`, `zh-cn`, `zh-tw`, `ja`, `ko` and `en`; restart after changing it. Translating some text compiled into the app requires the command-line installation above.

The optional CLI patch also translates parts of chat, hooks, reviews, memory and workflows. It edits app files. Run `preview` first and rerun the installer when changing languages. Indexed UI text is skipped when a script does not match. Some new translations are machine-assisted. Feedback on wording is welcome.

The translations target Kiro **1.7.76** (Code OSS 1.145.0). New or untranslated text stays in English. UI language does not change AI reply language; use a steering file such as `.kiro/steering/language.md` for that.

## Development and license

[Maintenance and source tests](docs/npm.md) · [Publishing](docs/publishing.md) · [Architecture](docs/architecture.md) · [Contributing](CONTRIBUTING.md)

MIT. Workbench translations come from [microsoft/vscode-loc](https://github.com/microsoft/vscode-loc); see [NOTICE](NOTICE). A community project, unaffiliated with AWS or Microsoft.
