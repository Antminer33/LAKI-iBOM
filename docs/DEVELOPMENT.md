# Building LAKI iBOM

[English](../README.md) · [Русский](README.ru.md) · [简体中文](README.zh-CN.md)

The Python entry point reads a PCB snapshot and produces two standalone HTML files. All CSS, JavaScript, the icon and the board data are embedded. The map opens from disk and needs no server. Following an external component link will open a supplier or datasheet website.

## Build and test

Use Python 3.10+ and Node.js 18+ from the repository root. The test runner uses only standard libraries.

```sh
python3 -B tests/check.py
python3 -B build.py LAKI_iBOM_1.0.3_KiCad11.zip
```

Install the resulting archive through KiCad's Plugin and Content Manager. The installed package declares `kicad-python==0.9.3`. The package ID remains `local.laki.pcb` so existing LAKI PCB installations can update in place. The command appears as **LAKI iBOM**.

To generate files without connecting to KiCad, pass an explicit board path.

```sh
python3 src/laki.py examples/Orbit.kicad_pcb --no-open --out build/orbit
python3 src/laki.py examples/Orbit.kicad_pcb --factory --no-open --out build/factory
```

The first command writes five files. The second generates only the factory map. Without `--out` the destination is `LAKI iBOM` next to the board. With no board argument the plugin reads KiCad's active PCB through IPC, requiring one open board with a saved path. The current IPC snapshot may include edits absent from the file on disk.

## How to change the viewer

| File | Responsibility |
| --- | --- |
| [laki.py](../src/laki.py) | IPC copy, PCB parsing, geometry, redaction and HTML generation |
| [assembly.py](../src/assembly.py) | Automatic CSV, XLSX and ZIP output, history and recovery |
| [app.js](../src/app.js) | SVG views, navigation, BOM, stages, export and inspection |
| [io.js](../src/io.js) | Browser import, comparison and download formats |
| [i18n.js](../src/i18n.js) | RU, EN and zh-CN strings |
| [style.css](../src/style.css) | Layout, responsive BOM, themes and print styles |
| [build.py](../build.py) | Toolbar artwork, metadata and local PCM package |

`tests/check.py` runs the generator on a temporary copy of Orbit and checks that automatic exports agree with each other. `tests/viewer.cjs` exercises the emitted JavaScript with a minimal DOM stub. This checks logic only. For a visual check, open each generated map in a desktop browser, select **Both**, try independent zoom and compare the unpopulated R9 with the grouped capacitors. To regenerate the documentation diagrams from Orbit, run the following after generating the maps.

```sh
node tests/viewer.cjs build/orbit/Orbit_Engineer.html --illustrate
```

## Before sharing a build

- Check the board revision and resolve duplicate or unassigned reference designators. Invalid references can leave an engineering map alongside older assembly files.
- Automatic exports cover all stages. Browser-only stage changes and QC notes do not modify the source PCB. Export QC JSON explicitly to move inspection records between browsers.
- CSV imports support UTF-8 comma, semicolon and tab delimiters. XLSX import uses the first worksheet. Compressed workbooks require a browser with `DecompressionStream` support for raw Deflate.
- A comparison covers recognized fields, references, sides, coordinates and angles. Confirm machine-specific offsets and verify orientation against the part drawing. A matching list does not certify electrical or manufacturing readiness.
- Report bugs with the operating system, exact KiCad version, browser and steps to reproduce on Orbit if possible. Do not post proprietary board files, production BOMs, customer data or inspection photos in public issues.
