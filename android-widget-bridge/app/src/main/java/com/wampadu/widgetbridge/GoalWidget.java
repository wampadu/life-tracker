package com.wampadu.widgetbridge;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import org.json.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
public class GoalWidget extends AppWidgetProvider {
 private static final int[] ROWS={R.id.row0,R.id.row1,R.id.row2,R.id.row3,R.id.row4,R.id.row5};
 private static final String ACTION="com.wampadu.widgetbridge.ACTION";
 static PendingIntent open(Context c,String mode){Intent i=new Intent(c,MainActivity.class).putExtra("mode",mode).setData(Uri.parse("bridge://open/"+mode)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);return PendingIntent.getActivity(c,mode.hashCode(),i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 static PendingIntent action(Context c,String key,String id,String date,boolean done){
  Intent i=new Intent(c,GoalWidget.class).setAction(ACTION).setData(Uri.parse("bridge://action/"+Uri.encode(key)+"/"+Uri.encode(id)+"/"+date+"/"+done)).putExtra("key",key).putExtra("id",id).putExtra("date",date).putExtra("done",done).putExtra("generation",LifeTracker.generation(c));
  return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
 }
 static void renderAll(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);for(int id:m.getAppWidgetIds(new ComponentName(c,GoalWidget.class)))render(c,m,id);}
 static void render(Context c,AppWidgetManager m,int widgetId){
  RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.goal_widget);JSONObject snap=LifeTracker.cached(c);JSONArray rows=snap.optJSONArray("rows");boolean linked=LifeTracker.linked(c);String day=snap.optString("date"),status=Vault.status(c);
  v.setOnClickPendingIntent(R.id.title,open(c,"main"));v.setOnClickPendingIntent(R.id.add,open(c,"add"));v.setOnClickPendingIntent(R.id.edit,open(c,"notes"));v.setOnClickPendingIntent(R.id.note_title,open(c,"notes"));v.setOnClickPendingIntent(R.id.notes,open(c,"notes"));v.setOnClickPendingIntent(R.id.more,open(c,"main"));v.setOnClickPendingIntent(R.id.refresh,linked?action(c,"","",LifeTracker.today(),false):open(c,"main"));
  int height=m.getAppWidgetOptions(widgetId).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT,230);
  int limit=Math.min(ROWS.length,Math.max(1,(height-122)/29));int count=rows==null?0:rows.length();boolean current=LifeTracker.today().equals(day);
  String dateLabel=LifeTracker.today();try{dateLabel=LocalDate.parse(day.isEmpty()?LifeTracker.today():day).format(DateTimeFormatter.ofPattern("MMM d",Locale.CANADA));}catch(Exception ignored){}
  v.setTextViewText(R.id.subtitle,!linked?"Tap to connect Life Tracker":!status.isEmpty()?status:!current?"Out of date · tap refresh":dateLabel+" · "+snap.optInt("done")+" of "+count+" complete");
  for(int i=0;i<ROWS.length;i++){int rid=ROWS[i];if(linked&&i<limit&&i<count){JSONObject row=rows.optJSONObject(i);boolean done=row.optBoolean("done");v.setViewVisibility(rid,View.VISIBLE);v.setTextViewText(rid,(done?"☑  ":"☐  ")+row.optString("name"));v.setOnClickPendingIntent(rid,current?action(c,row.optString("key"),row.optString("id"),day,!done):action(c,"","",LifeTracker.today(),false));}else v.setViewVisibility(rid,View.GONE);}
  v.setViewVisibility(R.id.more,linked&&count>limit?View.VISIBLE:View.GONE);v.setTextViewText(R.id.more,"+"+Math.max(0,count-limit)+" more · tap to open");
  String notes=snap.optString("notes");v.setTextViewText(R.id.notes,!linked?"Connect using a one-time PowerNet code.":notes.isEmpty()?"Tap to write ongoing notes…":notes);
  m.updateAppWidget(widgetId,v);
 }
 @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){for(int id:ids)render(c,m,id);if(LifeTracker.linked(c)){BridgeWork.schedule(c);BridgeWork.enqueue(c,"","","",false);}}
 @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options){render(c,m,id);}
 @Override public void onReceive(Context c,Intent i){super.onReceive(c,i);if(ACTION.equals(i.getAction())&&LifeTracker.linked(c)&&LifeTracker.generation(c).equals(i.getStringExtra("generation"))){Vault.status(c,"Syncing…");renderAll(c);BridgeWork.enqueue(c,i.getStringExtra("key"),i.getStringExtra("id"),i.getStringExtra("date"),i.getBooleanExtra("done",false));}}
}