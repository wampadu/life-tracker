package com.wampadu.widgetbridge;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.net.Uri;

/** A user-initiated home-screen collection click. Open editors directly; queue goal writes without displaying an activity. */
public class WidgetTapActivity extends Activity {
 @Override public void onCreate(Bundle saved){
  super.onCreate(saved);
  try {
   Intent click=getIntent();String mode=click.getStringExtra("mode");
   if("main".equals(mode)||"add".equals(mode)||"notes".equals(mode)){
    String target=LifeTracker.linked(this)?mode:"main";
    Intent editor=new Intent(this,MainActivity.class).putExtra("mode",target).setData(Uri.parse("bridge://open/"+target));
    startActivity(editor);
   } else if(LifeTracker.linked(this)&&LifeTracker.generation(this).equals(click.getStringExtra("generation"))){
    String key=click.getStringExtra("key"),date=click.getStringExtra("date");
    if(key!=null&&date!=null){
     Vault.status(this,"Syncing…");GoalWidget.renderAll(this);
     if(!key.isEmpty()&&!LifeTracker.today().equals(date))BridgeWork.enqueue(this,"","","",false);
     else BridgeWork.enqueue(this,key,click.getStringExtra("id"),date,click.getBooleanExtra("done",false));
    }
   }
  }finally{finish();overridePendingTransition(0,0);}
 }
}
