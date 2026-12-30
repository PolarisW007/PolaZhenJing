# 拆开 M5 · BMW F90 互动工坊

以 2018 款 BMW M5 F90 首发标准版为例。进入整车后可以拖动旋转、滚轮或双指缩放，单击实体或标注定位零件。悬架、制动可比较前后轮。作者标识为熾駒 Polaris。

## 打开

- 单文件版直接用支持 WebGL 2 的现代浏览器打开 `BMW-M5-F90.html`。断网时模型、贴图、零件说明、试车和测验都可用。宝马视频和技术文献是外部链接。
- 源码包解压后打开 `AutoIndustry/m5-lab/index.html`，本地文件入口会使用包内的 `dist/workshop.js`。HTTP 自动画质首次使用快速车模，整车可交互后再补齐精细版或手机轻量版。模型可续传，缓存命中后直接使用对应档位。手动选择画质时直接加载所选版本。
- 作为 PolaZhenJing 子目录使用时，入口是 `/PolaZhenjing/AutoIndustry/m5-lab/index.html`。站点只需静态文件服务。无需数据库、API 密钥、外部页面嵌入或模型推理服务。
- 浏览器内保存收藏和已答对的课程。本机文件与网站的存储空间相互独立。关闭浏览器的本地存储会影响进度保存。

默认车漆为宝石青（475）。用调色盘切换十种颜色。`#paint=C1K` 与旧链接 `#paint=0` 均对应滨海湾蓝。`#view=top` 查看封闭机盖，`#open=hood` 打开发动机舱。

## 操作路线

| 想看什么 | 操作 | 可直接加到入口后的片段 |
| --- | --- | --- |
| 整车拆开 | 整车探索 → 拆解 → 按总成或逐件，调整间距 | `#mode=explode&gap=82` |
| 单缸做功 | 做功 → 只看 1 号缸，拖动进度控制曲轴转角 | `#scene=v8&cyl=1&at=2500` |
| 八缸点火 | 做功 → 点击点火顺序，定位相应缸的做功起点 | `#scene=v8&at=3750` |
| 排气与进气 | 增压 → 单看一台增压器 → 放大同轴叶轮 | `#scene=boost&turbo=1&rotors=1&at=4500` |
| 变速箱 | 换挡 → 选挡位，调输入转速 | `#scene=shift&gear=8&rpm=4800&at=6800` |
| 前后轴分配 | 四驱 → 4WD、4WD Sport、2WD | `#scene=drive&axles=2WD&at=7600` |
| 比较前后制动 | 制动 → 后轮，再点制动钳活塞 | `#scene=brake&wheel=rear&at=4900` |
| 五连杆运动 | 过坎 → 后桥，调整减速带高度 | `#scene=bump&wheel=rear&at=6860` |
| 连杆与轴瓦 | 图鉴 → 搜索连杆，选择 7 号缸 → 分解 | `#part=rod&slot=6&detail=kit` |

`at` 是课程时间轴的万分比，带该参数会停在指定位置。`slot` 按零开始计数。点击面板的链接按钮可以复制课程、零件或安装位置，在另一台设备访问本地版时要同时提供 HTML 文件。

## 维护

以下命令均从包含 `AutoIndustry` 与 `scripts` 的目录执行。HTTP 开发时只需启动静态服务。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory AutoIndustry/m5-lab
```

修改源码后重新生成离线入口。构建时使用 Node.js、esbuild 0.28.1 和 Python 3。只有运行浏览器验收时才需要 Playwright 与 Chromium。

```sh
npm install --no-save --no-package-lock --prefix .m5-tools esbuild@0.28.1
python3 scripts/m5_workshop/build.py --esbuild .m5-tools/node_modules/.bin/esbuild --output BMW-M5-F90.html
python3 -m pip install playwright==1.60.0
python3 -m playwright install chromium
python3 scripts/m5_workshop/check.py --offline BMW-M5-F90.html --evidence m5-check
```

构建同时更新 `AutoIndustry/m5-lab/dist/workshop.js`。浏览器测试会临时启动本地服务并用独立浏览器配置测试精细模型、轻量模型、各部件及运动、图片导出、课程、移动布局和离线运行。测试只在测试浏览器拦截的两个响应中加入模型访问句柄，不修改交付代码。

| 文件 | 职责 |
| --- | --- |
| `app.js`、`lessons.js`、`reference.js` | 导航、课程、测验、状态链接与原厂参考 |
| `studio.js`、`world.js`、`batches.js` | WebGL 视图、灯光与材质、拾取、试车、环境与合批 |
| `car.js`、`mechanics.js`、`assembly.js` | 模型装配、单位与运动、重复件配对、按总成与逐件拆解 |
| `shell.js`、`engine.js`、`air.js`、`drive.js` | 车身与座舱、V8、双涡轮与排气、变速箱和驱动系统 |
| `chassis.js`、`systems.js`、`amenities.js` | 车轮、悬架与制动、热管理、电气控制和座舱细节 |
| `scripts/m5_workshop/verify.js` | 机械联动、可选位置、总成关系和课程引用校验 |

## 更新车型资源

如替换两档 GLB，使用相同的节点名、材质和轴心，并运行 `python3 scripts/m5_workshop/startup.py AutoIndustry/m5-lab`。此步骤需要 NumPy 和 meshoptimizer 0.25.0。它从两档车身重建 gzip 压缩的首屏 GLB 和 `model-files.js` 里的长度与版本。正式模型不删减，临时模型按部件保留轮廓、轮圈、车身外板及机盖。更换车身时同步更新由精细模型展厅视图导出的 `start.webp`。然后重新构建离线版并验收。已提供的文件可以直接运行。

## 模型和口径

- 原始车身及座舱为 [RES1N 的 2018 BMW M5 F90](https://sketchfab.com/3d-models/2018-bmw-m5-f90-5478e978bd634337adc8e3dc413fbfa3)，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。保留原作者和来源元数据。派生版本做了分组、缩放、轴距与轮距对齐、材质重建、重贴图、网格精简和活动部件拆分。保留素材轮圈。用 `factory_hood.py` 重新铺设封闭的 F90 机盖曲面，增加内侧加强结构。默认车漆为[宝石青](https://www.bmw.com.cn/content/dam/bmw/marketCN/common/all-models/specsheet-pdf/spec/2024/20240202/F90_M5_0722.pdf.asset.1706869065879.pdf#page=8)（[Black Sapphire Metallic，475](https://www.press.bmwgroup.com/canada/article/attachment/T0276857EN/399021#page=4)）。加载器会在首帧应用所选漆面。十种颜色是屏幕近似值，受环境光、材质与显示设备影响。
- 已包含处理好的两档 GLB，无需重新转换。若需从头重建，可使用[固定版本的源 GLB](https://raw.githubusercontent.com/adityarajwaini-commits/BMW-3D_MODEL/884b26d971941edd728ee6e2a8b0fc7af989e9c4/public/models/bmw.glb)。转换脚本先检查 SHA-256 为 `70fdb8224e77a8c73f191b35a98e03b2bf7d518d095b68fd042c219c3961b809`，其他版本的网格编号可能不同。另装 NumPy 2.3.5、Pillow 13.0.0 和 meshoptimizer 0.25.0，将其置于脚本可见的模块目录后执行 `python3 scripts/m5_workshop/prepare_shell.py SOURCE.glb AutoIndustry/m5-lab`。
- 交互框架、场景素材和公共界面资源来自 PolaZhenJing 现有汽车工坊。Three.js、Lucide 的许可文本随 `vendor` 和离线文件提供。[Poly Haven](https://polyhaven.com/) 的 Shanghai Bund、Victoria Sunset、Sunny Country Road、Asphalt 02 为 CC0。
- 车型资料来自 [BMW 首发说明](https://newsroom.bmwgroup.com/global/the-new-bmw-m5_20260722114152244)、[原厂数据表](https://newsroom.bmwgroup.com/global/download/532fbfa8-3331-4692-abda-1b9e4ec6cdd0/20260722114123374-696.pdf)、[技术说明](https://newsroom.bmwgroup.com/global/download/c12295cd-e38a-483d-a584-a1cfa07138a8/20260722114123264-776.pdf)、[北美发布资料中的制动器尺寸](https://newsroom.bmwgroup.com/americas/the-all-new-2018-bmw-m5-the-quintessential-high-performance-sedan)和 [ZF 八速变速箱](https://www.zf.com/products/en/cars/products_64238.html)。站点使用 600 PS 的公制口径。
- 机械内部按 F90 的布局、主要数据和工作关系重建。动画放慢了转速并放大微小间隙。连杆长度、管路细节、换挡离合器时序、路面与轮胎响应、四驱压紧程度为示意值。输入轴转速除以挡位传动比给出该挡稳态输出轴转速。四驱课不承诺固定的前后轴比例。
- 部件类别与可选位置包含总成、子件和同组零件。位置总数不能用作原厂装车总件数。未接入按 VIN 查询的 BMW ETK，不能据此订购零件或执行维修。
