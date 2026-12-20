package au.com.pixelarcade.pixelos;

import java.net.URI;
import java.util.Arrays;
import java.util.List;

final class NavigationPolicy {
    static final String HOME = "https://hellven73.github.io/pixelos/";
    private static final List<String> APPS = Arrays.asList("pixelos", "pixelcalc", "pixelmaps", "pixeltrip", "pixelstudy", "pixelid", "pixelmail", "pixel-arcade", "pixelflow", "pixel");
    static boolean allowed(String raw) {
        try {
            URI u = new URI(raw);
            if (!"https".equals(u.getScheme()) || !"hellven73.github.io".equals(u.getHost()) || u.getRawUserInfo() != null || u.getPort() != -1) return false;
            String path = u.getPath();
            if (path == null || !path.startsWith("/") || path.contains("..") || path.contains("\\")) return false;
            String[] parts = path.split("/");
            return parts.length > 1 && APPS.contains(parts[1]);
        } catch (Exception e) { return false; }
    }
}
