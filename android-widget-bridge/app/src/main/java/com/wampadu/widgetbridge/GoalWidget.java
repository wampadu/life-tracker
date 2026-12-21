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
 private static final String ACTION="com.wampadu.widgetbridge.ACTION";
 static PendingIntent open(Context c,String mode){Intent i=new Intent(c,MainActivity.class).putExtra("mode",mode).setData(Uri.parse("bridge://open/"+mode)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);return PendingIntent.getActivity(c,mode.hashCode(),i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 static PendingIntent action(Context c,String key,String id,String date,boolean done){
  Intent i=new Intent(c,GoalWidget.class).setAction(ACTION).setData(Uri.parse("bridge://action/"+Uri.encode(key)+"/"+Uri.encode(id)+"/"+date+"/"+done)).putExtra("key",key).putExtra("id",id).putExtra("date",date).putExtra("done",done).putExtra("generation",LifeTracker.generation(c));
  return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
 }
 static void renderAll(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);for(int id:m.getAppWidgetIds(new ComponentName(c,GoalWidget.class)))render(c,m,id);}
 static void render(Context c,AppWidgetManager m,int widgetId){
  RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.goal_widget);boolean linked=LifeTracker.linked(c);
  v.setTextViewTextSize(R.id.empty,android.util.TypedValue.COMPLEX_UNIT_SP,WidgetAppearance.font(c));v.setOnClickPendingIntent(R.id.empty,open(c,"main"));
  Intent adapter=new Intent(c,WidgetContentService.class).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,widgetId).setData(Uri.parse("bridge://list/"+widgetId));
  v.setRemoteAdapter(R.id.content_list,adapter);v.setEmptyView(R.id.content_list,R.id.empty);
  Intent template=new Intent(c,WidgetTapActivity.class).setAction(ACTION).setData(Uri.parse("bridge://collection/"+widgetId));
  int flags=PendingIntent.FLAG_UPDATE_CURRENT|(android.os.Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0);
  v.setPendingIntentTemplate(R.id.content_list,PendingIntent.getActivity(c,widgetId,template,flags));
  m.updateAppWidget(widgetId,v);
  m.notifyAppWidgetViewDataChanged(widgetId,R.id.content_list);
 }
 @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){for(int id:ids)render(c,m,id);if(LifeTracker.linked(c)){BridgeWork.schedule(c);BridgeWork.enqueue(c,"","","",false);}}
 @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle options){render(c,m,id);}
 @Override public void onReceive(Context c,Intent i){super.onReceive(c,i);if(ACTION.equals(i.getAction())){String mode=i.getStringExtra("mode");if("main".equals(mode)||"add".equals(mode)||"notes".equals(mode)){try{open(c,LifeTracker.linked(c)?mode:"main").send();}catch(PendingIntent.CanceledException ignored){}return;}}if(ACTION.equals(i.getAction())&&LifeTracker.linked(c)&&LifeTracker.generation(c).equals(i.getStringExtra("generation"))){String key=i.getStringExtra("key"),date=i.getStringExtra("date");if(key==null||date==null)return;Vault.status(c,"Syncing…");renderAll(c);if(!key.isEmpty()&&!LifeTracker.today().equals(date))BridgeWork.enqueue(c,"","","",false);else BridgeWork.enqueue(c,key,i.getStringExtra("id"),date,i.getBooleanExtra("done",false));}}
}