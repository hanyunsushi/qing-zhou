---
title: QingZhou Fork Wiki
updated: 2026-12-13
---

[Project Authority](../agent.md)

# Architecture
- [System Overview](architecture/overview.md) - QingZhou boundaries and admin data flow.

# Modules
- [Native VLESS with direct and frontend WSS](modules/wss-endpoint.md) - direct TLS, certificate renewal, loopback ingress and effective Tunnel routing.
- [Console OIDC Backend](modules/console-oidc-backend.md) - Original-site and Console callback compatibility.
- [Console Microfrontend](modules/console-microfrontend.md) - Independent Console ESM adapter and embedded lifecycle.
- [Official Usage](modules/official-usage.md) - direct OCI and Cloudflare provider adapters.
- [Subscription Auto Renewal](modules/subscription-auto-renew.md) - queued-plan renewal and charging rules.
- [kreeper第一设计系统](modules/kreeper-first-design-system.md) - Proxy 的按钮、浮层、独立站侧栏和安装版视口。

# APIs
- [Admin Site Settings](apis/admin-settings.md) - public branding configuration and validation boundary.
- [Admin Upstreams](apis/admin-upstreams.md) - configuration and usage-refresh contract.
- [Admin Remote Backups](apis/admin-backups.md) - R2/S3 configuration, scheduling, retention, and snapshot records.
- [User Plans](apis/user-plans.md) - user plan state and automatic-renewal setting.
- [Subscription Delivery](apis/subscription-delivery.md) - subscription formats and profile display-name headers.
- [Edge Usage Callback](apis/edge-usage.md) - authenticated, idempotent EdgeTunnel request batches.

# Guides
- [2026-12-16 控件与字体双端发布](guides/controls-release-20261216.md)
- [Validation](guides/validation.md) - 双入口页面回归、构建核验。
- [Deployment and Artifact Retention](guides/deployment.md) - host-service rollout, Docker rollback images, and safe cleanup.

- [发布、备份与保留合同](guides/operations-retention.md)
