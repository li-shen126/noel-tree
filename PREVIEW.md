# 本地只读预览

这个模式只做一件事：在**本机**查看生产快照里所有树的留言，包括尚未解封的内容。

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

**http://127.0.0.1:4385/preview**

这是本地档案室，列出快照里的所有树。点进任意一棵，可以看到全部留言；封存中的树也会显示内容，因为这是本地只读档案，不是公开站点。

## 3. 只读保证

- 端口绑定为 `127.0.0.1:4385`：只有本机能访问，局域网和其他设备都访问不到。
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

- 不要修改端口映射为 `0.0.0.0:4385:4380` 或把 4385 加到 Cloudflare Tunnel / Pages。
- 不要把 `preview-data/` 提交到 GitHub。
- 不要把预览页面截图或链接发到公开群聊；里面包含封存内容和用户信息。
