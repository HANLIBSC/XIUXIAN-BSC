# 构建与复验 · Build and test

[问山](../README.md) · [Wenshan](../README.en.md) · [签名教程](SIGN.zh.md) · [Receipt guide](SIGN.en.md)

## 中文

### 只想玩

使用 Node.js 24、支持 WebGL 2 的桌面浏览器和可写的游戏目录。解压完整仓库后运行 `node start.mjs`。等本机地址出现后打开 [商路试游](http://127.0.0.1:5828/#trade)。首次启动从 `runtime/` 和 `art/` 装配约 300 MB 的 `play/index.html`，无需安装依赖、连接钱包或下载模型。更新仓库后运行 `node start.mjs --rebuild` 刷新网页。修改过源码请先执行下方的开发构建。

- 正式存档为仓库根目录的 `山河存档.json`。退出前等保存完成，停止服务后再复制备份。旧世界可能很大，启动时会读取存档并补算时间。请勿同时用两个进程打开同一份存档。
- 在支持本地文件的浏览器里单独打开 `play/index.html` 使用浏览器存储，和服务器存档分开。主网验签请用本机服务。试游按键与正式世界的区别见[游玩教程](PLAY.zh.md)。
- 端口被占用时可在 macOS 或 Linux 运行 `PORT=5853 WORLD=../other-world.json node start.mjs`。访问新端口会改变浏览器存储来源，原来的签印密钥不会跟过去。
- 服务只绑定 `127.0.0.1`。它信任本机客户端提供的一部分状态，包括位置。不要直接转发到公网，也不要把存档、浏览器数据或回执提交到仓库。

### 从源码开发

在仓库根目录依次执行下面的命令。`npm run build` 生成可玩的网页，`npm start` 运行源码服务。修改客户端后要重新构建并重启服务。准备可下载版本时运行 `npm run release`，它还会重新生成 `runtime/` 与 `runtime-server.mjs`。普通构建使用现有游戏资源，不需要 Blender、生成平台账号或素材原始工程。

## English

### Play the bundled edition

Use Node.js 24, a desktop browser with WebGL 2 and a writable folder. Run `node start.mjs` inside the extracted repository. Open the [trade preview](http://127.0.0.1:5828/#trade) when the local URL appears. The first run assembles about 300 MB in `play/index.html` from `runtime/` and `art/`. No package installation, wallet or remote model service is required. After updating the checkout use `node start.mjs --rebuild` to refresh the page from the bundled client. Rebuild from source first if you edited code.

- The server saves to `山河存档.json` at the repository root. Allow the save to finish, stop the server, then copy the file for backup. Large saves take time to load and catch up. Use a single server per save.
- Opening `play/index.html` directly in a browser that supports local files uses separate browser storage. Use the local service for mainnet verification. Previews are disposable. See the [play guide](PLAY.en.md).
- On macOS or Linux, `PORT=5853 WORLD=../other-world.json node start.mjs` selects another port and save. A new port is a new browser origin and will not have access to your previous seal key.
- The server binds to `127.0.0.1` and trusts some local client state, including position. Keep it local. Keep player files, browser data and receipts out of Git.

### Develop from source

Run these commands at the repository root. The build assembles a playable page. The start command runs the source server. Rebuild the client and restart the service after edits. Use `npm run release` to refresh `runtime/` and `runtime-server.mjs` as well. The normal build uses the included game assets. Blender, generative services and original authoring projects are optional.

```sh
npm ci
npm run build
npm test
npm start
```

## 可选复验 · Optional verification

`npm test` 在本地跑模拟、几何、动作、音效和签名测试。下面的检查会访问 BSC 主网，只做读取。第一项使用临时密钥，第二项在独立存档中测试签印和重启。请先停止占用 5918 端口的测试实例。

`npm test` runs local simulation, geometry, motion, audio and signature tests. The checks below contact BSC mainnet in read-only mode. The first uses an ephemeral key. The second tests issuance and restart in an isolated world. Use an available port for the probe, default 5918.

```sh
npm run release
node dev/receipt/live.mjs
node dev/receipt/server.mjs
```

桌面实机检查另需 Playwright 和 Chrome。保持本机服务开启，在另一个终端运行以下命令。按系统修改 Chrome 路径及图形后端。输出含本次试游回执，请留在本地。

The optional desktop check requires Playwright and Chrome. With the game running, use a second terminal. Adjust the Chrome executable and graphics backend for your system. Keep the generated preview receipt local.

```sh
npm install --no-save --package-lock=false playwright
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" GPU=metal BASE=http://127.0.0.1:5828/ OUT=qa node dev/receipt/desktop.cjs
```

## 复现验签字节码 · Reproduce the verification bytecode

只在复核 `src/mainnetCode.js` 时需要。使用空的同级目录。最后一行没有差异即表示与仓库一致。这个入口仅供只读验签，切勿作为交易发送。

Use a fresh sibling directory for this optional check. An empty final diff means the generated file matches the checkout. The verifier is for read-only calls only. Never broadcast the initialization code as a transaction.

```sh
mkdir -p ../seal-build
git clone https://github.com/skalenetwork/mldsa-solidity.git ../seal-build/mldsa
git -C ../seal-build/mldsa checkout --detach 088fee22dcacfc788fbf79bcc1b62daf4f26a5cf
npm install --prefix ../seal-build --ignore-scripts --save-exact solc@0.8.37 @openzeppelin/contracts@5.4.0
curl -fsSL https://raw.githubusercontent.com/OpenZeppelin/openzeppelin-contracts/v5.4.0/LICENSE -o ../seal-build/OZ-LICENSE
node dev/receipt/compile.mjs ../seal-build
git diff --exit-code -- src/mainnetCode.js
```
