<p align="center">
  <a href="../README.md">English</a> · <a href="README.ru.md">Русский</a> · <strong>简体中文</strong>
</p>

![LAKI iBOM — 适用于 KiCad 11 的交互式装配图](assets/cover.png)

<p align="center">
  <a href="https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/LAKI_iBOM_1.0.3_KiCad11.zip"><strong>下载插件</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/Orbit_Factory.html"><strong>体验中文版工厂装配图</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/Develop33-ru/LAKI-iBOM/releases/tag/v1.0.3">版本说明</a>
</p>

**LAKI iBOM** 将 KiCad 中打开的 PCB 转换为交互式装配图、物料清单和贴装坐标文件。工程师可以核对 BOM 和坐标，装配人员可以按位号查找元件，质检人员可以按单板序列号记录缺陷并附上照片。装配图是独立的 HTML 文件，使用现代桌面浏览器即可离线查看，无需在工位上安装 KiCad。

## 用 Orbit 样板体验装配流程

下载 [Orbit_Factory.html](https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/Orbit_Factory.html)，保存到本地后用浏览器打开。样板包含 29 个待装元件、1 个不贴装位号和 4 个安装孔。

1. 选择**双面**，搜索 `100nF`，点击分组行。顶层的 6 个电容会同时高亮。
2. 放大底层，顶层的比例保持不变。找到虚线框中的 **R9**，该位置不贴装。
3. 清除搜索条件，选择 **U1 → 展开**，核对 32 个焊盘的编号。使用 **←** 和 **→** 切换元件，按 **Esc** 返回物料表。

![Orbit 正反面装配图，顶层选中 C1 至 C6，底层 R9 标记为不贴装](assets/two-sides.svg)

*图中的焊盘和封装由插件根据 [Orbit 示例文件](../examples/Orbit.kicad_pcb) 绘制。封面为概念插图。示例使用虚拟料号，未布线，仅供演示，请勿投产。*

## 在 KiCad 11 中安装

1. 下载 [LAKI_iBOM_1.0.3_KiCad11.zip](https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/LAKI_iBOM_1.0.3_KiCad11.zip)，保留 ZIP 格式。GitHub 自动生成的 **Source code** 压缩包仅供开发使用。
2. 在 KiCad 主窗口中打开 **Plugin and Content Manager → Install from File**，选择上述 ZIP 文件。已安装 LAKI PCB 的用户可直接确认更新。
3. 在插件首选项中启用 **IPC API**，选择可用的 Python 3.10 或更高版本，等待 KiCad 安装 `kicad-python==0.9.3`。首次安装依赖项时可能需要联网。
4. 至少保存一次 PCB，并确保当前 KiCad 实例中仅打开一块 PCB。点击 PCB 编辑器工具栏上的绿色 **LAKI / iBOM** 按钮，或选择 **Tools → External Plugins → LAKI iBOM**。

插件读取当前编辑状态的临时副本，其中包括尚未保存的修改。原始 PCB 文件保持不变。再次点击插件按钮即可更新装配图。

## 工程核对与质量检验

| 任务 | 操作 |
| --- | --- |
| 查找元件 | 按位号、参数、封装、制造商、MPN 或 LCSC 料号搜索。拖动分隔线可调整物料表宽度。 |
| 分阶段装配 | 在工程版中打开**设置阶段**，每行输入一个组，例如 `试产 = U1 C1 C2`。导出前选择所需阶段。 |
| 核对工厂文件 | 在**核对**中加载 CSV 或 XLSX 格式的物料表和坐标文件，也可加载上一版的 JSON 文件。检查缺失位号、已识别字段的差异及坐标变化。 |
| 记录检验结果 | 打开**质检**，填写单板序列号，标记已贴装、合格或不合格，添加备注和照片。交接前导出 QC JSON 文件。 |

![U1 焊盘编号与按单板序列号记录的质检示例](assets/inspector.svg)

## 输出文件

插件在 `Orbit.kicad_pcb` 所在目录下创建 `LAKI iBOM` 文件夹。

| 文件 | 用途 |
| --- | --- |
| `Orbit_Engineer.html` | 工程版，默认俄语。可切换中文，查看焊盘网络、已有的数据手册链接，设置装配阶段并比较版本。 |
| `Orbit_Factory.html` | 工厂版，默认简体中文，可切换英语和俄语。 |
| `Orbit_BOM.xlsx` | 分组物料清单及数量。缺少 MPN 或 LCSC 料号的单元格会高亮显示。 |
| `Orbit_POS.csv` | 贴装基准点坐标、板面和旋转角度。 |
| `Orbit_Assembly.zip` | 工厂版装配图、XLSX 和 CSV 物料表、坐标文件、不贴装清单及中英文说明。 |

自动生成的文件覆盖所有装配阶段。若只需某一阶段，请在工程版中选择对应阶段并点击**导出**。手动导出使用浏览器下载目录。内容变化时，上一套文件会备份到 `History/`。内容不变时不会生成重复文件。

> [!IMPORTANT]
> 发送前请核对 **Assembly.zip**。工厂版移除了焊盘网络名称、数据手册链接和内部质检记录，仍包含板框、可见丝印、位号、元件信息和不贴装位置。请妥善保管工程版和历史文件。Gerber 和钻孔文件需另行生成。

### 坐标与使用限制

POS 以 KiCad 图纸原点为基准，单位为毫米，X 轴向右，Y 轴向上，逆时针为正。元件详情显示编辑器坐标，其中 Y 轴向下。单轴差异超过 0.05 mm 或角度差异超过 0.1° 时会提示。请与贴片厂核实设备原点、角度补偿和元件极性。1 脚标记仅供参考。两种装配图均隐藏走线和过孔。特殊焊盘、曲线和字体采用简化绘制。

## 从源码运行

读取已保存的 PCB 文件只需 Python 标准库。

```sh
python3 src/laki.py examples/Orbit.kicad_pcb --no-open --out build/orbit
python3 build.py LAKI_iBOM_1.0.3_KiCad11.zip
```

[开发与测试](DEVELOPMENT.md) · [反馈问题](https://github.com/Develop33-ru/LAKI-iBOM/issues) · [MIT 许可证](../LICENSE)

已在 macOS 和 KiCad 11 上验证插件启动及导出功能。插件清单中还列出了 Windows 和 Linux，这两个平台有待实机验证。
