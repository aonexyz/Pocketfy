package xyz.aone.pocketfy;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    public static float insetTop = 0f;
    public static float insetBottom = 0f;
    public static float insetLeft = 0f;
    public static float insetRight = 0f;

    public static String insetsJs() {
        return "(function(){var s=document.documentElement.style;"
            + "s.setProperty('--sa-top','" + insetTop + "px');"
            + "s.setProperty('--sa-bottom','" + insetBottom + "px');"
            + "s.setProperty('--sa-left','" + insetLeft + "px');"
            + "s.setProperty('--sa-right','" + insetRight + "px');})();";
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetPlugin.class);
        registerPlugin(FilesPlugin.class);
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        View content = findViewById(android.R.id.content);
        content.setBackgroundColor(Color.parseColor("#090909"));
        ViewCompat.setOnApplyWindowInsetsListener(content, (v, insets) -> {
            androidx.core.graphics.Insets bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout());
            androidx.core.graphics.Insets ime = insets.getInsets(WindowInsetsCompat.Type.ime());
            float d = getResources().getDisplayMetrics().density;
            boolean imeOpen = ime.bottom > 0;
            insetTop = bars.top / d;
            insetLeft = bars.left / d;
            insetRight = bars.right / d;
            insetBottom = imeOpen ? 0f : bars.bottom / d;
            v.setPadding(0, 0, 0, imeOpen ? ime.bottom : 0);
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().evaluateJavascript(insetsJs(), null);
            }
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(content);
    }
}
