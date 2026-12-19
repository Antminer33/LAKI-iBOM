const strings=Object.fromEntries(`
assembly|Монтаж|Assembly|装配
qc|Контроль|Inspection|质检
verify|Сверка|Compare|核对
export|Экспорт|Export|导出
eng|Инженер|Engineering|工程版
factory|Производство|Factory|生产版
front|Верх|Top|顶层
back|Низ|Bottom|底层
both|Обе стороны|Both|双面
expand|Развернуть|Expand|展开
shrink|Свернуть|Collapse|收起
backList|К списку BOM|Back to BOM|返回物料表
prevPart|Предыдущая позиция|Previous part|上一个元件
nextPart|Следующая позиция|Next part|下一个元件
divider|Ширина BOM. Двойной щелчок возвращает исходный размер|BOM width. Double-click to reset|调整物料表宽度，双击重置
pads|конт. пл.|pads|个焊盘
items|Компоненты|Components|元件
groups|Группировать|Group|分组
layers|Отображение|Display|显示
net|Площадки цепи|Net pads|网络焊盘
silk|Маркировка|Silkscreen|丝印
refs|Обозначения|References|位号
bodies|Корпуса|Bodies|封装外形
pin|Метка вывода 1|Pin 1 markers|1 脚标记
rotate|Повернуть|Rotate|旋转
fit|Вписать активную сторону|Fit active side|适合当前板面
find|Поиск по позиции, номиналу, MPN или LCSC|Search reference, value, MPN or LCSC|搜索位号、参数、MPN 或 LCSC
ref|Поз.|Ref|位号
value|Номинал|Value|参数
footprint|Корпус|Footprint|封装
qty|Кол-во|Qty|数量
side|Сторона|Side|板面
state|Статус|Status|状态
pending|Ожидает|Pending|待检
placed|Установлено|Placed|已贴装
pass|Проверено|Passed|合格
fail|Дефект|Defect|不合格
checked|Проверено|Passed|合格
selected|Выбрано|Selected|已选
parts|к монтажу|to fit|待装配
all|Все|All|全部
empty|Ничего не найдено|No matches|无匹配项
excluded|Вне BOM|Excluded|不计入 BOM
dnp|Не ставить|Do not fit|不贴装
later|Вне этапа|Other stage|其他阶段
stage|Этап|Stage|阶段
full|Все этапы|All stages|全部阶段
setup|Настроить этапы|Edit stages|设置阶段
stageTip|Одна строка на этап. Укажи имя, знак = и позиции через пробел. Остальные останутся в общей сборке. Исходная плата не изменится.|One line per stage. Enter a name, = and space-separated references. Other parts stay in the full build. The PCB remains unchanged.|每行一个阶段。输入名称、等号和用空格分隔的位号。其余元件仅在完整装配中显示。不会修改原始 PCB。
save|Сохранить|Save|保存
close|Закрыть|Close|关闭
reset|Сбросить|Reset|重置
note|Комментарий проверяющего|Inspector’s note|质检备注
photo|Добавить фото|Add photo|添加照片
remove|Удалить фото|Remove photo|移除照片
qcHint|Статус ставится отдельно для каждой позиции. Для передачи отметок сохрани отчёт QC.|Each position is checked individually. Export the QC report to share your marks.|请逐个检查位号，导出质检报告以共享记录。
checkHint|Нажми на строку или компонент на плате|Select a row or a part on the board|选择一行或板上的元件
exportQC|Отчёт QC с фото|QC report with photos|带照片的质检报告
importQC|Загрузить отчёт QC|Load QC report|加载质检报告
serial|Серийный номер платы|Board serial number|电路板序列号
switch|Открыть|Open|打开
verifyTip|Сравни готовые файлы с выбранным этапом. Для XLSX читается первый лист. POS по умолчанию в мм, X вправо, Y вверх, угол против часовой стрелки. Поправки поставщика сверяй отдельно.|Compare files against the selected stage. XLSX uses the first sheet. Default POS in mm, X right, Y up, counterclockwise angles. Check vendor offsets separately.|将文件与所选阶段进行核对。XLSX 仅读取第一个工作表。默认坐标为毫米，X 向右、Y 向上、逆时针旋转。请另核对工厂偏移。
baseline|Предыдущая ревизия LAKI|Previous LAKI revision|上一版 LAKI
review|Требует внимания|Needs review|需确认
ok|Расхождений в проверенных полях нет|No differences in checked fields|已核对的字段一致
noInput|Внешние файлы ещё не загружены|No external files loaded|尚未加载外部文件
extra|Лишняя позиция|Unexpected reference|多余位号
missing|Нет позиции|Missing reference|缺少位号
duplicate|Повтор позиции|Duplicate reference|重复位号
changed|Изменено|Changed|已更改
new|Добавлено|Added|新增
removed|Удалено|Removed|已移除
blank|Не заполнено|Missing|未填写
badFile|Не удалось прочитать файл. Проверь формат, заголовки и ревизию.|Cannot read file. Check format, headers and revision.|无法读取文件。请检查格式、表头和版本。
badRef|Повтор или неверное обозначение. Проверь PCB или список этапов.|Duplicate or invalid reference. Check the PCB or stage list.|位号重复或无效。请检查 PCB 或阶段列表。
confirmQC|Заменить текущие отметки данными отчёта?|Replace current inspection data with this report?|使用此报告替换当前质检记录？
storage|Память браузера недоступна или заполнена. Сохрани отчёт QC.|Browser storage unavailable or full. Export the QC report.|浏览器存储不可用或已满，请导出质检报告。
outputDir|При запуске из KiCad полная комплектация сохраняется рядом с платой в папке LAKI iBOM. Файлы, выгруженные вручную, сохраняет браузер.|KiCad saves the full build in LAKI iBOM beside the PCB. Manual exports use your browser’s download location.|KiCad 将整板装配文件保存在电路板旁的 LAKI iBOM 文件夹中。手动导出使用浏览器下载目录。
noPackage|Есть повторяющиеся или неназначенные обозначения. Создана только инженерная карта. Остальные файлы относятся к прошлой выгрузке. Исправь обозначения в KiCad и запусти плагин снова.|Duplicate or unassigned references. Only the engineering map was generated. Any other files are from an earlier export. Fix the designators and run again.|位号重复或未分配。仅生成了工程版地图，其他文件属于先前的版本。请修改位号并重新运行插件。
exportTip|Выгрузка включает весь выбранный этап, независимо от поиска и стороны. POS содержит координаты опорных точек KiCad. Проверь ориентацию деталей у сборщика.|Exports cover the entire selected stage, regardless of search or side. POS uses KiCad footprint origins. Check part orientation with the assembler.|导出所选阶段的所有元件，不受搜索和板面筛选影响。坐标采用 KiCad 封装原点。请与贴片厂确认方向。
factoryHTML|Карта для завода · 中文|Factory map · 中文|工厂装配图 · 中文
safe|Без дорожек, имён цепей, ссылок на документацию и внутренних отметок QC. Включает видимую маркировку, корпуса и артикулы.|Omits tracks, net names, datasheet links and private QC. Includes visible silkscreen, packages and part numbers.|不含走线、网络名称、数据手册链接和内部质检记录。包含可见丝印、封装和料号。
pack|Комплект для сборки|Assembly package|装配文件包
print|Печать карты / PDF|Print map / PDF|打印装配图 / PDF
snapshot|Данные ревизии|Revision data|版本数据
origin|Начало координат|Coordinate origin|坐标原点
abs|Лист KiCad|KiCad page|KiCad 图纸
aux|Сверловка / размещение|Drill / place|钻孔 / 贴装
angle|Угол|Angle|角度
design|По плате|On PCB|电路板
file|В файле|In file|文件
check|Проверка|Check|检查
allSides|Обе стороны|Both sides|双面
none|Нет|None|无
theme|Сменить тему|Toggle theme|切换主题
zoom|Приблизить|Zoom in|放大
unzoom|Отдалить|Zoom out|缩小
unit|мм|mm|毫米
mask|Минимальный набор для сборки. Проверь DNP и полярность по документации.|For assembly review. Confirm DNP and polarity against documentation.|仅用于装配核对。请按文档检查不贴装元件和极性。
labels|Позиции|References|位号
part|Компонент|Component|元件
maker|Производитель|Manufacturer|制造商
filter|Фильтр|Filter|筛选
clear|Очистить|Clear|清除
openData|Даташит|Datasheet|数据手册
tolerance|Допуск сверки ±0,05 мм и ±0,1°|Comparison tolerance ±0.05 mm and ±0.1°|比较公差 ±0.05 毫米和 ±0.1°
marked|Назначено|Assigned|已分配
approx|Упрощённое отображение|Simplified geometry|简化显示
from|Было|Before|之前
now|Стало|After|之后
summary|Сводка проверки|Inspection summary|质检汇总
tag|Идентификатор сборки|Build ID|装配编号
bothFiles|Сверяются только загруженные файлы и распознанные поля.|Only loaded files and recognized fields are checked.|仅核对已加载文件中可识别的字段。
sideScope|Стороны для сверки|Sides to compare|核对板面
posScope|Только SMD в POS|SMD only in POS|坐标仅含贴片件
results|Результаты сверки|Comparison results|核对结果
skipped|Вне этапа / DNP|Other stage / DNP|其他阶段 / 不贴装
`.trim().split('\n').map(s=>{let [k,...a]=s.split('|');return [k,a]}))
let lang=0
function t(k){return strings[k]?.[lang]??k}
function esc(s){return String(s??'').replace(/[<>"'&]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const D=JSON.parse($('#boardData').textContent), engineer=D.mode==='engineer'
lang=engineer?0:2
const fmt=n=>Number(n).toFixed(2), getRef=r=>D.parts.find(p=>p.r===r)
const cspText=obj=>JSON.stringify(obj).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026')
const grouped=(arr,key)=>{let o=new Map;for(let p of arr){let k=key(p);if(!o.has(k))o.set(k,[]);o.get(k).push(p)}return [...o.values()]}
const groupKey=p=>JSON.stringify([p.v,p.m,p.maker,p.l,p.fp,p.s,p.kind,p.dnp,p.skip,p.stage])

