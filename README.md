# 智能科学计算器 (Smart Scientific Calculator)

一款基于 React + Tailwind CSS 构建的高仿真、高交互式智能科学计算器网页与移动端应用。本项目已集成 Capacitor，并配置了 GitHub Actions 自动化构建，支持一键打包生成安卓 `.apk` 文件。

## ✨ 特性 (Features)

*   **📱 移动端自适应与全屏防抖**：专为手机大屏触碰优化，支持指针无极定位，阻止了浏览器的拖拽、回弹与双击缩放，带来媲美原生 App 的触控手感。
*   **🌐 100% 离线可用**：将 `mathjs`、`katex` 及所有公式字体包本地化打包，无需联网即可秒开应用，完美离线进行数学计算和复杂的公式渲染。
*   **📐 丰富功能与工作模式**：
    *   **COMP (普通计算)**：支持常规数学运算、分数、带分数、根号、三角函数、积分等高级公式编辑。
    *   **BASE_N (进制转换)**：支持 DEC、HEX、BIN、OCT 进制输入与实时转换。
    *   **EQUATION (方程求解)**：一元二次/三次方程求解。
    *   **SYSTEM (方程组求解)**：二元/三元一次方程组求解。
*   **💾 变量存储系统**：支持变量 A, B, C, D, X, Y, M 的存储（STO）与读取（RCL），操作逻辑与主流科学计算器保持一致。
*   **📋 侧边栏辅助功能**：提供计算历史记录（点击直接导入）、常用物理与数学公式库预设（一键注入）、变量查看器以及使用指南。
*   **⌨️ 物理键盘映射**：支持物理键盘输入映射，数字、加减乘除、回车、退格等按键完美对应。
*   **📳 触觉反馈**：内置机械按键物理触感合成器，支持按键振动反馈（需设备支持）。

---

## 🛠️ 技术栈 (Tech Stack)

*   **前端框架**：React 18
*   **构建工具**：Vite 5
*   **样式定制**：Tailwind CSS v3 + PostCSS
*   **数学与公式引擎**：Math.js + KaTeX (本地化部署)
*   **移动端包装**：Capacitor v6

---

## 🚀 快速开始 (Getting Started)

### 本地开发与预览

1. 安装依赖：
   ```bash
   npm install
   ```

2. 启动本地开发服务器：
   ```bash
   npm run dev
   ```

3. 构建打包静态 Web 资源：
   ```bash
   npm run build
   ```

---

## 📦 安卓 APK 打包 (Android Packaging)

本项目已集成 GitHub Actions 自动化编译工作流。

1. **自动构建**：每次将代码推送（`git push`）到 GitHub 仓库时，GitHub Actions 会自动拉取代码，在云端配置 Java JDK 17 和 Android SDK 并使用 Gradle 编译。
2. **下载安装包**：编译完成后，你可以在仓库的 **Actions** 选项卡下，找到最新的构建历史，并在底部的 **Artifacts** 处下载 `app-debug.apk`。

### 本地编译 APK (需配置本地 Android 环境)

若需要在本地电脑编译：
```bash
# 1. 编译前端静态资源
npm run build

# 2. 将代码同步到原生 Android 项目
npx cap sync android

# 3. 编译 Debug 版本的 APK
cd android
./gradlew assembleDebug
```
编译产物位于 `android/app/build/outputs/apk/debug/app-debug.apk`。
