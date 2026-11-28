// CLI 默认渲染设置；Node renderer API 调用时需另外传 chromiumOptions。
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("png");
Config.setPixelFormat("yuv420p");
Config.setColorSpace("bt709");
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
// CSS 3D 图层逐帧单并发渲染，避免多个标签页的栅格缓存差异。
Config.setConcurrency(1);

