package com.wampadu.widgetbridge;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.*;

final class NativeTransport {
 private static final String API="https://wendy-life-tracker-api.wendyampadu.workers.dev";
 private static final String ORIGIN="https://wampadu.github.io";
 static JSONObject request(String path,String method,String token,JSONObject body)throws Exception{
  String route=method+" "+path;
  if(!java.util.Arrays.asList("POST /devices/redeem","GET /life-tracker","PUT /life-tracker","POST /logout").contains(route))throw new IOException("Unsupported request");
  HttpsURLConnection conn=(HttpsURLConnection)new URL(API+path).openConnection();
  try{
   conn.setInstanceFollowRedirects(false);conn.setUseCaches(false);conn.setConnectTimeout(15000);conn.setReadTimeout(45000);conn.setRequestMethod(method);
   conn.setRequestProperty("Origin",ORIGIN);conn.setRequestProperty("Accept","application/json");
   if(!token.isEmpty())conn.setRequestProperty("Authorization","Bearer "+token);
   if(body!=null){
    byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);
    if(bytes.length>16000000)throw new IOException("Request too large");
    conn.setDoOutput(true);conn.setRequestProperty("Content-Type","application/json");conn.setFixedLengthStreamingMode(bytes.length);
    try(OutputStream out=conn.getOutputStream()){out.write(bytes);}
   }
   int status=conn.getResponseCode();boolean ok=status>=200&&status<300;
   String raw="";InputStream stream=ok?conn.getInputStream():conn.getErrorStream();
   if(stream!=null)try(InputStream in=stream;ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buffer=new byte[16384];int n;while((n=in.read(buffer))!=-1){out.write(buffer,0,n);if(out.size()>16000000)throw new IOException("Response too large");}raw=out.toString("UTF-8");
   }
   if(!ok){String detail="";try{detail=new JSONObject(raw).optString("error");}catch(Exception ignored){}throw new LifeTracker.HttpError(status,detail);}
   return raw.isEmpty()?new JSONObject():new JSONObject(raw);
  }finally{conn.disconnect();}
 }
}
