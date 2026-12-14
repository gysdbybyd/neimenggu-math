# 升本数学

内蒙古普通专升本高等数学Ⅰ、Ⅱ的中文基础学习站。电脑和手机均可使用。包含 7 个学习章节（高数Ⅱ显示其中 5 章）、15 道分步例题、46 道章节题，以及高数Ⅰ和高数Ⅱ各一套 40 分钟原创基础模拟卷。

## 电脑直接打开

解压项目，双击 `index.html`。HTML、CSS 和 JavaScript 文件需要留在同一个目录里。站内学习功能无需安装，也无需联网。资料出处链接需要联网。

如需通过本地网址使用，在电脑安装 Node.js 后，于项目目录打开终端并运行 `node server.mjs`。用电脑浏览器访问 `http://127.0.0.1:8080/`。

## 手机在同一 Wi-Fi 打开

1. 让手机和电脑连上同一个 Wi-Fi。
2. 在项目目录打开终端，运行 `node server.mjs --lan`。
3. 把终端中显示的“同一 Wi-Fi 可试”地址输入手机浏览器。若显示多个地址，请选电脑 Wi-Fi 的 IPv4 地址，通常形如 `http://192.168.1.23:8080/`。Windows 可运行 `ipconfig`，在无线局域网适配器中查看。
4. 保持终端运行。若 Windows 防火墙弹出提示，在自己信任的家庭网络上勾选专用网络。如果同一 Wi-Fi 仍无法连接，访客网络可能隔离不同设备，可以改用 GitHub Pages 网址。

## 用 GitHub Pages 发布

1. 在 GitHub 新建一个公开仓库。打开仓库的 **Add file → Upload files**，把项目目录内的网页文件上传到仓库根目录，使 `index.html` 直接位于 `main` 分支的顶层。
2. 网页需要 `index.html`、`style.css`、`content.js`、`questions.js`、`app.js` 和 `favicon.svg`。包内提供空的 `.nojekyll`，如网页上传遗漏它，可以在仓库根目录用 **Create new file** 补上。`server.mjs` 只用于在自己电脑上开网页。
3. 打开 **Settings → Pages**，在 **Source** 中选 **Deploy from a branch**，分支选 `main`，目录选 **/(root)**，保存。
4. 部署完成后，在 **Settings → Pages → Visit site** 取得正式的 HTTPS 地址。手机用浏览器打开该地址。

操作参考见 [GitHub Pages 官方文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。项目交付时尚未发布到公网。

## 学习记录和试题来源

章节读完状态、最近作答、待重做错题、模考答卷和最近 20 次模考结果均保存在浏览器本地。同一浏览器里的本机文件、局域网地址和发布网址可能各有一份独立记录。更换设备、切换浏览器或清除网站数据都会影响原记录的可用性。

站内“考试范围与资料”页列出官方说明的链接、核实状态及近年考情证据。复习优先级参考新东方 2025 年考后复盘和考试说明。2023、2024 与 2026 年找到的第三方线索不足以核实逐年考点或计算出现频率。站内例题、章节题与模拟题均为原创。模拟是 40 分钟的限时训练，正式考试时长及参考题型请查当年官方附件。
