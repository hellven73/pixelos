package au.com.pixelarcade.pixelos;
import org.junit.Test;
import static org.junit.Assert.*;
public class NavigationPolicyTest {
    @Test public void acceptsOwnedApps() {
        assertTrue(NavigationPolicy.allowed(NavigationPolicy.HOME));
        assertTrue(NavigationPolicy.allowed("https://hellven73.github.io/pixelcalc/?x=1"));
        assertTrue(NavigationPolicy.allowed("https://hellven73.github.io/pixel-arcade/ai/"));
    }
    @Test public void rejectsUntrustedNavigation() {
        for (String url : new String[]{"http://hellven73.github.io/pixelos/", "https://hellven73.github.io.evil.example/pixelos/", "https://evil.example/pixelos/", "https://user@hellven73.github.io/pixelos/", "https://hellven73.github.io:443/pixelos/", "https://hellven73.github.io/unrelated/", "https://hellven73.github.io/pixelos/%2e%2e/other/", "file:///etc/passwd", "intent://example", "javascript:alert(1)"}) assertFalse(url, NavigationPolicy.allowed(url));
    }
}
