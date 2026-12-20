package au.com.pixelarcade.pixelos;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.GeolocationPermissions;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private WebView web;
    private FrameLayout content;
    private LinearLayout error;
    private ValueCallback<Uri[]> fileCallback;
    private GeolocationPermissions.Callback locationCallback;
    private String locationOrigin;
    private View fullscreen;
    private WebChromeClient.CustomViewCallback fullscreenCallback;
    private static final int FILE_PICK = 20, LOCATION = 21;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.rgb(11,9,17));
        root.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(), insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets.consumeSystemWindowInsets();
        });
        LinearLayout toolbar = new LinearLayout(this);
        toolbar.setGravity(android.view.Gravity.CENTER_VERTICAL);
        TextView title = new TextView(this);
        title.setText("PixelOS"); title.setTextSize(17);title.setTextColor(Color.rgb(213,186,255));title.setPadding(dp(16),0,0,0);
        toolbar.addView(title,new LinearLayout.LayoutParams(0,dp(44),1));
        Button menuButton = new Button(this);
        menuButton.setText("⋮");menuButton.setContentDescription("PixelOS app menu");
        menuButton.setOnClickListener(v->{
            PopupMenu menu=new PopupMenu(this,menuButton);
            menu.getMenu().add("Home");menu.getMenu().add("Refresh features");menu.getMenu().add("About updates");
            menu.setOnMenuItemClickListener(item->{
                String name=item.getTitle().toString();
                if(name.equals("Home"))web.loadUrl(NavigationPolicy.HOME);
                else if(name.equals("Refresh features")){error.setVisibility(View.GONE);web.reload();}
                else new AlertDialog.Builder(this).setTitle("PixelOS for Android")
                    .setMessage("App version "+BuildConfig.VERSION_NAME+"\n\nPixelOS loads the live website. Web features update when you launch or refresh while online. Refreshing may discard unsaved work.\n\nChanges to the Android app require a newer APK signed by PixelOS and your normal Android update approval.\n\nSystem WebView capabilities and device/network restrictions still apply.")
                    .setPositiveButton("OK",null).show();
                return true;
            });menu.show();
        });
        toolbar.addView(menuButton,new LinearLayout.LayoutParams(dp(56),dp(44)));root.addView(toolbar);
        ProgressBar progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);root.addView(progress,new LinearLayout.LayoutParams(-1,dp(2)));
        content=new FrameLayout(this);root.addView(content,new LinearLayout.LayoutParams(-1,0,1));
        web=new WebView(this);web.setBackgroundColor(Color.rgb(11,9,17));content.addView(web,new FrameLayout.LayoutParams(-1,-1));
        error=new LinearLayout(this);error.setOrientation(LinearLayout.VERTICAL);error.setGravity(android.view.Gravity.CENTER);
        error.setPadding(dp(24),dp(24),dp(24),dp(24));error.setBackgroundColor(Color.rgb(11,9,17));
        TextView message=new TextView(this);message.setText("PixelOS couldn't load. Check your connection and try again.");message.setTextColor(Color.WHITE);message.setGravity(android.view.Gravity.CENTER);error.addView(message);
        Button retry=new Button(this);retry.setText("Retry");retry.setOnClickListener(v->{error.setVisibility(View.GONE);web.loadUrl(NavigationPolicy.HOME);});error.addView(retry);
        error.setVisibility(View.GONE);content.addView(error,new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSafeBrowsingEnabled(true);
        s.setSupportMultipleWindows(false);s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setMediaPlaybackRequiresUserGesture(true);s.setCacheMode(WebSettings.LOAD_DEFAULT);
        CookieManager.getInstance().setAcceptCookie(true);CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){
                String url=request.getUrl().toString();
                if(!request.isForMainFrame())return !(url.startsWith("https://")||url.equals("about:blank"));
                if(NavigationPolicy.allowed(url))return false;
                Toast.makeText(MainActivity.this,"This destination isn't available inside the PixelOS Android app.",Toast.LENGTH_SHORT).show();return true;
            }
            @Override public void onPageStarted(WebView view,String url,android.graphics.Bitmap icon){progress.setVisibility(View.VISIBLE);error.setVisibility(View.GONE);}
            @Override public void onReceivedError(WebView view,WebResourceRequest request,WebResourceError e){if(request.isForMainFrame())error.setVisibility(View.VISIBLE);}
            @Override public void onPageFinished(WebView view,String url){progress.setVisibility(View.GONE);}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onProgressChanged(WebView view,int value){progress.setProgress(value);}
            @Override public void onShowCustomView(View view,CustomViewCallback callback){
                if(fullscreen!=null){callback.onCustomViewHidden();return;}
                fullscreen=view;fullscreenCallback=callback;web.setVisibility(View.GONE);content.addView(view,new FrameLayout.LayoutParams(-1,-1));
            }
            @Override public void onHideCustomView(){hideFullscreen();}
            @Override public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(fileCallback!=null)fileCallback.onReceiveValue(null);fileCallback=callback;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                pick.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try{startActivityForResult(pick,FILE_PICK);}catch(Exception e){fileCallback.onReceiveValue(null);fileCallback=null;}return true;
            }
            @Override public void onGeolocationPermissionsShowPrompt(String origin,GeolocationPermissions.Callback callback){
                if(!"https://hellven73.github.io".equals(origin)&&!"https://hellven73.github.io/".equals(origin)){callback.invoke(origin,false,false);return;}
                if(locationCallback!=null)locationCallback.invoke(locationOrigin,false,false);
                locationCallback=callback;locationOrigin=origin;
                if(checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED)finishLocation(true);
                else requestPermissions(new String[]{Manifest.permission.ACCESS_COARSE_LOCATION,Manifest.permission.ACCESS_FINE_LOCATION},LOCATION);
            }
        });
        if(saved==null || web.restoreState(saved)==null)web.loadUrl(NavigationPolicy.HOME);
    }
    private int dp(int value){return (int)(getResources().getDisplayMetrics().density*value+.5f);}
    private void hideFullscreen(){if(fullscreen!=null){content.removeView(fullscreen);fullscreen=null;web.setVisibility(View.VISIBLE);fullscreenCallback.onCustomViewHidden();fullscreenCallback=null;}}
    private void finishLocation(boolean granted){if(locationCallback!=null){locationCallback.invoke(locationOrigin,granted,false);locationCallback=null;}}
    @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results){super.onRequestPermissionsResult(request,permissions,results);if(request==LOCATION)finishLocation(checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED);}
    @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==FILE_PICK&&fileCallback!=null){Uri[] values=WebChromeClient.FileChooserParams.parseResult(result,data);if(values!=null)for(Uri u:values)if(!"content".equals(u.getScheme())){values=null;break;}fileCallback.onReceiveValue(values);fileCallback=null;}}
    @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);web.saveState(out);}
    @Override public void onBackPressed(){if(fullscreen!=null)hideFullscreen();else if(web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onPause(){web.onPause();CookieManager.getInstance().flush();super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){if(fileCallback!=null)fileCallback.onReceiveValue(null);finishLocation(false);web.destroy();super.onDestroy();}
}
