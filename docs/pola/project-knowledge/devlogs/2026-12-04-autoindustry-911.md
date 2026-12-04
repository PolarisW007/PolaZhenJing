# AutoIndustry 911 专题网页

- 需求：将「熾駒 Polaris」署名的 911 整车图解发布到 PolaZhenJing 的 AutoIndustry，并提交 GitHub。
- 交付：10 个静态正文页、371 张编号图、379 处图片显示，附带跨章书签、资料链接和视频时点。离线转换脚本使用定稿 Word 提取正文，图片压缩为 WebP。页面使用黑金样式与移动端折叠目录。
- 接入：Flask 注册专题静态路由，GitHub Pages 路径筛选包含专题。部署范围限定为 `AutoIndustry/` 及 Flask 路由，不涉及数据、依赖、登录配置与现有文章。
- Harness：`PYTHONPATH=. python scripts/autoindustry_911_harness.py --screenshots <目录>`。已验证所有本地资源和锚点，Chromium 桌面、390px 手机和禁用脚本阅读通过，覆盖大图开关、目录、视频时点及手机宽度。Flask 验证前缀重定向、图片 MIME、未知文件、公开文章、后台登录与健康检查。
- 发布：GitHub Pages 由主分支现有 Actions 构建。aipd.me 反向代理将该路径交给 Flask，应用路由由新进程加载。单独记录生产授权和回读结果。回滚仅撤回专题及本次路由修改。
- 此次授权交付范围为 GitHub 与指定网址，钉钉外部同步不在本次授权范围。需求、规格、架构记录使用同日期的 `autoindustry-911.md`。

## 主站上线

2026-12-04，经用户授权部署 `630203a` 的专题内容及 Flask 路由，备份原路由文件后重启一次 `polazj.service`。新进程为 active，启动后从服务健康端点读到正常状态。

- 主站入口 `/PolaZhenjing/AutoIndustry` 返回 308，专题首页返回 200。首页、发动机、座舱、附录、样式、脚本与封面文件逐项与 Git 内容校验一致。
- 使用公开地址执行桌面和手机 Chromium Harness，通过目录、深链接、图片放大、无脚本阅读检查。首次客户端连接超时，重试通过。
- 健康检查、公开文章、登录页返回 200，未登录工作台仍跳转至登录。生产进程启动观察窗口无 warning。
- 回滚资料保留原路由快照及发布归档。需要回滚时，仅恢复原路由文件并撤下专题目录，按生产授权重新加载应用。
