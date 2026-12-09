import { Capacitor } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar, Style } from "@capacitor/status-bar";

/** Detect Capacitor and tune chrome for a native Android shell. */
export async function initNativeShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  document.documentElement.classList.add("native-app");

  try {
    await StatusBar.setOverlaysWebView({ overlay: false });
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: "#f3f7f4" });
  } catch {
    // StatusBar is unavailable in some WebView previews.
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Splash may already be hidden.
  }
}
