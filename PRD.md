# PicoShare TS - 产品需求文档

## 执行摘要

PicoShare TS 是一个基于 Cloudflare Workers + D1 + R2 的轻量级文件共享服务。当前项目是一个单文件 monolith（3,378 行），包含嵌入式 SPA 前端和访客上传页面。本文档分析了现有功能，识别了改进机会，并提出了增强功能的需求。

**核心价值主张：** 为个人和小型团队提供简单、安全、自托管的文件共享解决方案。

## 问题陈述

### 当前状态

PicoShare TS 已实现以下核心功能：
- 密码保护的管理界面
- 文件上传（选择、拖拽、粘贴文本）
- 文件列表、元数据编辑、删除
- 访客链接上传流程（支持批量上传）
- 下载历史跟踪和查看
- 中英文语言切换
- 过期文件自动清理

### 痛点

1. **技术债务**
   - `compatibility_date` 严重过时（2024-01-01）
   - 文件上传缓冲到内存（128MB 限制）
   - 缺少数据库索引
   - 下载记录阻塞响应
   - 认证比较易受时序攻击
   - 批量删除使用 N+1 查询
   - Schema 迁移静默吞错误
   - 无查询重试机制

2. **架构限制**
   - 单文件 monolith（3,378 行）难以维护
   - 400+ 行 if/else 路由链
   - 嵌入式前端代码（~1,100 行 CSS + ~1,270 行 JS）
   - 无前端构建步骤

3. **功能缺失**
   - 无 API 文档
   - 无速率限制
   - 无文件预览（仅图片）
   - 无文件版本控制
   - 无用户管理（仅单一共享密钥）
   - 无审计日志

### 机会

通过解决上述问题，PicoShare TS 可以：
1. 提升性能和可扩展性
2. 增强安全性和可靠性
3. 改善用户体验
4. 降低维护成本

## 提议的解决方案

### 概述

分三个阶段改进 PicoShare TS：

1. **阶段 1：基础优化** - 解决技术债务，提升性能和安全性
2. **阶段 2：功能增强** - 添加新功能，改善用户体验
3. **阶段 3：架构重构** - 重构代码结构，提升可维护性

### 用户故事

#### 故事 1：大文件上传
**作为** 用户
**我想要** 上传大文件（>100MB）
**以便** 分享大型视频、备份文件等

**验收标准：**
- 假设 用户选择了一个 500MB 的文件，当 上传时，然后 文件成功上传到 R2
- 假设 用户选择了一个 2GB 的文件，当 上传时，然后 显示友好的错误信息（超出限制）

#### 故事 2：文件预览
**作为** 用户
**我想要** 预览常见文件类型（图片、PDF、文本）
**以便** 快速查看文件内容而无需下载

**验收标准：**
- 假设 用户上传了一个 PDF 文件，当 点击预览时，然后 在浏览器中显示 PDF 预览
- 假设 用户上传了一个文本文件，当 点击预览时，然后 显示文件内容

#### 故事 3：API 文档
**作为** 开发者
**我想要** 查看 API 文档
**以便** 集成 PicoShare TS 到其他应用

**验收标准：**
- 假设 开发者访问 `/api/docs`，当 页面加载时，然后 显示 Swagger/OpenAPI 文档
- 假设 开发者查看文档，当 点击端点时，然后 显示请求/响应示例

#### 故事 4：速率限制
**作为** 管理员
**我想要** 限制 API 请求频率
**以便** 防止滥用和 DDoS 攻击

**验收标准：**
- 假设 用户在 1 分钟内发送 100 个请求，当 超过限制时，然后 返回 429 Too Many Requests
- 假设 管理员配置限制，当 保存设置时，然后 新限制立即生效

#### 故事 5：用户管理
**作为** 管理员
**我想要** 管理多个用户
**以便** 为不同团队成员分配不同权限

**验收标准：**
- 假设 管理员创建新用户，当 保存时，然后 用户可以登录并访问授权功能
- 假设 管理员禁用用户，当 保存时，然后 用户无法登录

### 非功能性需求

- **性能**：文件上传支持流式传输，响应时间 < 500ms
- **安全**：使用时序安全的认证比较，添加速率限制
- **可扩展性**：支持大文件上传（>1GB），支持高并发
- **可访问性**：符合 WCAG 2.1 AA 标准
- **响应式设计**：自动适配现代浏览器（Chrome、Firefox、Safari、Edge 最新两个版本）

## 技术规格

### 架构

```
┌─────────────────────────────────────────────────────────────┐
│                      Cloudflare Workers                      │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Hono      │  │   D1        │  │   R2                │  │
│  │   Router    │  │   Database  │  │   Object Storage    │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
│         │               │                   │               │
│         ▼               ▼                   ▼               │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Business Logic Layer                    │    │
│  │  - Auth (JWT/API Key)                               │    │
│  │  - File Management                                  │    │
│  │  - Guest Links                                      │    │
│  │  - Analytics                                        │    │
│  └─────────────────────────────────────────────────────┘    │
│         │               │                   │               │
│         ▼               ▼                   ▼               │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   Frontend  │  │   Cache     │  │   Logging           │  │
│  │   (SPA)     │  │   (KV)      │  │   (Analytics)       │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### API 变更

#### 新增端点

1. **文件预览**
   ```
   GET /api/entry/{id}/preview
   Response: File content with appropriate Content-Type
   ```

2. **API 文档**
   ```
   GET /api/docs
   Response: Swagger UI HTML
   ```

3. **用户管理**
   ```
   POST /api/users
   GET /api/users
   PUT /api/users/{id}
   DELETE /api/users/{id}
   ```

4. **速率限制状态**
   ```
   GET /api/rate-limit/status
   Response: { limit, remaining, reset }
   ```

#### 修改端点

1. **文件上传** - 支持流式传输
   ```
   POST /api/entry
   Request: multipart/form-data (streaming)
   Response: { id, filename, size }
   ```

2. **批量删除** - 使用批量操作
   ```
   DELETE /api/entries
   Request: { ids: string[] }
   Response: { deleted: number }
   ```

### 数据库变更

#### 新增表

1. **用户表**
   ```sql
   CREATE TABLE users (
     id TEXT PRIMARY KEY,
     username TEXT UNIQUE NOT NULL,
     password_hash TEXT NOT NULL,
     role TEXT DEFAULT 'user',
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
     last_login DATETIME
   );
   ```

2. **审计日志表**
   ```sql
   CREATE TABLE audit_logs (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id TEXT,
     action TEXT NOT NULL,
     resource_type TEXT,
     resource_id TEXT,
     details TEXT,
     ip TEXT,
     created_at DATETIME DEFAULT CURRENT_TIMESTAMP
   );
   ```

3. **速率限制表**
   ```sql
   CREATE TABLE rate_limits (
     key TEXT PRIMARY KEY,
     count INTEGER DEFAULT 0,
     window_start DATETIME DEFAULT CURRENT_TIMESTAMP
   );
   ```

#### 新增索引

```sql
CREATE INDEX idx_entries_expiration_time 
  ON entries(expiration_time) WHERE expiration_time IS NOT NULL;

CREATE INDEX idx_entries_guest_link_id 
  ON entries(guest_link_id);

CREATE INDEX idx_download_events_entry_id 
  ON download_events(entry_id);

CREATE INDEX idx_audit_logs_user_id 
  ON audit_logs(user_id);

CREATE INDEX idx_audit_logs_created_at 
  ON audit_logs(created_at);
```

### 依赖

| 依赖 | 用途 | 版本 |
|------|------|------|
| Hono | 路由框架 | ^4.0.0 |
| bcrypt-js | 密码哈希 | ^2.4.3 |
| swagger-ui | API 文档 | ^5.0.0 |

### 安全考虑

1. **认证**
   - 使用 JWT 替代共享密钥
   - 实现密码哈希（bcrypt）
   - 添加 API 密钥支持

2. **授权**
   - 实现基于角色的访问控制（RBAC）
   - 区分管理员和普通用户权限

3. **速率限制**
   - 基于 IP 和用户的速率限制
   - 可配置的限制策略

4. **输入验证**
   - 验证文件类型和大小
   - 清理用户输入

## 实施路线图

### 阶段 1：基础优化（2 周）

**目标：** 解决技术债务，提升性能和安全性

**交付物：**
- [ ] 更新 `compatibility_date` 到最新版本
- [ ] 添加 `nodejs_compat` flag
- [ ] 实现流式文件上传
- [ ] 添加数据库索引
- [ ] 使用 `waitUntil` 异步记录下载事件
- [ ] 实现时序安全的认证比较
- [ ] 优化批量删除操作
- [ ] 改进 Schema 迁移策略

**依赖：** 无

### 阶段 2：功能增强（3 周）

**目标：** 添加新功能，改善用户体验

**交付物：**
- [ ] 实现文件预览功能
- [ ] 添加 API 文档（Swagger）
- [ ] 实现速率限制
- [ ] 添加用户管理功能
- [ ] 实现审计日志
- [ ] 优化前端性能
- [ ] 实现响应式设计，适配现代浏览器

**依赖：** 阶段 1 完成

### 阶段 3：架构重构（4 周）

**目标：** 重构代码结构，提升可维护性

**交付物：**
- [ ] 迁移到 Hono 路由框架
- [ ] 拆分单文件 monolith 为模块化结构
- [ ] 实现前端构建步骤
- [ ] 添加单元测试和集成测试
- [ ] 实现 CI/CD 流水线

**依赖：** 阶段 2 完成

### 里程碑

| 里程碑 | 日期 | 标准 |
|--------|------|------|
| 基础优化完成 | 2026-06-15 | 所有技术债务解决，性能测试通过 |
| 功能增强完成 | 2026-07-06 | 所有新功能实现，用户测试通过 |
| 架构重构完成 | 2026-08-03 | 代码重构完成，测试覆盖率 > 80% |

## 成功指标

| 指标 | 目标 | 测量方法 |
|------|------|----------|
| 文件上传成功率 | > 99% | 监控上传失败率 |
| 平均响应时间 | < 500ms | APM 监控 |
| 大文件支持 | > 1GB | 测试大文件上传 |
| 用户满意度 | > 4.5/5 | 用户反馈调查 |
| 系统可用性 | > 99.9% | 监控系统正常运行时间 |

## 风险评估

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| 流式上传实现复杂 | 中 | 高 | 参考 Cloudflare 官方示例，分阶段实现 |
| 数据库迁移失败 | 低 | 高 | 实现回滚机制，备份数据 |
| 性能下降 | 中 | 中 | 性能测试，监控关键指标 |
| 安全漏洞 | 低 | 高 | 安全审计，定期更新依赖 |
| 用户学习曲线 | 中 | 中 | 提供详细文档，用户培训 |

## 附录

### 相关文档

- [Cloudflare Workers 最佳实践](https://developers.cloudflare.com/workers/best-practices/)
- [D1 数据库最佳实践](https://developers.cloudflare.com/d1/best-practices/)
- [R2 存储最佳实践](https://developers.cloudflare.com/r2/reference/workers-apis/)

### 术语表

| 术语 | 定义 |
|------|------|
| D1 | Cloudflare 的 SQLite 数据库服务 |
| R2 | Cloudflare 的对象存储服务 |
| Hono | 轻量级 Web 框架，适用于 Cloudflare Workers |
| JWT | JSON Web Token，用于认证 |
| RBAC | 基于角色的访问控制 |
| WCAG | Web 内容可访问性指南 |