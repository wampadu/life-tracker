package com.wampadu.widgetbridge;
import android.content.Context;
import org.json.*;
import java.net.*;
import javax.net.ssl.HttpsURLConnection;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;

final class LifeTracker {
 static final String SITE="https://wampadu.github.io/life-tracker/#goals";
 private static final String API="https://wendy-life-tracker-api.wendyampadu.workers.dev";
 static final Object LOCK=new Object();
 static String today(){return LocalDate.now(ZoneId.of("America/Toronto")).toString();}
 static boolean validToken(String t){return t!=null&&t.matches("[A-Za-z0-9_-]{43}");}
 static final class HttpError extends IOException {final int status;HttpError(int s,String detail){super(detail.isEmpty()?"HTTP "+s:detail);status=s;}}
 private static JSONObject request(Context c,String path,String method,String token,JSONObject body)throws Exception{
  // First-party native client of the dedicated Life Tracker API. Authentication remains the device session.
  // Avoid background WebView execution, which can be suspended or throttled by Android.
  return NativeTransport.request(path,method,token,body);
 }
 static String token(Context c){return Vault.get(c,"life-tracker-session-v1");}
 static String generation(Context c){return Vault.get(c,"generation");}
 static boolean linked(Context c){return validToken(token(c));}
 static void pair(Context c,String code)throws Exception{
  if(!validToken(code))throw new IllegalArgumentException("Enter the complete pairing code.");
  synchronized(LOCK){
   JSONObject result=request(c,"/devices/redeem","POST","",new JSONObject().put("code",code));
   String token=result.optString("session");if(!validToken(token))throw new IOException("Pairing failed");
   Vault.clear(c);Vault.put(c,"life-tracker-session-v1",token);Vault.put(c,"generation",UUID.randomUUID().toString());Vault.status(c,"Connected"); 
  }
 }
 static void unlink(Context c){
  synchronized(LOCK){String t=token(c);Vault.clear(c);Vault.status(c,"Not connected");if(validToken(t))try{request(c,"/logout","POST",t,null);}catch(Exception ignored){}}
 }
 private static JSONObject load(Context c,String token)throws Exception{
  if(!validToken(token))throw new IOException("Connect first");
  JSONObject remote=request(c,"/life-tracker","GET",token,null);
  if(remote.optLong("revision",-1)<0)throw new IOException("Invalid revision");
  JSONObject s=remote.optJSONObject("state");if(s==null||s.optInt("version")!=1||s.optJSONObject("tasks")==null)throw new IOException("Open and sync Life Tracker first");
  return remote;
 }
 static String notes(JSONObject state){
  if(state.opt("ongoingNotes") instanceof String)return state.optString("ongoingNotes");
  JSONObject days=state.optJSONObject("days");if(days!=null){ArrayList<String> keys=new ArrayList<>();days.keys().forEachRemaining(keys::add);keys.sort(Collections.reverseOrder());for(String k:keys){JSONObject d=days.optJSONObject(k),j=d==null?null:d.optJSONObject("journal");if(j!=null&&!j.optString("reflection").trim().isEmpty())return j.optString("reflection");}}
  return "";
 }
 private static String parentKind(String key){if(key.startsWith("day:"))return "week:";if(key.startsWith("week:"))return "month:";if(key.startsWith("month:"))return "quarter:";if(key.startsWith("quarter:"))return "year:";return "";}
 private static JSONObject parent(JSONObject state,JSONObject item,String key){
  String id=item.optString("parentId"),kind=parentKind(key);if(id.isEmpty()||kind.isEmpty())return null;
  if(kind.equals("year:")){JSONArray goals=state.optJSONArray("goals");if(goals!=null)for(int i=0;i<goals.length();i++){JSONObject p=goals.optJSONObject(i);if(p!=null&&id.equals(p.optString("id")))return p;}return null;}
  JSONObject tasks=state.optJSONObject("tasks");if(tasks==null)return null;Iterator<String> keys=tasks.keys();while(keys.hasNext()){String k=keys.next();if(!k.startsWith(kind))continue;JSONArray rows=tasks.optJSONArray(k);if(rows==null)continue;for(int i=0;i<rows.length();i++){JSONObject p=rows.optJSONObject(i);if(p!=null&&id.equals(p.optString("id")))return p;}}return null;
 }
 private static String displayName(JSONObject state,JSONObject item,String key){
  if(item.optBoolean("useParentName",true)){JSONObject p=parent(state,item,key);if(p!=null)return displayName(state,p,parentKind(key));}
  return item.optString("name");
 }
 static JSONObject projection(JSONObject state,String date)throws JSONException{
  JSONObject tasks=state.getJSONObject("tasks");ArrayList<String> keys=new ArrayList<>();tasks.keys().forEachRemaining(keys::add);Collections.sort(keys);
  JSONArray rows=new JSONArray();int done=0;
  for(String k:keys){if(!k.matches("day:\\d{4}-\\d{2}-\\d{2}")||k.substring(4).compareTo(date)>0)continue;JSONArray a=tasks.optJSONArray(k);if(a==null)continue;
   for(int i=0;i<a.length();i++){JSONObject item=a.optJSONObject(i);if(item==null)continue;String completed=item.optBoolean("done")?item.optString("completedOn",k.substring(4)):"";if(!completed.isEmpty()&&completed.compareTo(date)<0)continue;boolean linked=parent(state,item,k)!=null;JSONObject work=item.optJSONObject("workDays");boolean finalDone=completed.equals(date),checked=finalDone||(linked&&work!=null&&work.optBoolean(date));if(finalDone)done++;
    rows.put(new JSONObject().put("key",k).put("id",item.optString("id")).put("name",displayName(state,item,k)).put("done",checked).put("finalDone",finalDone).put("linked",linked));
   }
  }
  return new JSONObject().put("date",date).put("rows",rows).put("done",done).put("notes",notes(state)).put("updated",System.currentTimeMillis());
 }
 static JSONObject cached(Context c){try{return new JSONObject(Vault.get(c,"snapshot"));}catch(Exception e){return new JSONObject();}}
 private static void store(Context c,JSONObject state)throws Exception{Vault.put(c,"snapshot",projection(state,today()).toString());Vault.status(c,"");}
 static void refresh(Context c)throws Exception{synchronized(LOCK){JSONObject remote=load(c,token(c));store(c,remote.getJSONObject("state"));}}
 interface Mutation {void apply(JSONObject state)throws Exception;}
 private static void mutate(Context c,Mutation change)throws Exception{
  synchronized(LOCK){String token=token(c);
   for(int tries=0;tries<3;tries++){
    JSONObject remote=load(c,token),state=remote.getJSONObject("state");change.apply(state);
    try{request(c,"/life-tracker","PUT",token,new JSONObject().put("state",state).put("revision",remote.getLong("revision")));store(c,state);return;}
    catch(HttpError e){if(e.status!=409)throw e;}
   }throw new IOException("Concurrent update; please retry");
  }
 }
 static void toggle(Context c,String key,String id,String date,boolean done)throws Exception{
  if(!today().equals(date))throw new IOException("Date changed; refresh first");
  mutate(c,state->{JSONArray a=state.getJSONObject("tasks").optJSONArray(key);if(a==null)throw new IOException("Goal no longer exists");
   for(int i=0;i<a.length();i++){JSONObject item=a.getJSONObject(i);if(!id.equals(item.optString("id")))continue;
    String completed=item.optBoolean("done")?item.optString("completedOn",key.substring(4)):"";
    if(!completed.isEmpty()&&!completed.equals(date))throw new IOException("Goal changed; refresh first");
    if(parent(state,item,key)!=null){
     if(item.optBoolean("done"))throw new IOException("Goal already completed. Reopen in Life Tracker.");
     JSONObject work=item.optJSONObject("workDays");if(work==null){work=new JSONObject();item.put("workDays",work);}if(done)work.put(date,true);else work.remove(date);
    }else{item.put("done",done);if(done)item.put("completedOn",date);else item.remove("completedOn");}return;
   }throw new IOException("Goal no longer exists");
  });
 }
 static void add(Context c,String name)throws Exception{
  if(name.trim().isEmpty()||name.length()>300)throw new IOException("Enter a goal up to 300 characters");
  String id=UUID.randomUUID().toString(),key="day:"+today();
  mutate(c,state->{JSONObject tasks=state.getJSONObject("tasks");JSONArray a=tasks.optJSONArray(key);if(a==null){a=new JSONArray();tasks.put(key,a);}for(int i=0;i<a.length();i++)if(id.equals(a.getJSONObject(i).optString("id")))return;a.put(new JSONObject().put("id",id).put("name",name.trim()).put("done",false));});
 }
 static void saveNotes(Context c,String original,String value)throws Exception{
  if(value.length()>12000)throw new IOException("Notes can contain up to 12,000 characters");
  mutate(c,state->{String current=notes(state);if(!current.equals(original)&&!current.equals(value))throw new IOException("Notes changed elsewhere. Refresh and merge your edits.");state.put("ongoingNotes",value);});
 }
 static String lastSync(Context c){long at=cached(c).optLong("updated",0);return at<=0?"Not synced yet":"Last synced "+java.time.Instant.ofEpochMilli(at).atZone(ZoneId.of("America/Toronto")).format(java.time.format.DateTimeFormatter.ofPattern("MMM d, h:mm a",Locale.CANADA));}
 static boolean transientError(Exception e){if(e instanceof HttpError){int code=((HttpError)e).status;return code>=500||code==429;}return e instanceof java.net.SocketException||e instanceof java.net.SocketTimeoutException||e instanceof java.net.UnknownHostException;}
 static String error(Exception e){if(e instanceof HttpError){int n=((HttpError)e).status;if(n>=500||n==429)return "Life Tracker temporarily unavailable · tap refresh";if(n==403)return "Connection blocked by server · retry";if(n==401)return e.getMessage().contains("pairing code")?"Code expired or already used · generate a new code":"Session expired · relink";if(n==400||n==404||n==410)return "Invalid code or connection unavailable";}if(e instanceof java.net.SocketTimeoutException)return "Life Tracker timed out · tap refresh";if(e instanceof java.net.UnknownHostException||e instanceof java.net.SocketException)return "Cannot reach Life Tracker · tap refresh";String m=e.getMessage();return m==null?"Sync failed · retry":m.length()>120?"Sync failed · retry":m;}
}
