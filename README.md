# FormRecall CAD Workbench · 参数化建模工作台

An offline browser tool for turning a rectangular or circular profile into a triangle mesh. Change dimensions, rotate the preview and export ASCII STL. This is the public subset of a larger CAD workstation project.

这是完整工作台中可独立运行的建模模块。输入截面尺寸和拉伸高度，在本地预览并导出 STL。示例无需登录、联网或安装建模引擎。

## Quick start · 快速使用

1. Choose **Code → Download ZIP**, extract the folder and open **index.html** in a modern browser. Keep **mesh.js** beside it.
2. Select 矩形 (rectangle) or 圆形 (circle). Set dimensions in millimetres from 0.01 to 10,000. The rotation slider changes only the view.
3. Choose **导出 STL**. STL has no unit metadata. Select millimetres when importing.

下载并解压整个仓库，双击 index.html。矩形默认尺寸为 80 × 50 × 25 mm，导出 12 个三角面。圆形输入直径和高度，使用 64 边形近似，导出 252 个三角面。导入其他软件时请选择毫米。导出前请自行核对尺寸和精度。

## Architecture · 技术结构

| File | Role |
| --- | --- |
| index.html | Parameter controls, orthographic SVG preview and local download |
| mesh.js | Profile extrusion, cap triangulation, face normals and ASCII STL serialization |
| engine.mjs | Optional Node.js adapter for trusted local .aimodel projects on Windows |
| test.mjs | Mesh topology, numeric validation and adapter input checks |

The browser demo runs independently of the adapter. For the adapter, set FORMRECALL_HOME to a compatible installation containing runtime/base/formrecall-engine-host.exe and its dependencies. Import buildProject from engine.mjs and pass a trusted project object or JSON string. The adapter uses a temporary directory and reads available GLB, STL and OBJ outputs as base64. The native build path has not been validated in this distribution.

可选引擎接口需要自行安装兼容的 Windows 运行环境，仅用于可信项目。公开版不包含第三方引擎、工业图纸、客户数据或原工作台的项目资源库。

## Tests · 测试

With Node.js 20 or later, run the following from the repository root. No npm packages are needed.

```sh
node --test test.mjs
```

## Roadmap · 后续计划

- Check exported dimensions against reference models. 增加导出尺寸回归测试。
- Make circle resolution configurable. 支持调整圆形截面的细分精度。
- Add synthetic fixtures for native adapter testing. 使用合成样例测试引擎接口。

For bug reports, include the shape, dimensions, browser and expected result. Please keep confidential drawings and proprietary projects out of public issues.
