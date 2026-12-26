# 小满的生活小镇

**[直接在线玩](https://jrlingyin888.github.io/homegame/)**，或双击 `release/小满的生活小镇.html` 离线玩。这个文件已经包含游戏、素材和音乐，无需安装 Node.js、Blender 或启动本地服务器。

## 在另一台电脑上打开

使用有仓库访问权限的 GitHub 账号，在终端运行以下命令。

```sh
git clone https://github.com/jrlingyin888/homegame.git
cd homegame
```

在文件管理器中进入 `release` 文件夹，双击 **小满的生活小镇.html**。macOS 也可以在项目根目录运行 `open "release/小满的生活小镇.html"`。后续在项目目录运行 `git pull --ff-only` 即可获取更新。

### 带走自己的小镇

1. 游戏会在当前浏览器自动保存。换电脑、换浏览器或在离线版与网页版之间切换前，点右上角齿轮，选「导出存档」。
2. 把下载的 JSON 文件带到另一台设备。进入游戏后，点齿轮选择「导入存档」，再选这份文件。
3. 核对天数、时间、年龄和零钱，点「确认导入」后才会覆盖当前进度。想保留两份进度，可以先取消，导出原有存档再导入。

存档保留小满的状态、篮子、作物、动物、烹饪步骤、当天活动和手记。旧版存档可以直接接着玩。新版存档也会记住储蓄罐、借阅记录、班级菜圃、朵朵的收藏和故事进度。导入后从导出时的游戏时间继续。声音和视角设置跟随设备。文件只在本机读取，损坏或版本不兼容的存档不会替换原进度。

![小满的生活小镇全景](preview/town/panorama.jpg)

[小镇玩法、第一天的亲子路线及模拟边界](docs/小满的生活小镇.md)

## 怎么玩

### 和同学一起上课

立体视角里点「学校」，小兔班可以上语文、数学课。点「换教室」可以去自然教室、美术室、音乐室和图书馆。每门课有三页内容，老师和同学会一起上课。

- 出门前在「书包屋」装好学习用品并拉上拉链。到了课桌，点物品或从书包往桌上拖。漏带的用品可以借，离开时归还。
- 点页码两侧的箭头或把箭头往书页中间拖。选铅笔、彩笔或橡皮在纸上写画，能撤销上一笔。页码、笔迹和答题星星随小镇存档一起保存。每科最多保存 320 笔，长线条会占用更多空间。
- 点「下课」后把桌上的物品逐件拖回书包，也可以点「帮我收好」。

### 开心乐园

底部「乐园」有童话广场、水上世界、飞行基地、冒险山谷、赛车小镇和萌宠花园。用摇杆、方向键或 WASD 和同学一起走，拖动场景转动视角，点设施乘坐。「游园图」也能直达全部 36 项乘坐设施和 6 个嘉年华摊位。

- 点同学名字可以换同伴。乘坐时点「看小满」切换近景。按提示依次按住方向和动力键收集印章，键盘可用左右方向键和空格。
- 嘉年华有套圈、投篮、飞镖打气球、打地鼠、捞鱼和翻牌。画册视角或浏览器无法使用 WebGL 时，点「乐园」可直接玩这些摊位。课堂和乘坐设施使用立体视角。

### 逛小镇

- 在立体视角用顶部的慢走、散步、快走和跑步调节步速。按住 Shift 也可以跑。点路边的自行车或「找单车」，小满会走过去骑上车。用方向键、WASD 或摇杆骑行，点「下车」就能继续逛小镇。
- 在「书包屋」挑款式，换配色、贴布和挂件，或自己画图。按上学日的天气和课表整理用品，拖动或点击拉链。点「背上去上学」骑过小桥，停稳后进校园。每次骑行到校更新一次课表，小镇日期按原来方式推进。还可以在书包屋选择「骑车送信」，或打开「动作册」看小满的动作。
- 新版沿用原线上小镇的本机存档。用设置导出的文件还会保存书包、画作和上学日进度。若在本地试玩版里设计过书包，先从那里的书包屋导出 JSON，再在新版设置里导入，确认后合并收藏。画册视角也能设计和整理书包。

- 点空地走过去，点实物互动。按住拖动可以转动视角和调整俯视角度，双指或加减键可以缩放。点「回全景」看整个镇。底部的地点按钮可以直接到达附近，最上方的小按钮可以找到附近实物。也能打开地图找人和店铺。
- 到「街坊」找绿屋顶的朵朵家，旁边红屋顶是林奶奶家。还可以送信、给小狗添水、画彩粉笔画、在长椅读绘本。回「我家」点「请邻居做客」，选林奶奶或朵朵来玩。
- 从朵朵家往东过小木桥，点「校园全景」看春芽小学。点「学校」直达小兔班，数学课和自然课都在这里。用「地图 → 教学楼里面」选两层楼的六个房间。
- 点底部星星「生活」选[十二件小事](docs/小满的生活小镇.md#十二件小事)，或打开「小黄伞书签」。试着把学校借的绘本带回家，睡前接着读。
- 饿了、渴了只在状态栏标出。点饭碗去灶台，选「香米饭」从米缸舀米，淘洗、请大人煮熟、盛到餐桌。做好的饭菜在餐桌上，洗净手就能吃。小满困了会停下来小睡。
- 在家点「灶台 → 小鸭壶」，接水、和大人一起烧开晾温，再装进能装四杯水的随身壶。出门点上方的「饮水」，先倒进小花杯再喝。水喝完了回家重新烧。壶和杯子的状态随进度保存，旧存档第一次打开时都是空的。
- 在立体视角，按住金色圆圈里的壶把，先提起再往杯口倾斜，看到水流后稳住壶把。松手就停。握住锅铲，在锅里来回翻炒或画圈。番茄炒鸡蛋要先搅蛋液，翻炒后才能盛盘。可以点「先放下」退出当前动作，已经备好的食材留在灶台。键盘操作可用 Tab 选中物品，按住回车键帮忙。
- 在「我家 → 餐桌」把做好的饭菜装进双格饭盒，每格一份。可以点「饭盒和水壶一起放进书包」，也可以进「书包屋」选好饭盒和水壶，拉上拉链。到小兔班点「坐到我的课桌」，把饭盒和水壶从书包拖到课桌上，选一格饭菜送到嘴边，或往杯子里倒水，再端起杯子喝。门厅、小食堂及画册模式保留简易操作。食物和水量都跟随存档，空饭盒和空水壶需要回家补充。
- 背景轻音乐默认开启，第一次点击或按键后开始。点右上角的音符随时开关，切到后台会暂停。齿轮里还可以单独控制动作音效和朗读。
- 左上角时钟打开当天可做的事。点水杯查看剩余水量，点闪电去卧室，点肥皂去洗澡。荷包里有进出账记录。点「随身篮」拿种子和查看食材。想听说明可以点「听一听」。
- 从家中点击「二楼」「阁楼」切换房间，也可以走到楼梯上下楼。菜地要自己选种、播种、浇水，想多收一份可以用落叶堆肥。跳格子、踢球、摸猫和坐下直接点实物，想去别处就点别处。
- 点摊位上的东西放进篮子，点篮中商品可放回，付款才会扣钱。点集市的小推车接当日订单，按份装好，算出找零就会收到货款。零卖只卖随身篮里的收成，家中食材需要先取出。
- 菜谱可以直接使用厨房菜篮、冰箱和随身篮里的食材。每次做完菜有两小份。做完后点餐桌选择吃多少。弄脏手时先洗手。做柠檬水会用掉一杯随身壶里的水。把班级菜圃的收成交给食堂，可以领一份校园午餐。
- 进度保存在当前浏览器。现实隔天再开，家人会帮忙照看田地和动物。设置里能开关朗读、音效或重新开始。重开需要二次确认。不支持 WebGL 时自动切到画册视角。点老街和校园的插画地图、房间名或地点按钮就能玩，画册视角不支持自由走动和转动镜头。

![朵朵家和小木桥东岸的春芽小学](preview/town/campus.jpg)

## 源码与验证

正式版入口为 `index.html`，开发时用本地 HTTP 服务器打开。离线包和线上入口由同一份源码生成。Blender 角色工程和运行模型为 `assets/xiaoman-school.blend` 和 `assets/xiaoman-school.glb`，建模及动作脚本在 `tools/blender/school_model.py` 和 `school_motion.py`。

C 版有独立的试玩存档。先用 `release/小满 C 版动作预览.html` 看动作，再用 `release/小满 C 版试玩.html` 在院子里测试。Blender 工程为 `assets/xiaoman-c.blend`。

```sh
blender -b --python tools/blender/build_xiaoman.py -- --variant-c
node tools/bundle.cjs --variant-c
```

小满的骨骼和关键帧可在 `assets/xiaoman.blend` 中编辑。打开离线版的 `release/小满的动作预览.html` 可以近看角色并单独播放走路、做菜、种菜和坐卧动作。运行 Blender 的后台脚本可重建角色文件：

```sh
blender -b --python tools/blender/build_xiaoman.py
```

开发入口为 index.html；命令从本目录运行。运行游戏本身不需要 Node。

```sh
node --test tests/*.test.cjs
node tools/bundle.cjs --school
node tests/school-browser.cjs
TOUCH_TOWN=1 node tests/school-browser.cjs
node tests/packed-day-browser.cjs
STIR_FRY=1 TOUCH_TOWN=3d node tests/packed-day-browser.cjs
TOUCH_TOWN=1 node tests/packed-day-browser.cjs
node tests/school-provisions-browser.cjs
TOUCH_TOWN=1 node tests/school-provisions-browser.cjs
node tests/expanded-world-browser.cjs
node tests/town-browser.cjs
TOUCH_TOWN=1 node tests/town-browser.cjs
node tests/town-progress-browser.cjs
TOUCH_TOWN=1 node tests/town-progress-browser.cjs
node tests/campus-browser.cjs
TOUCH_TOWN=1 node tests/campus-browser.cjs
node tests/daily-browser.cjs
node tests/lesson-browser.cjs
TOUCH_TOWN=1 node tests/lesson-browser.cjs
node tests/park-browser.cjs
TOUCH_TOWN=1 node tests/park-browser.cjs
node tests/fair-browser.cjs
```

浏览器回归使用 Playwright Chromium。可用 `PLAYWRIGHT_MODULE` 指定 playwright-core 位置，`CHROME_BIN` 指定 Chrome 或 Chromium 可执行文件，`SCREENSHOT_DIR` 指定已有的截图目录。`TOUCH_TOWN=1` 在上学日测试中使用触控和 WebGL，在原有小镇测试中验证画册后备流程。随身午餐测试用 `TOUCH_TOWN=3d` 检查手机触控下的立体动作，用 `TOUCH_TOWN=1` 检查画册模式。校园与生活测试支持用 `TOWN_URL` 指定已部署的页面。历史 3D 版页面和对应脚本留作比对。

Three.js r160 随包附带 MIT 许可证。食材和人物图集沿用院子版，新增的物品、状态和导航插图见 town-art.js。
