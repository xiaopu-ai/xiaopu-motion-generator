import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";
import { loadFonts } from "./kit/fonts";

// 显式调用，确保打包器不会把字体模块当成无副作用导入删除。
void loadFonts();
registerRoot(RemotionRoot);
