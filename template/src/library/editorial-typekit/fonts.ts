// editorial-typekit 字体:补上 paper-desk-kit 没装的三款(都在 public/library/fonts/,OFL)。
// 注意:只写 import "./fonts" 会被打包删掉,字体静默回退成思源宋体的拉丁字形;必须显式调用加载函数。
//   · Playfair Display Italic(400–900):斜体高反差衬线(Didone),做斜体大字和斜体数字
// · Noto Serif 正体(100–900,宽度轴 62.5–100%):正体拉丁衬线,font-stretch 压窄就是参考片那种窄长英文;paper-desk-kit 只装了它的斜体
//   · EB Garamond Italic(400–800):中文下面那行斜体英文
import { continueRender, delayRender, staticFile } from "remotion";

const F = (p: string) => `url(${staticFile(`library/fonts/${p}`)})`;
const FACES: [string, string, FontFaceDescriptors][] = [
  ["Playfair Display", F("PlayfairDisplay/PlayfairDisplay-Italic.ttf"), { weight: "400 900", style: "italic" }],
  ["Noto Serif", F("NotoSerif/NotoSerif-VF.ttf"), { weight: "100 900", stretch: "62.5% 100%", style: "normal" }],
  ["EB Garamond", F("EBGaramond/EBGaramond-Italic-VF.ttf"), { weight: "400 800", style: "italic" }],
  ["JetBrains Mono", F("JetBrainsMono/JetBrainsMono-VF.ttf"), { weight: "100 800", style: "normal" }], // 代码墙(lens-paper-kit CodeWall)
];

let loaded: Promise<void> | null = null;
export const typekitFontsReady = () => {
  if (!loaded) {
    const handle = delayRender("editorial-typekit 字体");
    loaded = Promise.all(
      FACES.map(([family, src, desc]) =>
        new FontFace(family, src, desc).load().then((f) => {
          document.fonts.add(f);
        }),
      ),
    )
      .then(() => {
        continueRender(handle);
      })
      .catch((e) => {
        console.error("ai107 字体加载失败", e);
        continueRender(handle);
      });
  }
  return loaded;
};
typekitFontsReady();
