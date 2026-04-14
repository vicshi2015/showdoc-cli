# showdoc-cli

基于 ShowDoc MCP 协议的 CLI 工具，在命令行管理 ShowDoc 项目、目录和页面文档。

适合 Agent 调用、CI/CD 集成，以及配合 `update-docs` 等 skill 实现文档自动同步。

## 安装

```bash
# 从私有 npm 仓库安装（推荐）
npm install -g showdoc-cli --registry=https://nexus.billbear.cn/repository/npm/

# 或直接指定 tgz 包安装
npm install -g https://nexus.billbear.cn/repository/npm/showdoc-cli/-/showdoc-cli-1.0.0.tgz

# 或从源码安装
git clone <repo-url>
cd showdoc-cli
npm install
npm run build
npm link
```

### 配置 npm 仓库（可选）

如果不想每次加 `--registry`，可以全局配置：

```bash
npm config set registry https://nexus.billbear.cn/repository/npm/
npm install -g showdoc-cli
```

## 配置

安装后运行一次配置命令即可全局使用：

```bash
showdoc-cli config -u http://your-showdoc.com/mcp.php -t ai_your_token_here
```

配置会写入 `~/.showdoc-cli/.env`，所有目录下都能使用。

### 获取 AI Token

在 ShowDoc 网页端 → 项目设置 → Open API 中生成 AI Token。

### 配置优先级

| 优先级 | 来源 | 适用场景 |
|--------|------|----------|
| 1 | 当前目录 `.env` | 不同项目连不同 ShowDoc |
| 2 | `~/.showdoc-cli/.env` | 全局默认配置 |
| 3 | 环境变量 `SHOWDOC_URL` / `SHOWDOC_TOKEN` | CI/CD |

查看当前生效配置：

```bash
showdoc-cli config
```

### 配置方式

```bash
# 全局配置（推荐）
showdoc-cli config -u http://your-showdoc.com/mcp.php -t ai_xxx

# 当前目录 .env（项目级）
showdoc-cli --init
# 然后编辑 .env 文件

# 环境变量（CI/CD）
export SHOWDOC_URL=http://your-showdoc.com/mcp.php
export SHOWDOC_TOKEN=ai_xxx
```

## 使用

### 项目管理

```bash
# 列出所有可访问的项目
showdoc-cli item list

# 创建项目
showdoc-cli item create "项目名称" -d "项目描述"

# 查看项目详情
showdoc-cli item get <item-id>

# 更新项目
showdoc-cli item update <item-id> -n "新名称" -d "新描述"

# 删除项目
showdoc-cli item delete <item-id>
```

### 目录管理

```bash
# 列出项目目录树
showdoc-cli catalog list <item-id>

# 创建目录
showdoc-cli catalog create <item-id> "目录名"

# 创建子目录
showdoc-cli catalog create <item-id> "子目录名" -p <parent-cat-id>

# 查看目录详情
showdoc-cli catalog get <cat-id>

# 更新目录
showdoc-cli catalog update <cat-id> -n "新名称"

# 删除目录（含子目录和页面）
showdoc-cli catalog delete <cat-id>
```

### 页面管理

```bash
# 列出项目页面
showdoc-cli page list <item-id>

# 按目录筛选
showdoc-cli page list <item-id> -c <cat-id>

# 查看页面详情（按 ID）
showdoc-cli page get --page-id <page-id>

# 查看页面详情（按标题）
showdoc-cli page get --item-id <item-id> --title "页面标题"

# 创建页面
showdoc-cli page create <item-id> "页面标题" -f ./doc.md

# 创建页面并指定目录
showdoc-cli page create <item-id> "页面标题" -f ./doc.md --cat-name "用户模块"

# 更新页面
showdoc-cli page update <page-id> -f ./doc.md

# 按标题智能匹配：存在则更新，不存在则创建（推荐）
showdoc-cli page upsert <item-id> "页面标题" -f ./doc.md

# 批量创建/更新（从 JSON 文件）
showdoc-cli page batch-upsert <item-id> -f ./pages.json

# 删除页面
showdoc-cli page delete <page-id>

# 搜索页面
showdoc-cli page search "关键词"

# 限定项目搜索
showdoc-cli page search "关键词" -i <item-id>

# 搜索内容（默认只搜标题）
showdoc-cli page search "关键词" -m content
showdoc-cli page search "关键词" -m all

# 获取文档模板
showdoc-cli page template api
showdoc-cli page template database
showdoc-cli page template general
showdoc-cli page template runapi_comment

# 查看页面修改历史
showdoc-cli page history <page-id>

# 从代码注释创建页面（showdoc 格式）
showdoc-cli page from-comment <item-id> -f ./comment.txt
```

### 导入

```bash
# 导入 OpenAPI/Swagger 文档
showdoc-cli import openapi -i <item-id> -f ./openapi.json

# 从 URL 导入
showdoc-cli import openapi -i <item-id> -u https://example.com/openapi.json

# 不指定项目 ID 则自动创建新项目
showdoc-cli import openapi -f ./openapi.json
```

### 附件管理

```bash
# 上传附件
showdoc-cli attachment upload <item-id> -f ./image.png

# 关联到页面
showdoc-cli attachment upload <item-id> -f ./image.png -p <page-id>

# 列出附件
showdoc-cli attachment list -i <item-id>

# 删除附件
showdoc-cli attachment delete --file-id <id>
```

## 典型工作流

### 配合 update-docs skill

代码变更后自动同步文档到 ShowDoc：

```bash
# update-docs 生成文档后推送
showdoc-cli page upsert 3 "用户登录API" -f ./docs/api-login.md --cat-name "用户模块"
```

### 批量同步

准备 `pages.json`：

```json
[
  {
    "page_title": "用户登录",
    "page_content": "# 用户登录\n\n...",
    "cat_name": "用户模块"
  },
  {
    "page_title": "订单查询",
    "page_content": "# 订单查询\n\n...",
    "cat_name": "订单模块"
  }
]
```

一次推送：

```bash
showdoc-cli page batch-upsert 3 -f ./pages.json
```

### CI/CD 集成

```yaml
# GitLab CI 示例
deploy-docs:
  stage: deploy
  script:
    - npm install -g showdoc-cli --registry=https://nexus.billbear.cn/repository/npm/
    - showdoc-cli page upsert $ITEM_ID "API文档" -f ./docs/api.md --cat-name "接口文档"
  variables:
    SHOWDOC_URL: http://your-showdoc.com/mcp.php
    SHOWDOC_TOKEN: $SHOWDOC_AI_TOKEN
```

### OpenAPI 自动导入

```bash
# 从 Swagger 生成文档并导入
showdoc-cli import openapi -f ./swagger.json

# 或直接从服务拉取
showdoc-cli import openapi -u http://localhost:8080/v3/api-docs -i 3
```

## 通用选项

| 选项 | 说明 |
|------|------|
| `-j, --json` | JSON 格式输出，方便脚本解析 |
| `-f, --file <path>` | 从文件读取内容 |
| `-c, --content <text>` | 直接传内容字符串 |
| `--cat-name <name>` | 目录名（不存在自动创建） |
| `-o, --order <n>` | 排序号 |

## 开发

```bash
# 安装依赖
npm install

# 开发模式运行
npm run dev -- item list

# 编译
npm run build

# 类型检查
npm run typecheck
```

## 协议

基于 ShowDoc 内置的 MCP (Model Context Protocol) 协议通信，使用 JSON-RPC 2.0 格式，通过 AI Token 认证。
