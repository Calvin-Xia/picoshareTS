# PicoShare TS 中文使用说明

基于 Cloudflare Workers + D1 + R2 的轻量文件分享服务。

## 1. 功能概览

**分享**
- 每个文件都有短链接 `/-<id>` 和带文件名的链接 `/-<id>/<文件名>`
- 支持拖拽、多文件、粘贴文本上传
- 文件列表支持搜索、状态筛选（有效/已过期）、分页、批量删除、元数据编辑
- 图片/PDF 悬浮预览，单个文件的完整下载记录（可只看唯一 IP）
- 访客链接：无需登录即可上传，可按链接限制单文件大小、文件保存天数、上传次数

**管理**
- 共享密钥（口令）登录；也可创建用户名/密码账号，使用不透明 Session Token 登录
- 角色（管理员/普通用户）、禁用账号、重置密码、最后一个管理员保护
- 审计日志：记录所有管理操作，可筛选、可翻页
- 设置项：默认过期天数、过期文件保留天数
- 系统信息：已用存储、文件/访客链接/会话数量、下载次数、数据库 Schema 版本
- 中英文切换，注重可访问性（跳转链接、焦点样式、aria 标签、减少动效）

**运维**
- 每小时定时任务：清理过期文件、失效会话、过旧审计记录、孤儿下载记录
- 大文件支持 Range 断点续传与 304 条件请求
- 接口、访客上传、登录分别限流
- OpenAPI 3.1 文档 + Swagger UI（需要认证）

## 2. 环境准备

1. 安装 Node.js（需 `>=22`，wrangler 4.x 的要求）。
2. 安装依赖：

```bash
npm install
```

3. 登录 Cloudflare（部署到线上时需要）：

```bash
npx wrangler login
```

## 3. 创建 Cloudflare 资源

### 3.1 创建 D1 数据库

```bash
npx wrangler d1 create picoshare-db
```

执行后会返回 `database_id`，把它写入本地 `wrangler.toml` 的 `[[d1_databases]]`。

### 3.2 创建 R2 Bucket

```bash
npx wrangler r2 bucket create picoshare-files
```

把 Bucket 名称写入 `wrangler.toml` 的 `[[r2_buckets]]`。

## 4. 本地配置

```bash
cp wrangler.toml.example wrangler.toml
cp .dev.vars.example .dev.vars
```

- `wrangler.toml`：把 `database_id` 改为你创建的 D1 ID，`bucket_name` 改为你的 R2 名称。
- `.dev.vars`：把 `PS_SHARED_SECRET` 改为强口令（这是最高权限凭据）。

可选环境变量（详见 `src/config.ts`）：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `CORS_ORIGINS` | 空 | 允许跨域调用 `/api/*` 的浏览器来源，逗号分隔；留空表示完全关闭跨域 |
| `MAX_UPLOAD_BYTES` | `104857600` | 单个对象大小上限（字节） |
| `SESSION_TTL_DAYS` | `7` | `/api/login` 会话有效期（天） |
| `RETENTION_DAYS` | `30` | 过期文件在定时清理前的保留天数 |

## 5. 初始化数据库

本地初始化：

```bash
npm run db:init
# 等价于：npx wrangler d1 execute picoshare-db --local --file=./schema.sql
```

远程初始化（生产）：

```bash
npx wrangler d1 execute picoshare-db --remote --file=./schema.sql
```

Worker 在首次请求时也会自动建表/迁移，因此本地开发通常不需要手动执行。

## 6. 启动与测试

本地启动：

```bash
npm run dev          # http://localhost:8787
```

质量检查：

```bash
npm run check        # 类型检查 + 单元测试
npm test
npm run typecheck
```

本地触发定时任务：

```bash
npx wrangler dev --test-scheduled
curl "http://localhost:8787/__scheduled?cron=0+*+*+*+*"
```

## 7. 部署

1. 配置生产密钥：

```bash
npx wrangler secret put PS_SHARED_SECRET
```

2. 发布：

```bash
npm run deploy
```

3. 用共享密钥创建第一个管理员账号（之后即可用用户名密码登录）：

```bash
curl -X POST https://你的域名/api/users \
  -H "Authorization: $PS_SHARED_SECRET" \
  -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"一个足够长的密码","role":"admin"}'
```

## 8. Docker 容器部署（仅本地运行时）

该模式不依赖 Cloudflare 远端资源，使用容器内本地 D1/R2，数据持久化到容器目录 `/data`（建议挂载卷）。

```bash
docker build -t picoshare-ts:local .
docker run --rm -it \
  -p 8787:8787 \
  -v $(pwd)/.docker-data:/data \
  -e PS_SHARED_SECRET=change-me \
  picoshare-ts:local
```

访问：`http://localhost:8787`

> `.docker-data/` 已在 `.gitignore` 中，请勿提交运行时数据。

## 9. 过期与保留策略

- `expiration_time`：到达该时间后分享链接返回 `410 Gone`。
- `delete_after_expiration`：为 1 时到期即物理删除对象与记录；为 0 时保留元数据与下载历史（文件编辑页可切换）。带过期时间的上传默认勾选删除。
- 每小时定时任务：先清理标记删除的过期文件，再删除超过保留天数的过期文件，并清理会话、审计记录（90 天 / 20000 条）与孤儿下载记录。

## 10. 常用命令

```bash
npm run dev         # 本地开发
npm run deploy      # 部署
npm run typecheck   # 类型检查（含测试）
npm test            # 单元测试
npm run check       # 类型检查 + 测试
npm run db:init     # 初始化本地 D1
npx wrangler d1 list            # 列出 D1
npx wrangler r2 bucket list     # 列出 R2
npx wrangler deployments list   # 查看部署记录
```

端到端自检（针对本地运行的 Worker，覆盖路由、鉴权、文件响应头、Range、访客上传、会话、审计与限流）：

```bash
npx wrangler dev --local --port 8799 --test-scheduled &
BASE=http://127.0.0.1:8799 bash scripts/e2e-check.sh
```

## 11. 安全注意事项

- `wrangler.toml`、`.dev.vars` 含敏感配置，不应提交到仓库；只提交 `wrangler.toml.example`、`.dev.vars.example`。
- 密钥泄露后请立即更换 `PS_SHARED_SECRET`，并禁用或删除可疑账号。
- 除图片（不含 SVG）、音视频、PDF、纯文本外，上传文件一律以 `attachment` 下发，并附带 `nosniff` 与 `default-src 'none'; sandbox`，避免上传内容在站点域内执行脚本。
- 管理页面的内联脚本使用逐请求 nonce，站点不加载任何第三方 CDN/字体资源。
- 跨域默认关闭；只有在确实需要时通过 `CORS_ORIGINS` 显式放行。
