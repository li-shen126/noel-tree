# Pages 反向代理（可选）

这个目录是给 Cloudflare Pages 用的最小入口：Pages 只负责边缘入口，账号、树和留言仍然保存在 NAS 的 `/opt/noel-tree/data`。

## 创建 Pages 项目

Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git：

- Repository: `li-shen126/noel-tree`
- Production branch: `main`
- Framework preset: `None`
- Build command: `exit 0`
- Build output directory: `pages-proxy`
- 环境变量：`NOEL_ORIGIN=https://tree-origin.0110330.xyz`

部署后给 Pages 项目添加自定义域名 `tree.yiban.win`。Pages 会代理到 NAS；NAS 上的 Tunnel 仍然是实际应用入口。

这样做的原因：当前应用使用本地 JSON 持久化，Cloudflare Pages 本身没有可持久写入的磁盘；直接部署 Node 应用无法保存注册账号和留言。代理模式既保留 Pages 入口，也让数据留在 NAS。
