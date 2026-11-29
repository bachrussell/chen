# 动画页本地依赖

这些文件用于减少动画打开时对公共 CDN 的依赖，并让多个动画复用浏览器缓存。于 2026-10-04 保存；保持网站原先使用的版本，未升级或修改库代码。

| 目录 | 版本及内容 | 许可 | 使用页面 |
| --- | --- | --- | --- |
| `three-0.160.0` | Three.js 0.160.0 原版 ESM 压缩构建、OrbitControls、RoomEnvironment、MarchingCubes 及 Line2/LineGeometry/LineMaterial/LineSegments2/LineSegmentsGeometry | MIT，见目录内 `LICENSE` | 地磁、交流电发电机、电场线和等势面、传送带物理仿真 v1 |
| `three-r128` | Three.js r128（npm 0.128.0）原版 UMD 压缩构建 | MIT，见目录内 `LICENSE` | 马吕斯定律 |
| `dat.gui-0.7.9` | dat.gui 0.7.9 原版压缩构建 | Apache-2.0，见目录内 `LICENSE` 及脚本版权头 | 马吕斯定律 |

`provenance.json` 记录每个文件的下载地址、版本、字节数和 SHA-256。Three.js 0.160.0 的文件来自版本固定的 jsDelivr npm URL；r128 和 dat.gui 脚本来自页面原先使用的 cdnjs URL。许可证来自相同版本的 npm 包。

已递归检查各页面静态及动态导入的依赖图，完整记录在 `provenance.json` 的 `moduleGraph` 中。`OrbitControls.js`、`RoomEnvironment.js` 和 `MarchingCubes.js` 只导入 `three`；Line2 的 LineSegments2/LineGeometry/LineMaterial 以及 LineSegmentsGeometry 相对导入均已补齐，保留上游目录结构。页面 `importmap` 将 `three` 映射到本地 `build/three.module.min.js`，并将 `three/addons/` 映射到本地 `examples/jsm/`。

Google 字体样式在相关动画页改为非阻塞加载，页面继续使用原有系统字体回退；无脚本环境通过 `noscript` 保留原字体样式。FontAwesome、MathJax、Tailwind 以及地磁的远程地球纹理保持原路径。

浏览器阻止 `file://` 页面的本地 ESM 导入，因此四个使用 Three.js 0.160.0 的动画页在加载模块之前按协议生成 `importmap`：HTTP 网站和 Tauri 使用本地依赖；直接双击 HTML 打开时保留该页面原先的固定版本 CDN 地址及其跨域访问行为。双击打开这四页仍需联网，完整离线运行请使用本地 HTTP 服务或 Tauri。r128 和 dat.gui 的传统脚本可以直接从本地文件加载。

网站部署和桌面构建时需保留整个 `assets/vendor` 目录。新增 Three.js addon 前，请检查其导入依赖并保存相应文件与许可，不要只复制最外层脚本。
