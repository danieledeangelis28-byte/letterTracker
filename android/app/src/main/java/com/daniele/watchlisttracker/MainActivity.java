package com.daniele.watchlisttracker;

import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
import androidx.appcompat.app.AppCompatDelegate;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private static final int STATUS_BAR_COLOR = Color.parseColor("#000000");
    private static final int NAV_BAR_COLOR = Color.parseColor("#445565");

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        if (AppCompatDelegate.getDefaultNightMode() != AppCompatDelegate.MODE_NIGHT_YES) {
            AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_YES);
        }
        super.onCreate(savedInstanceState);
        setupSystemBarBackgrounds();
        scheduleLightSystemBarIcons();
    }

    @Override
    public void onResume() {
        super.onResume();
        scheduleLightSystemBarIcons();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            scheduleLightSystemBarIcons();
        }
    }

    private void scheduleLightSystemBarIcons() {
        forceLightSystemBarIcons();
        Window window = getWindow();
        if (window != null) {
            View decorView = window.getDecorView();
            decorView.post(this::forceLightSystemBarIcons);
            decorView.postDelayed(this::forceLightSystemBarIcons, 300);
        }
    }

    @SuppressWarnings("deprecation")
    private void forceLightSystemBarIcons() {
        Window window = getWindow();
        if (window == null) return;

        View decorView = window.getDecorView();

        if (Build.VERSION.SDK_INT < 35) {
            window.setStatusBarColor(STATUS_BAR_COLOR);
            window.setNavigationBarColor(NAV_BAR_COLOR);
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController insetsController = window.getInsetsController();
            if (insetsController != null) {
                insetsController.setSystemBarsAppearance(
                        0,
                        WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
                                WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS
                );
            }
        } else {
            int flags = decorView.getSystemUiVisibility();
            flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            decorView.setSystemUiVisibility(flags);
        }

        WindowInsetsControllerCompat compatController =
                WindowCompat.getInsetsController(window, decorView);
        if (compatController != null) {
            compatController.setAppearanceLightStatusBars(false);
            compatController.setAppearanceLightNavigationBars(false);
        }
    }

    @SuppressWarnings("deprecation")
    private void setupSystemBarBackgrounds() {
        Window window = getWindow();
        if (window == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }

        if (Build.VERSION.SDK_INT < 35) {
            WindowCompat.setDecorFitsSystemWindows(window, true);
            window.clearFlags(
                    WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS |
                            WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION
            );
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.setStatusBarColor(STATUS_BAR_COLOR);
            window.setNavigationBarColor(NAV_BAR_COLOR);
            return;
        }

        FrameLayout content = findViewById(android.R.id.content);
        if (content == null || content.getChildCount() == 0) return;

        View appRoot = content.getChildAt(0);
        content.setBackgroundColor(NAV_BAR_COLOR);

        View statusBarBg = new View(this);
        statusBarBg.setBackgroundColor(STATUS_BAR_COLOR);
        FrameLayout.LayoutParams statusParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                Gravity.TOP
        );
        content.addView(statusBarBg, statusParams);

        ViewCompat.setOnApplyWindowInsetsListener(content, (v, windowInsets) -> {
            Insets sysBars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

            ViewGroup.LayoutParams sbLp = statusBarBg.getLayoutParams();
            if (sbLp.height != sysBars.top) {
                sbLp.height = sysBars.top;
                statusBarBg.setLayoutParams(sbLp);
            }

            if (appRoot.getLayoutParams() instanceof ViewGroup.MarginLayoutParams) {
                ViewGroup.MarginLayoutParams rootLp =
                        (ViewGroup.MarginLayoutParams) appRoot.getLayoutParams();
                int bottomMargin = Math.max(sysBars.bottom, ime.bottom);
                if (rootLp.leftMargin != sysBars.left ||
                        rootLp.topMargin != sysBars.top ||
                        rootLp.rightMargin != sysBars.right ||
                        rootLp.bottomMargin != bottomMargin) {
                    rootLp.setMargins(sysBars.left, sysBars.top, sysBars.right, bottomMargin);
                    appRoot.setLayoutParams(rootLp);
                }
            }

            return WindowInsetsCompat.CONSUMED;
        });

        ViewCompat.requestApplyInsets(content);
    }
}