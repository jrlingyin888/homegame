# 小满的生活小镇

**克隆后双击 `release/小满绘本版试玩.html` 就能离线玩。** 这个文件已经包含游戏和素材，无需安装 Node.js、Blender 或启动本地服务器。

## 在另一台电脑上打开

使用有仓库访问权限的 GitHub 账号，在终端运行以下命令。

```sh
git clone https://github.com/jrlingyin888/homegame.git
cd homegame
```

在文件管理器中进入 `release` 文件夹，双击 **小满绘本版试玩.html**。macOS 也可以在项目根目录运行 `open "release/小满绘本版试玩.html"`。后续在项目目录运行 `git pull --ff-only` 即可获取更新。

游戏进度保存在浏览器本地，换电脑后会从新的小镇开始。继续在原电脑使用相同的浏览器和文件路径，原来的作物、物品和做菜进度会保留。

![小满的生活小镇全景](preview/town/panorama.jpg)

[小镇玩法、第一天的亲子路线及模拟边界](docs/小满的生活小镇.md)

## 怎么玩

- 点空地走过去，点实物互动。按住拖动可以转动视角和调整俯视角度，双指或加减键可以缩放。点「回全景」看整个镇。下方六个地点可以直接到达附近，最上方的小按钮可以找到附近实物。也能打开地图找人和店铺。
- 左上角时钟打开当天可做的事。点饭碗去餐桌，点水杯喝水，点闪电去卧室，点肥皂去洗澡。荷包里有进出账记录。点「随身篮」拿种子和查看食材。想听说明可以点「听一听」。
- 从家中点击「二楼」「阁楼」切换房间，也可以走到楼梯上下楼。菜地要自己选种、播种、浇水，想多收一份可以用落叶堆肥。跳格子、踢球、摸猫和坐下直接点实物，想去别处就点别处。
- 点摊位上的东西放进篮子，点篮中商品可放回，付款才会扣钱。点集市的小推车接当日订单，按份装好，算出找零就会收到货款。零卖只卖随身篮里的收成，家中食材需要先取出。
- 菜谱可以直接使用厨房菜篮、冰箱和随身篮里的食材。每次做完菜有两小份。做完后点餐桌选择吃多少。弄脏手时先洗手。没有零钱也能喝水、吃家里的白粥。
- 进度保存在当前浏览器。现实隔天再开，家人会帮忙照看田地和动物。设置里能开关朗读、音效或重新开始。重开需要二次确认。不支持 WebGL 时使用旧院子的画册底图，通过地点按钮进入新增区域的互动，无法自由走路、转动和观看新楼房外观。

## 源码与验证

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
node tools/bundle.cjs --variant-2d
node tests/expanded-world-browser.cjs
node tests/town-browser.cjs
TOUCH_TOWN=1 node tests/town-browser.cjs
```

浏览器回归使用 Playwright Chromium。可用 `PLAYWRIGHT_MODULE` 指定 playwright-core 位置，`CHROME_BIN` 指定 Chrome 或 Chromium 可执行文件，`SCREENSHOT_DIR` 指定已有的截图目录。`TOUCH_TOWN=1` 会关闭 WebGL，验证手机触控画册后备流程。历史 3D 版页面和对应脚本留作比对。

Three.js r160 随包附带 MIT 许可证。食材和人物图集沿用院子版，新增的物品、状态和导航插图见 town-art.js。
