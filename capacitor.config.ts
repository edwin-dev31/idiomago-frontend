import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.linguanova.idiomago",
  appName: "IdiomaGo",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
  plugins: {
    SystemBars: {
      insetsHandling: "native",
      style: "DEFAULT",
    },
    StatusBar: {
      overlaysWebView: false,
      style: "DEFAULT",
    },
  },
};

export default config;
