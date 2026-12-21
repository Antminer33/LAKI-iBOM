<p align="center">
  <a href="README.md"><strong>English</strong></a> · <a href="docs/README.ru.md">Русский</a> · <a href="docs/README.zh-CN.md">简体中文</a>
</p>

![LAKI iBOM — Interactive assembly maps for KiCad 11](docs/assets/cover.png)

<p align="center">
  <a href="https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/LAKI_iBOM_1.0.3_KiCad11.zip"><strong>Download for KiCad 11</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/Orbit_Engineer.html"><strong>Try the offline demo</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/Develop33-ru/LAKI-iBOM/releases/tag/v1.0.3">Release notes</a>
</p>

**LAKI iBOM** turns an open KiCad board into a searchable bill of materials, an interactive placement map and a separate package for the assembly team. The map is a self-contained HTML file. Anyone with a modern desktop browser can inspect a board offline, even at a workstation without KiCad.

## Try it on Orbit

Download the [engineering demo](https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/Orbit_Engineer.html), open it locally and choose **EN** in the top bar. Orbit is a fictional, unrouted layout with 29 fitted parts, one deliberately unpopulated resistor and four mounting holes.

1. Select **Both** and search for `100nF`. Click the grouped row to light up all six capacitors.
2. Zoom in on the bottom side. The top view stays put. Find **R9** and check its dashed do-not-fit outline.
3. Clear the search and select **U1 → Expand**. Inspect the 32 numbered pads, then step through parts with **←** and **→**. Press **Esc** to return to the list.

![Orbit with C1 through C6 selected on top and R9 marked do not fit on the mirrored bottom side](docs/assets/two-sides.svg)

*Illustrations use the viewer’s SVG renderer and the [Orbit example](examples/Orbit.kicad_pcb). The cover is concept artwork.*

## Install in KiCad 11

1. Download [LAKI_iBOM_1.0.3_KiCad11.zip](https://github.com/Develop33-ru/LAKI-iBOM/releases/download/v1.0.3/LAKI_iBOM_1.0.3_KiCad11.zip). Keep the ZIP intact. GitHub’s automatic source archives are for development.
2. In the **KiCad project manager**, open **Plugin and Content Manager → Install from File** and select that ZIP. If you have the earlier LAKI PCB package, confirm the update.
3. Enable the **IPC API** in the plugin preferences. Set a working Python 3.10+ interpreter and let KiCad install `kicad-python==0.9.3`. Initial dependency setup may need internet access.
4. Save the board once and keep one PCB open in the current KiCad instance. Click the mint **LAKI / iBOM** button in the PCB Editor or use **Tools → External Plugins → LAKI iBOM**.

The plugin reads a temporary copy of the current editor state, including unsaved edits. It leaves the board file untouched. Run it again to refresh the snapshot.

## From design review to the bench

| Task | What to do |
| --- | --- |
| Find a part | Search by reference, value, footprint, manufacturer, MPN or LCSC code. Drag the divider to resize the BOM. |
| Check a build stage | In the engineering map, open **Edit stages** and enter one group per line, such as `Prototype = U1 C1 C2`. Choose the stage before exporting. |
| Compare files | Load BOM and placement CSV or XLSX files, or a previous revision JSON. Review missing references, differences in recognized fields and placement changes. |
| Inspect a unit | Choose **Inspection**, enter a serial number, mark parts as placed, passed or defective, and attach photos or notes. Export QC JSON before moving to another computer. |

![Numbered LQFP pads for U1 and a sample inspection record for a single board](docs/assets/inspector.svg)

## What the plugin writes

For `Orbit.kicad_pcb`, the plugin creates a sibling folder named `LAKI iBOM`.

| File | Purpose |
| --- | --- |
| `Orbit_Engineer.html` | Engineering map with pad nets, part links where available, stages and revision comparison. Opens in Russian. |
| `Orbit_Factory.html` | Shop-floor map. Opens in Simplified Chinese and supports English and Russian. |
| `Orbit_BOM.xlsx` | Grouped parts and quantities. Missing MPN and LCSC fields are highlighted. |
| `Orbit_POS.csv` | Placement origins, board sides and angles for included parts. |
| `Orbit_Assembly.zip` | Factory HTML, BOM in XLSX and CSV, POS, DNP list and bilingual handoff notes. |

The automatic export covers **all stages**. For one stage, select it in the engineering map and use **Export**. Manual downloads follow browser settings. Changed output sets are backed up in `History/`. An identical run keeps the existing files.

> [!IMPORTANT]
> Review the **Assembly ZIP** before sharing it. The factory map omits pad net names, datasheet links and private QC records. It still shows board geometry, visible silkscreen, references and component details, including DNP parts. Keep the engineering map and history private. Generate Gerbers and drill files separately.

### Placement conventions

POS uses the KiCad sheet origin in millimetres, **X right, Y up, counterclockwise rotation**. The inspector displays editor coordinates with Y down. Comparison flags differences above 0.05 mm per axis or 0.1°. Confirm orientation, polarity and machine offsets with your assembler. The pin-one marker is a visual aid. Both maps omit routed tracks and vias, and simplify unusual pads, curves and typography.

## Run from source

The file-based generator uses Python’s standard library. The IPC dependency is only needed when connecting to the editor.

```sh
python3 src/laki.py examples/Orbit.kicad_pcb --no-open --out build/orbit
python3 build.py LAKI_iBOM_1.0.3_KiCad11.zip
```

Read the [development and test notes](docs/DEVELOPMENT.md) or [report an issue](https://github.com/Develop33-ru/LAKI-iBOM/issues). Include your KiCad version, OS, browser and a minimal example you can share publicly.

**Compatibility** · Plugin launch and export tested on macOS with KiCad 11. Windows and Linux are declared in the manifest and await platform verification.

**License** · [MIT](LICENSE)

This license covers the LAKI iBOM plugin code only. No rights to PCB designs, BOMs, production data or inspection results are granted by this license.
