package com.wampadu.widgetbridge;
import android.content.Context;
import android.net.Uri;
import android.os.*;
import android.webkit.*;
import org.json.*;
import java.io.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/** Run the authenticated requests from the actual approved HTTPS website in an isolated, non-displayed WebView. */
final class WebOriginTransport {
 private static final String PAGE="https://wampadu.github.io/life-tracker/widget-bridge.html";
 private static final String SCRIPT="https://wampadu.github.io/life-tracker/widget-bridge.js?v=1";
 private static final String HOST="wendy-workspace-api.wendyampadu.workers.dev";
 private static final int CHUNK=24000;
 static JSONObject request(Context context,String path,String method,String token,JSONObject body)throws Exception{
  if(Looper.myLooper()==Looper.getMainLooper())throw new IOException("Network request on UI thread");
  Exchange exchange=new Exchange(context.getApplicationContext(),path,method,token,body==null?"":body.toString());
  exchange.handler.post(exchange::start);
  try{if(!exchange.latch.await(38,TimeUnit.SECONDS))throw new IOException("Connection timed out. Try again.");}
  finally{exchange.handler.post(exchange::close);}
  if(exchange.error.get()!=null)throw new IOException(exchange.error.get());
  JSONObject answer=new JSONObject(exchange.result.get());int status=answer.optInt("status",0);
  if(status==0)throw new IOException(answer.optString("error","Connection unavailable"));
  if(status<200||status>=300){
   String message="";try{message=new JSONObject(answer.optString("body")).optString("error");}catch(Exception ignored){}
   throw new LifeTracker.HttpError(status,message);
  }
  String raw=answer.optString("body");return raw.isEmpty()?new JSONObject():new JSONObject(raw);
 }
 private static final class Exchange {
  final Context context;final String path,method,token,body;final Handler handler=new Handler(Looper.getMainLooper());
  final CountDownLatch latch=new CountDownLatch(1);final AtomicReference<String> result=new AtomicReference<>(),error=new AtomicReference<>();final AtomicBoolean finished=new AtomicBoolean();
  WebView web;boolean started=false;final StringBuilder response=new StringBuilder();int length;
  Exchange(Context c,String p,String m,String t,String b){context=c;path=p;method=m;token=t;body=b;}
  void start(){
   try{
    if(finished.get())return;web=new WebView(context);WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(false);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setCacheMode(WebSettings.LOAD_NO_CACHE);s.setBlockNetworkImage(true);
    web.setWebViewClient(new WebViewClient(){
     @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return true;}
     @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request){
      Uri u=request.getUrl();String url=u.toString();
      if(PAGE.equals(url)||SCRIPT.equals(url))return null;
      if("https".equals(u.getScheme())&&HOST.equals(u.getHost())&&java.util.Arrays.asList("/devices/redeem","/life-tracker","/logout").contains(u.getPath()))return null;
      return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
     }
     @Override public void onReceivedError(WebView v,WebResourceRequest req,WebResourceError e){if(req.isForMainFrame())fail("Could not open the Life Tracker connection page.");}
     @Override public void onReceivedHttpError(WebView v,WebResourceRequest req,WebResourceResponse e){if(req.isForMainFrame())fail("Life Tracker connection page unavailable. Refresh and retry.");}
     @Override public void onPageFinished(WebView v,String url){if(started||finished.get())return;if(!PAGE.equals(url)){fail("Unexpected connection page");return;}started=true;eval("typeof window.bridgeStart === 'function' && window.bridgeReset()",raw->{if(!"true".equals(raw)){fail("Connection page is not ready. Try again.");return;}append(0);});}
    });
    web.loadUrl(PAGE);
   }catch(Exception e){fail("Android WebView unavailable. Update Android System WebView and retry.");}
  }
  void eval(String script,ValueCallback<String> callback){if(!finished.get()&&web!=null)web.evaluateJavascript(script,raw->{if(!finished.get())try{callback.onReceiveValue(raw);}catch(Exception e){fail("Connection response could not be read.");}});}
  void append(int offset){
   if(offset>=body.length()){eval("window.bridgeStart("+JSONObject.quote(path)+","+JSONObject.quote(method)+","+JSONObject.quote(token)+");true",raw->poll());return;}
   int end=Math.min(body.length(),offset+CHUNK);if(end<body.length()&&Character.isHighSurrogate(body.charAt(end-1)))end--;final int next=end;
   eval("window.bridgeAppend("+JSONObject.quote(body.substring(offset,end))+")",raw->{if(!"true".equals(raw)){fail("Request could not be prepared.");return;}append(next);});
  }
  void poll(){eval("window.bridgeLength()",raw->{int n=Integer.parseInt(raw);if(n<0){handler.postDelayed(this::poll,150);return;}if(n>17000000){fail("Response too large");return;}length=n;read(0);});}
  void read(int offset){
   if(offset>=length){if(finished.compareAndSet(false,true)){result.set(response.toString());latch.countDown();}return;}
   int end=Math.min(length,offset+CHUNK);eval("window.bridgeRead("+offset+","+end+")",raw->{try{response.append(new JSONArray("["+raw+"]").getString(0));read(end);}catch(Exception e){fail("Invalid response");}});
  }
  void fail(String message){if(finished.compareAndSet(false,true)){error.set(message);latch.countDown();}}
  void close(){finished.set(true);if(web!=null){web.stopLoading();web.destroy();web=null;}}
 }
}