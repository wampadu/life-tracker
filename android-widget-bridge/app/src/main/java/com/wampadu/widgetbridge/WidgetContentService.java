package com.wampadu.widgetbridge;
import android.content.*;
import android.os.Binder;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import org.json.*;
import java.util.*;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

public class WidgetContentService extends RemoteViewsService {
 @Override public RemoteViewsFactory onGetViewFactory(Intent intent){return new Factory(getApplicationContext());}
 static final class Row {
  final int kind; final String text,key,id,date;final boolean done;
  Row(int kind,String text){this(kind,text,"","","",false);}
  Row(int kind,String text,String key,String id,String date,boolean done){this.kind=kind;this.text=text;this.key=key;this.id=id;this.date=date;this.done=done;}
 }
 static final class Factory implements RemoteViewsFactory {
  final Context context; final ArrayList<Row> rows=new ArrayList<>();
  Factory(Context c){context=c;}
  @Override public void onCreate(){onDataSetChanged();}
  @Override public void onDataSetChanged(){
   long identity=Binder.clearCallingIdentity();
   try{
    rows.clear();
    rows.add(new Row(5,"Life Tracker"));
    if(!LifeTracker.linked(context)){rows.add(new Row(1,"Connect using Widget Bridge."));return;}
    JSONObject snap=LifeTracker.cached(context);JSONArray goals=snap.optJSONArray("rows");String date=snap.optString("date");int count=goals==null?0:goals.length();String label=date;
    try{label=LocalDate.parse(date).format(DateTimeFormatter.ofPattern("MMM d",Locale.CANADA));}catch(Exception ignored){}
    rows.add(new Row(0,"Daily goals"));
    String status=Vault.status(context);boolean current=LifeTracker.today().equals(date);
    rows.add(new Row(1,!status.isEmpty()?status:!current?"Out of date · tap refresh":label+" · "+snap.optInt("done")+" of "+count+" complete"));
    if(snap.optLong("updated",0)>0)rows.add(new Row(1,LifeTracker.lastSync(context)));
    if(count==0)rows.add(new Row(1,"No goals yet."));
    for(int i=0;i<count;i++){
     JSONObject goal=goals.optJSONObject(i);if(goal==null)continue;boolean checked=goal.optBoolean("done");
     rows.add(new Row(goal.optBoolean("linked")&&goal.optBoolean("finalDone")?1:2,(checked?"☑  ":"☐  ")+goal.optString("name"),goal.optString("key"),goal.optString("id"),date,checked));
    }
    rows.add(new Row(3,"Ongoing notes"));
    String notes=snap.optString("notes","");
    if(notes.isEmpty())rows.add(new Row(4,"Tap here to edit ongoing notes."));
    else {
     // Break very long text into bounded native list rows so all text can scroll.
     for(String line:notes.split("\\n",-1)){
      if(line.isEmpty()){rows.add(new Row(4," "));continue;}
      int start=0;
      while(start<line.length()){
       int end=Math.min(line.length(),start+400);
       if(end<line.length()&&Character.isHighSurrogate(line.charAt(end-1)))end--;
       if(end<line.length()){int space=line.lastIndexOf(' ',end);if(space>start+200)end=space+1;}
       rows.add(new Row(4,line.substring(start,end)));start=end;
      }
     }
    }
   } finally {Binder.restoreCallingIdentity(identity);}
  }
  @Override public void onDestroy(){rows.clear();}
  @Override public int getCount(){return rows.size();}
  @Override public RemoteViews getViewAt(int position){
   if(position<0||position>=rows.size())return null;
   Row row=rows.get(position);int sp=WidgetAppearance.font(context);
   if(row.kind==5){
    RemoteViews bar=new RemoteViews(context.getPackageName(),R.layout.widget_toolbar);
    bar.setTextViewTextSize(R.id.title,android.util.TypedValue.COMPLEX_UNIT_SP,sp+2);
    bar.setOnClickFillInIntent(R.id.title,new Intent().putExtra("mode","main"));
    bar.setOnClickFillInIntent(R.id.add,new Intent().putExtra("mode","add"));
    bar.setOnClickFillInIntent(R.id.edit,new Intent().putExtra("mode","notes"));
    Intent refresh=LifeTracker.linked(context)?new Intent().putExtra("key","").putExtra("id","").putExtra("date",LifeTracker.today()).putExtra("generation",LifeTracker.generation(context)):new Intent().putExtra("mode","main");
    bar.setOnClickFillInIntent(R.id.refresh,refresh);
    return bar;
   }
   boolean heading=row.kind==0||row.kind==3;
   RemoteViews v=new RemoteViews(context.getPackageName(),heading?R.layout.widget_heading:R.layout.widget_row);
   if(heading){v.setTextViewTextSize(R.id.heading_text,android.util.TypedValue.COMPLEX_UNIT_SP,sp+2);v.setTextViewText(R.id.heading_text,row.text);v.setViewVisibility(R.id.heading_line,row.kind==3?View.VISIBLE:View.GONE);if(row.kind==3)v.setOnClickFillInIntent(R.id.heading_text,new Intent().putExtra("mode","notes"));}
   else {
    v.setTextViewTextSize(R.id.row_text,android.util.TypedValue.COMPLEX_UNIT_SP,row.kind==1?Math.max(10,sp-1):sp);v.setTextViewText(R.id.row_text,row.text);v.setTextColor(R.id.row_text,row.kind==1?0xff555555:0xff111111);
    if(row.kind==2){
     Intent fill=new Intent().putExtra("key",row.key).putExtra("id",row.id).putExtra("date",row.date).putExtra("done",!row.done).putExtra("generation",LifeTracker.generation(context));
     v.setOnClickFillInIntent(R.id.row_root,fill);
    }else if(row.kind==4){
     v.setOnClickFillInIntent(R.id.row_root,new Intent().putExtra("mode","notes"));
    }
   }
   return v;
  }
  @Override public RemoteViews getLoadingView(){return null;}
  @Override public int getViewTypeCount(){return 3;}
  @Override public long getItemId(int position){return position;}
  @Override public boolean hasStableIds(){return false;}
 }
}