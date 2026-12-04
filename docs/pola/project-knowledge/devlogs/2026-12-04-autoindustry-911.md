# AutoIndustry 911 专题网页

- 需求：将「熾駒 Polaris」署名的 911 整车图解发布到 PolaZhenJing 的 AutoIndustry，并提交 GitHub。
- 交付：10 个静态正文页、371 张编号图、379 处图片显示，附带跨章书签、资料链接和视频时点。离线转换脚本使用定稿 Word 提取正文，图片压缩为 WebP。页面使用黑金样式与移动端折叠目录。
- 接入：Flask 注册专题静态路由，GitHub Pages 路径筛选包含专题。部署范围限定为 `AutoIndustry/` 及 Flask 路由，不涉及数据、依赖、登录配置与现有文章。
- Harness：`PYTHONPATH=. python scripts/autoindustry_911_harness.py --screenshots <目录>`。已验证所有本地资源和锚点，Chromium 桌面、390px 手机和禁用脚本阅读通过，覆盖大图开关、目录、视频时点及手机宽度。Flask 验证前缀重定向、图片 MIME、未知文件、公开文章、后台登录与健康检查。
- 发布：GitHub Pages 由主分支现有 Actions 构建。aipd.me 反向代理将该路径交给 Flask，应用路由由新进程加载。单独记录生产授权和回读结果。回滚仅撤回专题及本次路由修改。
- 此次授权交付范围为 GitHub 与指定网址，钉钉外部同步不在本次授权范围。需求、规格、架构记录使用同日期的 `autoindustry-911.md`。
