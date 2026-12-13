# Noël · 把祝福挂上圣诞树

一个可以自己“种树”、把链接或分享图发给朋友、让朋友在树上留下封存祝福的圣诞小站。

**线上地址：https://tree.yiban.win**

> 线上部署见 [DEPLOY.md](./DEPLOY.md)：Cloudflare Pages 承担公网入口，账号、树和留言保存在家里的 NAS 上。

## 本地预览

```powershell
cd H:\files\备份\christmas-tree
npm install
npm start
```

打开 **http://localhost:4380** 。如果想让同一 Wi-Fi 下的手机直接打开，可以用 **http://192.168.0.7:4380**（本机当前局域网地址，可能会随网络变化）。

- 演示账号：`demo` / `demo1234`
- 示例树：`/t/demo`（这棵树设定为去年已解封，方便直接看“主人读信”的最终效果）
- 新注册的树会在 **当年 12 月 25 日 00:00（Asia/Shanghai）** 解封。

> 端口默认是 `4380`，因为本机 `4310` 被 QQ 占用。需要换端口时使用 `$env:PORT=4390; npm start`。

## 本地 / 局域网只读 Docker 预览

如果想查看**别人树里的全部留言**（包括尚未解封的），用独立的只读快照容器：

```powershell
.\scripts\pull-preview-data.ps1
docker compose -f docker-compose.preview.yml up -d --build
```

电脑本机打开 **http://127.0.0.1:4385/preview**；Docker 跑在飞牛 NAS 上时，从同一 Wi-Fi 打开 **http://192.168.0.12:4385/preview**。详细说明、只读保证和停止方式见 [PREVIEW.md](./PREVIEW.md)。

## 它是怎么运作的

1. 用昵称 + 密码注册。
2. 在「我的圣诞树」里给树起名、选树色，种下自己的树。
3. 把树链接或自动生成的分享图（带二维码）发给朋友。
4. 朋友无需注册，点「挂一份祝福」，写下昵称和留言。
5. 留言会变成树上的一个小挂饰；数量公开，**内容对所有人封存**。
6. 到 12 月 25 日 00:00，只有树的主人登录后能读到全部留言。

封存是在服务端做的，不只是前端隐藏：未解封时，发给浏览器的 HTML 里不会出现留言内容；解封后也只对树主人返回留言。

## 主要功能

- 昵称 + 密码注册 / 登录；scrypt 密码哈希，30 天 HttpOnly 会话
- 每人可种多棵树；四种树色：松林绿、暮色玫瑰、极夜蓝、香槟金
- 树页面：解封倒计时、挂饰数量、封存状态
- 留言：匿名昵称 + 300 字，IP 限流（10 分钟 8 条）
- 分享：复制链接、原生分享、自动生成 1200×1600 PNG 分享图 + 二维码
- 响应式：桌面双栏、手机单栏；落地页 / 登录 / 我的树 / 分享树四套页面
- 小细节：雪、浮动祝福卡、滚动字幕、挂饰点击定位、首次提示、演示账号

## 项目结构

```text
server.js              Express 路由、鉴权、种树/留言/分享图
lib/db.js              JSON 文件数据库（data/db.json）
lib/auth.js            scrypt 密码、会话 cookie
lib/christmas.js       上海时区、解封时间、倒计时
lib/tree-art.js        圣诞树 SVG、挂饰、主题
lib/share-card.js      1200×1600 分享图（sharp + qrcode）
views/                 EJS 页面
public/css/style.css   全站样式
public/js/             site.js / tree.js
data/db.json           本地数据（首次运行自动生成）
```

## 重置本地数据

停止服务后删除 `data/db.json`，再启动即可重新生成演示账号和示例树。

## 线上部署

- 公网入口：Cloudflare Pages（`noel-tree-3jh.pages.dev`），自定义域名 `tree.yiban.win`
- 运行层：NAS 上 Docker 的 `noel-tree`，只监听 `127.0.0.1:4380`
- 数据：`/opt/noel-tree/data/db.json`，bind mount 到容器 `/app/data`
- 边缘到 NAS：Pages 的 `pages-proxy/_worker.js` -> Tunnel `tree-origin.0110330.xyz` -> NAS

更新 NAS 应用用 `docker compose up -d --build`；Pages 只负责代理，应用代码变化不需要重新部署 Pages。详细步骤、备份和排障见 [DEPLOY.md](./DEPLOY.md)。
