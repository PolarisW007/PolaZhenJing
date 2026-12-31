# 汽车工业首页复验

本地静态服务和直接打开文件两种方式均验证。临时样本只在测试进程内拼装，不写入发布目录。

| 项目 | 实测 |
|---|---|
| 导航 | 首页依次为 911 三视图、三种动力、八个整车系统。车型详解与汽车原理分开切换，浏览器后退与前进、顶部锚点和刷新均保留对应位置或车型。 |
| 历史入口 | ?model=porsche911#systems、?model=bmwm5#systems 打开整车系统，#system-chassis、#system-aux 展开对应条目。旧课程、章节、车漆链接可用。 |
| 车型切换 | 单车隐藏切换栏。两车实测点击、触屏双向滑动、直接选择和连续换视角。九车样本在手机和桌面验证逐一定位、首尾循环、键盘及刷新，零车、重复标识及十车被构建校验拒绝。 |
| 阅读 | 320 至 1920 像素范围内抽查 21 个宽度，中文、英文和中英对照均无页面横向溢出。两车的 16 个章节缩图正常。关闭脚本仍可访问图文与链接。 |
| 三维工坊 | 首页不请求三维工坊脚本或模型。M5 的 449 个零件映射到 35 个阅读小节，18 节课程、车漆、放大、双语跳转、911 水平对置课程及返回入口通过。 |
| 构建 | 31 个页面共检查 2,194 个站内引用。重复生成首页结果一致，Python 与 JavaScript 语法检查通过。 |

复现可在项目根目录启动本地静态服务，按实际地址运行以下命令。

```sh
python scripts/build_vehicle_atlas.py
python scripts/vehicle_atlas_harness.py --capacity
python scripts/vehicle_atlas_harness.py --capacity --mobile
python scripts/vehicle_atlas_harness.py --base http://127.0.0.1:8000/ --full
python scripts/vehicle_atlas_harness.py --base http://127.0.0.1:8000/ --mobile
python scripts/vehicle_atlas_harness.py --base http://127.0.0.1:8000/ --legacy
```

## 冷启动复验

在两个独立浏览器环境分别进入原理首页和车型详解，避免将内存缓存命中误算作网络下载。原理首页首批仅请求 911 拆解图和车身示意图，直接打开车型详解时不请求拆解、透视或整车大图。桌面、手机、九车、返回与旧锚点复验通过。回归检查已纳入 scripts/vehicle_atlas_harness.py。
