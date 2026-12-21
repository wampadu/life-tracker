package com.wampadu.widgetbridge;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import org.json.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
public class MainActivity extends Activity {
 private LinearLayout root;private TextView status;private final ExecutorService exec=Executors.newSingleThreadExecutor();private boolean busy=false;
 @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE,WindowManager.LayoutParams.FLAG_SECURE);show();String mode=getIntent().getStringExtra("mode");if(LifeTracker.linked(this)){BridgeWork.schedule(this);if("notes".equals(mode))editNotes();else if("add".equals(mode))addGoal();else refresh();}}
 private int dp(int x){return (int)(x*getResources().getDisplayMetrics().density+.5f);}
 private TextView text(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(Color.parseColor("#111111"));t.setPadding(0,dp(6),0,dp(6));root.addView(t);return t;}
 private Button button(String label,Runnable action){Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setOnClickListener(v->{if(!busy)action.run();});root.addView(b);return b;}
 private void show(){
  ScrollView scroll=new ScrollView(this);root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(22),dp(28),dp(22),dp(28));scroll.setOnApplyWindowInsetsListener((v,insets)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=insets.getInsets(android.view.WindowInsets.Type.systemBars());root.setPadding(dp(22)+bars.left,dp(18)+bars.top,dp(22)+bars.right,dp(18)+bars.bottom);}return insets;});root.setBackgroundColor(Color.parseColor("#FFFFFF"));scroll.setFillViewport(true);scroll.addView(root);setContentView(scroll);
  text("Widget Bridge",28);text("Life Tracker · Daily goals + ongoing notes",16);status=text(Vault.status(this),13);
  if(!LifeTracker.linked(this)){
   text("1. Open PowerNet on a device already connected.\n2. Select Link device and generate a one-time code.\n3. Paste that code below. The code expires after five minutes.",15);
   EditText code=new EditText(this);code.setHint("One-time pairing code");code.setSingleLine(true);code.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);root.addView(code);
   button("Connect Life Tracker",()->{String value=code.getText().toString().trim();run("Connecting…",()->{LifeTracker.pair(this,value);LifeTracker.refresh(this);BridgeWork.schedule(this);},null);});
   button("Open PowerNet",()->open("https://wampadu.github.io/workspace/"));return;
  }
  JSONObject snap=LifeTracker.cached(this);JSONArray rows=snap.optJSONArray("rows");
  text("Daily goals",21);text(snap.optString("date",LifeTracker.today())+" · "+snap.optInt("done")+" complete",13);
  if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row==null)continue;CheckBox box=new CheckBox(this);box.setText(row.optString("name"));box.setChecked(row.optBoolean("done"));root.addView(box);box.setOnCheckedChangeListener((b,checked)->{if(busy)return;run("Saving goal…",()->LifeTracker.toggle(this,row.optString("key"),row.optString("id"),snap.optString("date"),checked),null);});}
  button("Add goal",this::addGoal);text("Ongoing notes",21);text(snap.optString("notes",""),15);button("Edit ongoing notes",this::editNotes);button("Refresh",this::refresh);
  button("Add widget to Home screen",()->{AppWidgetManager m=AppWidgetManager.getInstance(this);if(m.isRequestPinAppWidgetSupported())m.requestPinAppWidget(new ComponentName(this,GoalWidget.class),null,null);else Toast.makeText(this,"Long-press your Home screen and choose Widgets → Widget Bridge.",Toast.LENGTH_LONG).show();});
  button("Open Life Tracker website",()->open(LifeTracker.SITE));
  button("Relink this app",()->new AlertDialog.Builder(this).setMessage("Reconnect this widget using a new PowerNet pairing code? Your website data stays unchanged.").setPositiveButton("Relink",(d,w)->run("Disconnecting…",()->LifeTracker.unlink(this),null)).setNegativeButton("Cancel",null).show());
  button("Disconnect this app",()->new AlertDialog.Builder(this).setMessage("Remove the connection and cached widget data from this app?").setPositiveButton("Disconnect",(d,w)->run("Disconnecting…",()->LifeTracker.unlink(this),null)).setNegativeButton("Cancel",null).show());
 }
 private void open(String url){startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}
 interface Task{void run()throws Exception;}
 private void run(String label,Task task,Runnable after){if(busy)return;busy=true;status.setText(label);exec.execute(()->{String err="";try{task.run();}catch(Exception e){err=LifeTracker.error(e);Vault.status(this,err);}String result=err;GoalWidget.renderAll(this);runOnUiThread(()->{if(isFinishing()||isDestroyed())return;busy=false;show();if(!result.isEmpty())Toast.makeText(this,result,Toast.LENGTH_LONG).show();else if(after!=null)after.run();});});}
 private void refresh(){run("Refreshing…",()->LifeTracker.refresh(this),null);}
 private void addGoal(){if(busy)return;EditText input=new EditText(this);input.setHint("Goal");input.setSingleLine(true);new AlertDialog.Builder(this).setTitle("Add daily goal").setView(input).setPositiveButton("Save",(d,w)->{String v=input.getText().toString();run("Adding goal…",()->LifeTracker.add(this,v),null);}).setNegativeButton("Cancel",null).show();}
 private void editNotes(){
  if(busy)return;String original=LifeTracker.cached(this).optString("notes","");EditText input=new EditText(this);input.setText(original);input.setGravity(Gravity.TOP);input.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE);input.setMinLines(6);input.setMaxLines(12);
  AlertDialog d=new AlertDialog.Builder(this).setTitle("Ongoing notes").setView(input).setPositiveButton("Save",null).setNegativeButton("Cancel",null).create();d.setOnShowListener(x->d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{String value=input.getText().toString();d.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);exec.execute(()->{try{LifeTracker.saveNotes(this,original,value);GoalWidget.renderAll(this);runOnUiThread(()->{d.dismiss();show();});}catch(Exception e){String error=LifeTracker.error(e);runOnUiThread(()->{d.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(true);input.setError(error);});}});}));d.show();
 }
}