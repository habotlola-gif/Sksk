package com.sksk.football3d;

import android.app.Activity;
import android.content.Context;
import android.net.wifi.WifiManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.BufferedWriter;
import java.io.InputStreamReader;
import java.io.OutputStreamWriter;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Игра по локальной сети: TCP-соединение на порту 47777, поиск игр UDP-рассылкой на порт 47778. */
public class LanBridge {
    private static final int TCP_PORT = 47777;
    private static final int UDP_PORT = 47778;
    private static final String MAGIC = "FB3D|";

    private final Activity act;
    private final WebView web;
    private final ExecutorService tx = Executors.newSingleThreadExecutor();
    private volatile ServerSocket server;
    private volatile Socket sock;
    private volatile BufferedWriter out;
    private volatile boolean hosting, discovering;
    private volatile DatagramSocket discSock;
    private WifiManager.MulticastLock mlock;

    LanBridge(Activity act, WebView web) {
        this.act = act;
        this.web = web;
    }

    private void emit(String ev, String data) {
        final String js = "window.__lan&&window.__lan(" + JSONObject.quote(ev) + "," + JSONObject.quote(data == null ? "" : data) + ")";
        act.runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    @JavascriptInterface
    public String localIp() { return ip(); }

    @JavascriptInterface
    public void host(final String name) {
        close();
        hosting = true;
        new Thread(() -> {
            try {
                ServerSocket ss = new ServerSocket();
                ss.setReuseAddress(true);
                ss.bind(new InetSocketAddress(TCP_PORT));
                server = ss;
                emit("hosting", ip());
                startBeacon(name);
                Socket s = ss.accept();
                hosting = false;
                try { ss.close(); } catch (Exception ignored) {}
                server = null;
                attach(s);
            } catch (Exception e) {
                if (hosting) emit("error", "Не удалось создать игру: " + e.getMessage());
                hosting = false;
            }
        }).start();
    }

    private void startBeacon(final String name) {
        new Thread(() -> {
            DatagramSocket ds = null;
            try {
                ds = new DatagramSocket();
                ds.setBroadcast(true);
                byte[] msg = (MAGIC + (name == null ? "" : name)).getBytes(StandardCharsets.UTF_8);
                while (hosting) {
                    for (InetAddress b : broadcasts()) {
                        try { ds.send(new DatagramPacket(msg, msg.length, b, UDP_PORT)); } catch (Exception ignored) {}
                    }
                    Thread.sleep(800);
                }
            } catch (Exception ignored) {
            } finally {
                if (ds != null) ds.close();
            }
        }).start();
    }

    @JavascriptInterface
    public void discover() {
        stopDiscover();
        discovering = true;
        try {
            WifiManager wm = (WifiManager) act.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
            if (wm != null) {
                mlock = wm.createMulticastLock("fb3d");
                mlock.setReferenceCounted(false);
                mlock.acquire();
            }
        } catch (Exception ignored) {}
        new Thread(() -> {
            try {
                DatagramSocket ds = new DatagramSocket(null);
                ds.setReuseAddress(true);
                ds.setBroadcast(true);
                ds.bind(new InetSocketAddress(UDP_PORT));
                discSock = ds;
                byte[] buf = new byte[512];
                while (discovering) {
                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                    ds.receive(p);
                    String s = new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8);
                    if (!s.startsWith(MAGIC)) continue;
                    JSONObject o = new JSONObject();
                    o.put("ip", p.getAddress().getHostAddress());
                    o.put("name", s.substring(MAGIC.length()));
                    emit("found", o.toString());
                }
            } catch (Exception e) {
                if (discovering) emit("error", "Поиск не работает: " + e.getMessage());
            }
        }).start();
    }

    @JavascriptInterface
    public void stopDiscover() {
        discovering = false;
        DatagramSocket d = discSock;
        discSock = null;
        if (d != null) d.close();
        if (mlock != null) {
            try { mlock.release(); } catch (Exception ignored) {}
            mlock = null;
        }
    }

    @JavascriptInterface
    public void join(final String host) {
        close();
        new Thread(() -> {
            try {
                Socket s = new Socket();
                s.connect(new InetSocketAddress(host, TCP_PORT), 5000);
                attach(s);
            } catch (Exception e) {
                emit("error", "Не удалось подключиться к " + host + ". Проверьте, что вы в одной сети и игра создана.");
            }
        }).start();
    }

    private void attach(final Socket s) throws Exception {
        s.setTcpNoDelay(true);
        sock = s;
        out = new BufferedWriter(new OutputStreamWriter(s.getOutputStream(), StandardCharsets.UTF_8));
        emit("conn", s.getInetAddress().getHostAddress());
        new Thread(() -> {
            try {
                BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
                String line;
                while ((line = in.readLine()) != null) emit("msg", line);
            } catch (Exception ignored) {
            } finally {
                if (sock == s) {
                    closeSock();
                    emit("close", "");
                }
            }
        }).start();
    }

    @JavascriptInterface
    public void send(final String line) {
        final BufferedWriter o = out;
        if (o == null) return;
        tx.execute(() -> {
            try {
                o.write(line);
                o.write('\n');
                o.flush();
            } catch (Exception ignored) {}
        });
    }

    @JavascriptInterface
    public void close() {
        hosting = false;
        stopDiscover();
        ServerSocket ss = server;
        server = null;
        if (ss != null) try { ss.close(); } catch (Exception ignored) {}
        closeSock();
    }

    private void closeSock() {
        Socket s = sock;
        sock = null;
        out = null;
        if (s != null) try { s.close(); } catch (Exception ignored) {}
    }

    private static List<InetAddress> broadcasts() {
        List<InetAddress> list = new ArrayList<>();
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses()) {
                    InetAddress b = ia.getBroadcast();
                    if (b != null) list.add(b);
                }
            }
        } catch (Exception ignored) {}
        try { list.add(InetAddress.getByName("255.255.255.255")); } catch (Exception ignored) {}
        return list;
    }

    private static String ip() {
        String fallback = "";
        try {
            for (NetworkInterface ni : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (!(a instanceof Inet4Address) || a.isLoopbackAddress()) continue;
                    String n = ni.getName();
                    if (n.startsWith("wlan") || n.startsWith("ap") || n.startsWith("swlan")) return a.getHostAddress();
                    if (fallback.isEmpty()) fallback = a.getHostAddress();
                }
            }
        } catch (Exception ignored) {}
        return fallback.isEmpty() ? "неизвестен" : fallback;
    }
}
