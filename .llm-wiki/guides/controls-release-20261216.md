---
title: 青舟 控件双端发布
updated: 2026-12-16
---

# 共享控件与两端验证

正文与按钮使用 IBM Plex Sans SC，纯文本、取消、删除和顶栏为 400，其他按钮为 500。列表文字操作缩小水平内距，保留触屏命中区域和拖动把手。密码重置、订阅信息单页及邮件字体栈同步。独立登录入口为 /#/login，内嵌为 /kreeproxy/login。

[实现入口](../../frontend/src/styles/global.css) · [项目权威](../../agent.md)

发布源码 `7c77ff685cd4b586835e6be0dc390851929857c7`。Console 发布 `console-20261216-controls-a`。二进制摘要 `0746a3e04ec1f0ddb4141eccdce8f67deeacac70e1f7d72b0258807b6d49b5ba`。回滚入口 `/opt/qingzhou/backups/controls-20261216-7c77ff6`。

前端 248 项及 Go 全套测试通过。产品版本 v0.2.80。面板进程与安装二进制摘要一致，SQLite 完整性、用户权限及凭据摘要、节点关联和订单标识检查通过。未重启 sing-box 或隧道。

公网 Chromium 在 1280px 和 390px 模拟触屏检查八个入口，共 16 个样本。抽查的纯文本与实心操作分别为 400 和 500，按钮高 32px 和 44px，无横向溢出。未做生产登录写入、iOS 真机或完整恢复启动演练。
