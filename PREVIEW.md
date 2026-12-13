# 本地 / 局域网只读预览

这个模式只做一件事：在**本机或家庭局域网**查看生产快照里所有树的留言，包括尚未解封的内容。

它不会连接生产写入，不会修改快照，也不会暴露到公网。

## 1. 拉取一份只读快照

在项目根目录运行：

```powershell
.\scripts\pull-preview-data.ps1
```

输入 NAS 的 SSH 密码后，生产机上的 `db.json` 会被复制到：

```text
preview-data/db.json
```

生产文件只读取，不会被改动。快照包含生产用户的密码哈希和 session，**不要提交到 Git，不要发给别人**。

如果只是更新预览数据，重复执行上面的脚本，然后重启预览容器即可。

## 2. 启动本地 Docker 预览

```powershell
docker compose -f docker-compose.preview.yml up -d --build
```

打开：

**http://127.0.0.1:4385/preview**（Docker 在电脑上）

**http://192.168.0.12:4385/preview**（Docker 在飞牛 NAS 上，从同一 Wi-Fi 的电脑/手机打开）

Docker 界面里容器后面的端口链接也可以直接点；根路径 `/` 会自动跳到 `/preview`。

> 飞牛 Docker 列表里的 **`noel-tree` 是线上生产容器**，它只监听 NAS 的 `127.0.0.1:4380`，给 Cloudflare Tunnel 用；点它的链接打不开是正常的。要看成预览，请点 **`noel-preview`** 这个容器的链接。

默认端口绑定是 `0.0.0.0:4385`，也就是**局域网可达**，这样 Docker 界面的链接才能从另一台设备打开；它没有 Cloudflare Tunnel、DNS 或路由器端口转发，所以公网仍然访问不到。只想让本机访问时：

```powershell
$env:PREVIEW_BIND = "127.0.0.1"
docker compose -f docker-compose.preview.yml up -d --build
```

## 3. 只读保证

- 默认端口绑定为 `0.0.0.0:4385`：同一局域网可访问，公网不可访问；设置 `PREVIEW_BIND=127.0.0.1` 后只有本机能访问。
- 容器以 `node` 用户运行，根文件系统 `read_only`。
- 快照以 `:ro` 只读挂载到 `/seed`。
- 服务端拒绝所有非 `GET/HEAD` 请求，返回 `403 Local preview is read-only.`
- `NOEL_PREVIEW=1` 时数据库的 `save()` / `flush()` 都是 no-op。
- 页面带 `noindex, nofollow, noarchive`。

## 4. 停止 / 删除

```powershell
docker compose -f docker-compose.preview.yml down
```

预览数据仍保留在 `preview-data/db.json`。如果要换成更新的快照：

```powershell
.\scripts\pull-preview-data.ps1
docker compose -f docker-compose.preview.yml restart
```

## 5. 不要做的事

- 不要把 4385 加到 Cloudflare Tunnel / Pages，也不要在路由器上做端口转发。
- 不要把 `preview-data/` 提交到 GitHub。
- 不要把预览页面截图或链接发到公开群聊；里面包含封存内容和用户信息。
