# Nextin MyClash

从 [AIsouler/MyClash](https://github.com/AIsouler/MyClash) 的 Config/mihomoConfig.yaml 生成 Nextin 订阅模板。两个导入链接的内容一致，PNG 文件名仅为兼容旧链接。

[导入地址](https://raw.githubusercontent.com/YXSeanZhang/Nextin-MyClash/main/MyClash-Nextin.yaml) · [同步记录和手动运行](https://github.com/YXSeanZhang/Nextin-MyClash/actions/workflows/sync.yml)

北京时间每天 04:00 计划检查。GitHub 可能延迟执行。模板更新后在 Nextin 重新读取 URL 并保存。保留订阅节点和原订阅 DNS，请保持「覆盖原订阅 DNS」关闭。

groups.json 按名称绑定 Emoji 并固定默认代理顺序。五个地区之外的节点归入其他地区。新兼容服务组使用 📌。不会同步上游节点、DNS、端口、进程规则或脚本。结构不兼容、规则源超出允许范围或校验失败时停止发布。检查失败日志后调整 sync.cjs 或 groups.json，切勿提交个人订阅配置。

本地验证使用 Node.js 24，运行 npm ci --ignore-scripts 后执行 node sync.cjs 上游配置文件路径，再检查 git diff。
