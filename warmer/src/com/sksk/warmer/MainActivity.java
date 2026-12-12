package com.sksk.warmer;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.opengl.GLES20;
import android.opengl.GLSurfaceView;
import android.os.BatteryManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import javax.microedition.khronos.egl.EGLConfig;
import javax.microedition.khronos.opengles.GL10;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/** Грелка для рук: греет телефон нагрузкой на процессор и следит за настоящей температурой батареи. */
public class MainActivity extends Activity {
    static final int BG = 0xFF1A0D08, TXT = 0xFFFFE9D6, EMBER = 0xFFFF6A1A, HOT = 0xFFFFB02E, DIM = 0x33FFE9D6;
    static final float HARD_LIMIT = 43f;                 // °C батареи — аварийная остановка
    static final float[] TARGET = {35f, 38f, 41f};       // целевая температура батареи по режимам
    static final double[] FIXED_DUTY = {.5, .8, 1.0};    // если датчик температуры недоступен
    static final String[] LV_NAMES = {"Тепло", "Горячо", "Макс"};
    static final int[] MINS = {5, 10, 15, 30};
    static volatile double sink;

    int lv = 1, mi = 1, mode = 1;     // mode: 0 — процессор, 1 — процессор + видеокарта
    boolean on = false;
    long t0, total;
    float temp = -1;
    int level = -1;
    boolean charging;
    volatile double duty = .9;
    volatile boolean run;
    Thread[] threads = new Thread[0];
    final Handler h = new Handler(Looper.getMainLooper());
    TextView tTemp, tStatus, tBtn;
    ProgressBar bar;
    FrameLayout btn;
    GradientDrawable circle;
    Button[] lvB, mnB, mdB;
    GLSurfaceView gl;
    static volatile float gpuLoad = 0f;
    ValueAnimator pulse;

    final Runnable tick = new Runnable() {
        @Override public void run() {
            readBattery();
            if (on) control();
            update();
            h.postDelayed(this, on ? 1000 : 3000);
        }
    };

    int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    TextView text(String s, float sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    Button[] row(LinearLayout parent, String[] names, final int kind) {
        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.HORIZONTAL);
        r.setGravity(Gravity.CENTER);
        Button[] bs = new Button[names.length];
        for (int i = 0; i < names.length; i++) {
            final int idx = i;
            Button b = new Button(this);
            b.setText(names[i]);
            b.setAllCaps(false);
            b.setTextSize(15);
            b.setMinHeight(dp(48));
            b.setMinWidth(dp(70));
            b.setPadding(dp(12), 0, dp(12), 0);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(48));
            lp.setMargins(dp(4), 0, dp(4), 0);
            b.setLayoutParams(lp);
            b.setOnClickListener(new View.OnClickListener() {
                @Override public void onClick(View v) {
                    if (on) return;
                    if (kind == 0) lv = idx; else if (kind == 1) mi = idx; else mode = idx;
                    styleRows();
                    update();
                }
            });
            r.addView(b);
            bs[i] = b;
        }
        parent.addView(r);
        return bs;
    }

    void styleRows() {
        for (int i = 0; i < lvB.length; i++) style(lvB[i], i == lv);
        for (int i = 0; i < mnB.length; i++) style(mnB[i], i == mi);
        for (int i = 0; i < mdB.length; i++) style(mdB[i], i == mode);
    }

    void style(Button b, boolean sel) {
        GradientDrawable g = new GradientDrawable();
        g.setCornerRadius(dp(12));
        g.setColor(sel ? TXT : Color.TRANSPARENT);
        g.setStroke(dp(2), sel ? TXT : DIM);
        b.setBackground(g);
        b.setTextColor(sel ? 0xFF2A0E06 : TXT);
        b.setAlpha(on ? .45f : 1f);
    }

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setPadding(dp(20), dp(36), dp(20), dp(20));

        root.addView(text("Грелка для рук", 26, TXT, true));
        TextView sub = text("Нажмите кнопку и держите телефон в ладонях. Приложение следит за температурой батареи и само не даст перегреться.", 14, 0xBBFFE9D6, false);
        sub.setPadding(0, dp(6), 0, dp(14));
        root.addView(sub);

        tTemp = text("— °C", 40, HOT, true);
        root.addView(tTemp);
        TextView tl = text("температура батареи", 12, 0x99FFE9D6, false);
        root.addView(tl);

        btn = new FrameLayout(this);
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(dp(210), dp(210));
        bp.setMargins(0, dp(18), 0, dp(18));
        btn.setLayoutParams(bp);
        circle = new GradientDrawable();
        circle.setShape(GradientDrawable.OVAL);
        circle.setColor(EMBER);
        btn.setBackground(circle);
        btn.setElevation(dp(10));
        btn.setClickable(true);
        btn.setContentDescription("Греть или остановить");
        tBtn = text("ГРЕТЬ", 28, 0xFF2A0E06, true);
        btn.addView(tBtn, new FrameLayout.LayoutParams(-1, -1));
        btn.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) { if (on) stop("Остановлено."); else start(); }
        });
        root.addView(btn);

        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        bar.setMax(1000);
        bar.getProgressDrawable().setColorFilter(EMBER, android.graphics.PorterDuff.Mode.SRC_IN);
        LinearLayout.LayoutParams pb = new LinearLayout.LayoutParams(dp(280), dp(8));
        bar.setLayoutParams(pb);
        root.addView(bar);

        tStatus = text("", 15, TXT, true);
        tStatus.setMinHeight(dp(44));
        tStatus.setPadding(0, dp(8), 0, dp(8));
        root.addView(tStatus);

        TextView l1 = text("Режим (целевая температура батареи 35 / 38 / 41 °C)", 12, 0x99FFE9D6, false);
        l1.setPadding(0, dp(4), 0, dp(6));
        root.addView(l1);
        lvB = row(root, LV_NAMES, 0);

        TextView l2 = text("Сколько греть", 12, 0x99FFE9D6, false);
        l2.setPadding(0, dp(12), 0, dp(6));
        root.addView(l2);
        String[] mn = new String[MINS.length];
        for (int i = 0; i < MINS.length; i++) mn[i] = MINS[i] + " мин";
        mnB = row(root, mn, 1);

        TextView l3 = text("Чем греть", 12, 0x99FFE9D6, false);
        l3.setPadding(0, dp(12), 0, dp(6));
        root.addView(l3);
        mdB = row(root, new String[]{"Процессор", "Процессор + видеокарта"}, 2);

        TextView warn = text("Не накрывайте телефон одеялом и чехлом-«варежкой», не греите на зарядке и не оставляйте без присмотра. Остановка: перегрев батареи (43 °C), заряд ниже 15 %, выход из приложения.", 12, 0x88FFE9D6, false);
        warn.setPadding(0, dp(16), 0, 0);
        root.addView(warn);

        FrameLayout fl = new FrameLayout(this);
        fl.setBackgroundColor(BG);
        gl = new GLSurfaceView(this);
        gl.setEGLContextClientVersion(2);
        gl.setRenderer(new Heater());
        gl.setRenderMode(GLSurfaceView.RENDERMODE_CONTINUOUSLY);
        gl.setVisibility(View.GONE);
        gl.onPause();
        fl.addView(gl, new FrameLayout.LayoutParams(-1, -1));
        fl.addView(root, new FrameLayout.LayoutParams(-1, -1));
        setContentView(fl);
        styleRows();
    }

    @Override protected void onResume() {
        super.onResume();
        h.removeCallbacks(tick);
        h.post(tick);
    }

    @Override protected void onStop() {
        super.onStop();
        if (on) stop("Остановлено: приложение свёрнуто.");
        h.removeCallbacks(tick);
    }

    @Override protected void onDestroy() {
        super.onDestroy();
        killThreads();
    }

    void readBattery() {
        Intent i = registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (i == null) return;
        int t = i.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE);
        temp = (t == Integer.MIN_VALUE || t <= 0) ? -1 : t / 10f;
        int l = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1), sc = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
        level = (l < 0 || sc <= 0) ? -1 : l * 100 / sc;
        int st = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
        charging = st == BatteryManager.BATTERY_STATUS_CHARGING || st == BatteryManager.BATTERY_STATUS_FULL
                || i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0;
    }

    /** Раз в секунду: проверки безопасности и подстройка нагрузки под целевую температуру. */
    void control() {
        long el = SystemClock.elapsedRealtime() - t0;
        if (el >= total) { stop("Готово! Дайте телефону остыть пару минут."); return; }
        if (temp >= HARD_LIMIT) { stop("Остановлено: батарея перегрелась (" + fmt(temp) + " °C)."); return; }
        if (level >= 0 && level < 15 && !charging) { stop("Остановлено: заряд ниже 15 %."); return; }
        if (temp > 0) {
            double err = TARGET[lv] - temp;
            double d = duty + Math.max(-.2, Math.min(.1, err * .05));
            duty = Math.max(.05, Math.min(1, d));
        } else {
            duty = FIXED_DUTY[lv];
        }
        gpuLoad = mode == 1 ? (float) duty : 0f;
    }

    String fmt(float v) { return String.format(java.util.Locale.US, "%.1f", v); }

    void update() {
        tTemp.setText(temp > 0 ? fmt(temp) + " °C" : "— °C");
        if (on) {
            long el = SystemClock.elapsedRealtime() - t0, left = Math.max(0, total - el) / 1000;
            bar.setProgress((int) Math.min(1000, el * 1000 / total));
            String s = "Греем… осталось " + (left / 60) + ":" + String.format("%02d", left % 60);
            if (temp > 0) s += "\nцель " + (int) TARGET[lv] + " °C, нагрузка " + Math.round(duty * 100) + " %" + (mode == 1 ? " (+видеокарта)" : "");
            else s += "\nдатчик температуры недоступен — греем вслепую";
            tStatus.setText(s);
        } else if (level >= 0 && tStatus.getText().length() == 0) {
            tStatus.setText("Заряд " + level + " %" + (charging ? " · на зарядке" : ""));
        }
    }

    void start() {
        readBattery();
        if (level >= 0 && level < 15 && !charging) { tStatus.setText("Мало заряда — грелка не включена."); return; }
        if (temp >= HARD_LIMIT - 2) { tStatus.setText("Телефон и так горячий (" + fmt(temp) + " °C). Подождите, пока остынет."); return; }
        on = true;
        total = MINS[mi] * 60000L;
        t0 = SystemClock.elapsedRealtime();
        duty = temp > 0 ? .9 : FIXED_DUTY[lv];
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        startThreads();
        gpuLoad = mode == 1 ? (float) duty : 0f;
        if (mode == 1) { gl.setVisibility(View.VISIBLE); gl.onResume(); }
        circle.setColor(HOT);
        tBtn.setText("СТОП");
        styleRows();
        pulse = ValueAnimator.ofFloat(1f, 1.06f);
        pulse.setDuration(1200);
        pulse.setRepeatCount(ValueAnimator.INFINITE);
        pulse.setRepeatMode(ValueAnimator.REVERSE);
        pulse.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
            @Override public void onAnimationUpdate(ValueAnimator a) {
                float v = (Float) a.getAnimatedValue();
                btn.setScaleX(v);
                btn.setScaleY(v);
            }
        });
        pulse.start();
        h.removeCallbacks(tick);
        h.post(tick);
    }

    void stop(String msg) {
        on = false;
        killThreads();
        gpuLoad = 0f;
        gl.onPause();
        gl.setVisibility(View.GONE);
        if (pulse != null) { pulse.cancel(); pulse = null; }
        btn.setScaleX(1f);
        btn.setScaleY(1f);
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        circle.setColor(EMBER);
        tBtn.setText("ГРЕТЬ");
        bar.setProgress(0);
        tStatus.setText(msg == null ? "" : msg);
        styleRows();
    }

    void startThreads() {
        killThreads();
        run = true;
        int n = Math.max(1, Runtime.getRuntime().availableProcessors());
        threads = new Thread[n];
        for (int i = 0; i < n; i++) {
            Thread t = new Thread(new Runnable() {
                @Override public void run() {
                    double x = 1.0001;
                    final long slice = 40_000_000L; // 40 мс
                    while (run) {
                        long busy = (long) (duty * slice), s = System.nanoTime();
                        while (run && System.nanoTime() - s < busy) {
                            for (int k = 0; k < 5000; k++) x = Math.sqrt(x * 1.0000001 + k) % 7 + 1.0001;
                        }
                        sink = x;
                        long idle = slice - busy;
                        if (idle >= 1_000_000L) {
                            try { Thread.sleep(idle / 1_000_000L); } catch (InterruptedException e) { return; }
                        }
                    }
                }
            }, "warm-" + i);
            t.setDaemon(true);
            threads[i] = t;
            t.start();
        }
    }

    void killThreads() {
        run = false;
        for (Thread t : threads) if (t != null) t.interrupt();
        threads = new Thread[0];
    }

    /** Нагружает видеокарту: на весь экран считается тяжёлый шейдер; число итераций задаёт нагрузка. */
    static class Heater implements GLSurfaceView.Renderer {
        static final String VS = "attribute vec4 a;void main(){gl_Position=a;}";
        static final String FS = "precision highp float;uniform float t;uniform float n;uniform vec2 r;"
                + "void main(){vec2 p=(gl_FragCoord.xy/r-.5)*3.;float a=0.;"
                + "for(int i=0;i<240;i++){if(float(i)>=n)break;"
                + "p=vec2(sin(p.y*1.3+t+float(i)*.1),cos(p.x*1.7-t))*1.5+p*.3;a+=sin(p.x*p.y+float(i));}"
                + "float v=.5+.5*sin(a*.05);gl_FragColor=vec4(.38*v+.04,.13*v+.02,.02*v,1.);}";
        int prog, aLoc, tLoc, nLoc, rLoc, w = 1, h = 1;
        FloatBuffer quad;
        long start = System.nanoTime();

        int compile(int type, String src) {
            int sh = GLES20.glCreateShader(type);
            GLES20.glShaderSource(sh, src);
            GLES20.glCompileShader(sh);
            return sh;
        }

        @Override public void onSurfaceCreated(GL10 g, EGLConfig c) {
            prog = GLES20.glCreateProgram();
            GLES20.glAttachShader(prog, compile(GLES20.GL_VERTEX_SHADER, VS));
            GLES20.glAttachShader(prog, compile(GLES20.GL_FRAGMENT_SHADER, FS));
            GLES20.glLinkProgram(prog);
            aLoc = GLES20.glGetAttribLocation(prog, "a");
            tLoc = GLES20.glGetUniformLocation(prog, "t");
            nLoc = GLES20.glGetUniformLocation(prog, "n");
            rLoc = GLES20.glGetUniformLocation(prog, "r");
            float[] v = {-1, -1, 1, -1, -1, 1, 1, 1};
            quad = ByteBuffer.allocateDirect(v.length * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();
            quad.put(v).position(0);
        }

        @Override public void onSurfaceChanged(GL10 g, int width, int height) {
            w = Math.max(1, width);
            h = Math.max(1, height);
            GLES20.glViewport(0, 0, w, h);
        }

        @Override public void onDrawFrame(GL10 g) {
            GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT);
            float load = gpuLoad;
            if (load <= 0f) return;
            GLES20.glUseProgram(prog);
            GLES20.glUniform1f(tLoc, (System.nanoTime() - start) / 1e9f);
            GLES20.glUniform1f(nLoc, Math.max(1f, load * 240f));
            GLES20.glUniform2f(rLoc, w, h);
            GLES20.glEnableVertexAttribArray(aLoc);
            GLES20.glVertexAttribPointer(aLoc, 2, GLES20.GL_FLOAT, false, 0, quad);
            GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
        }
    }
}
