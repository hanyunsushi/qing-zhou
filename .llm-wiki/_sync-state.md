---
title: QingZhou 文档同步状态
updated: 2026-12-19
head_commit: 2aa275e6bda6c0cdb109633760b9f9cbe0113d41
---

## 2026-12-19 优化与生产核验

上游版本保持 v0.2.80，249 项前端测试和 Go 全包测试通过。宿主进程二进制、12 个资源及数据库完整性核验通过，未替换节点服务。首次并发访问出现超时，独立复测加载完成。 源码 `2aa275e6bd`。 Console 版本 `console-20261219-optimize-a`。 [实现说明](architecture/overview.md)

## 页面加载、占位图与菜单文字

[设计系统接入](modules/kreeper-first-design-system.md)记录加载、空状态和下拉菜单实现。发布源码 `91f2c5078ddf20a5fedfef937a472683145a3b28`，Console 版本 `console-20261217-loading-a`。

保留上游 v0.2.80。Go 测试和 ARM64 构建通过。独立站登录入口等待就绪后复测通过。切换后核对已有用户、节点、订单、数据库和隧道服务。

# Doc Impact Map

## Proxy 前端改造（2026-12-13）

已发布的源码基线为 `a100c38`。已核对自 `68baa50` 起的续订与发布记录、空暂存区及本地前端改动。版本边界与发布状态归[项目权威](../agent.md)，组件、触屏视口和宿主隔离归[设计系统模块](modules/kreeper-first-design-system.md)，双入口验证和未测范围归[验证指南](guides/validation.md#proxy-页面改造2026-12-13)。独立站和 Console 已发布，现有其他运维记录不属于本次发布。

文档检查覆盖 19 页 Wiki 与 222 个本地链接。目标文件均存在，新增标题锚点、索引覆盖、孤页、权威入口双向链接、软链接、组件源文件和新增文档敏感文本检查通过。构建产物和浏览器模拟数据未写入仓库。
