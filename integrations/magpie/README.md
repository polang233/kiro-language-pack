# Kiro 中文 · 喜鹊插件

在喜鹊侧栏查看 Kiro 版本，切换简体中文、繁體中文、日本語或 한국어，预览内嵌界面的改动并还原程序文件。译文、安装和备份逻辑来自 [Kiro Language Pack](https://github.com/polang233/kiro-language-pack)。

![在隔离的 Windows 副本中预览 Kiro 简体中文补丁](docs/preview.png)

[深色模式](docs/preview-dark.png) · [资源维护](docs/maintenance.png) · [窄屏布局](docs/mobile.png)

## 安装

喜鹊中显示为 **Kiro 中文**。如果装过旧版 kiro-zh，请先在喜鹊中移除旧插件，避免两个服务同时占用端口。无需还原 Kiro。使用 Node.js 22 或更新版本，确认系统可以运行 `node`。插件通过 GitHub 分发，无需另装 npm 包。选择以下一种方式即可。

- **喜鹊内安装**　在插件页添加 `github:polang233/kiro-language-pack`，或在「发现 → 非官方插件 · GitHub」中搜索 `kiro-language-pack`。
- **从文件夹安装**　选择含 `kiro-zh-*.zip` 的版本，下载 [GitHub Release 的 ZIP](https://github.com/polang233/kiro-language-pack/releases)，解压到固定目录。在喜鹊中从文件夹添加，选择包含 `package.json` 的目录。

也可以用命令行直接从 GitHub 添加。

```bash
magpie plugin add github:polang233/kiro-language-pack
```

## 使用

1. 启用插件后，从侧栏打开「Kiro 中文」。
2. 在「语言设置」中选择语言，查看译文示例，点「预览改动」即可展开文件清单。在「资源维护」中可检查安装路径和备份。确认无误后保存工作并完全退出 Kiro。
3. 点击应用按钮，阅读提示并确认。重新打开 Kiro 即可检查效果。

默认检测常用安装位置。若有多份安装，在喜鹊插件选项中指定 `appDir`，例如 `{"appDir":"F:\\AI\\Kiro"}`。本地服务默认监听 127.0.0.1 的 33885 端口，端口冲突时可设置 `port` 并重新加载插件。

### 文件和恢复

- 仓库和 ZIP 均内含经过校验的 [Kiro Language Pack](https://github.com/polang233/kiro-language-pack) 1.4.1 和 VSIX。本版支持 Kiro 1.7.76 和 1.7.61，未验证版本会暂停应用。预览在用户目录保存改动清单，不修改 Kiro 程序文件。
- 确认应用会备份并修改程序文件，调用 Kiro 的扩展安装命令，移除相同语言的冲突扩展，并写入显示语言。更新 Kiro 后请先核对适配版本。
- 切换语言时重新预览和应用即可。要卸载补丁，请选择「资源维护 → 还原程序文件」。该操作不卸载扩展、不重置显示语言，也不会装回先前移除的冲突包。
- 插件服务使用本机端口，不需要喜鹊模型、账号或用量读取权限。无需向页面输入任何密钥。

## 其他喜鹊语言插件

- [Claude 中文](https://github.com/polang233/claude-desktop-zh) 为 Claude Desktop 第三方模式加载中文界面。
- [Antigravity 中文](https://github.com/polang233/antigravity-zh) 可以检查、应用和还原社区汉化包。

## 开发

插件直接使用仓库根目录的 CLI、词典和安装备份逻辑。执行 `npm run package:npm` 后运行 `npm run package:magpie`（Python 3），生成同版本 ZIP。发布前将本次构建的 `assets/language-pack.vsix` 复制到 `integrations/magpie/language-pack.vsix`，供 GitHub 直接安装。
