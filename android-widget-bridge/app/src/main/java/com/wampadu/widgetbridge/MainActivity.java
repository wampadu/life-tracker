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
 private boolean notesEditing=false;private String noteOriginal="",noteDraft="";private EditText notesInput;private ScrollView scroll;private LinearLayout notesSection;
 @Override public void onCreate(Bundle b){super.onCreate(b);getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE,WindowManager.LayoutParams.FLAG_SECURE);show();String mode=getIntent().getStringExtra("mode");if(LifeTracker.linked(this)){BridgeWork.schedule(this);if("notes".equals(mode))editNotes();else if("add".equals(mode))addGoal();else refresh();}}
 private int dp(int x){return (int)(x*getResources().getDisplayMetrics().density+.5f);}
 private TextView text(String s,int size){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(Color.parseColor("#111111"));t.setPadding(0,dp(6),0,dp(6));root.addView(t);return t;}
 private Button button(String label,Runnable action){Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setOnClickListener(v->{if(!busy)action.run();});root.addView(b);return b;}
 private void show(){
  notesInput=null;scroll=new ScrollView(this);root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(22),dp(28),dp(22),dp(28));scroll.setOnApplyWindowInsetsListener((v,insets)->{if(Build.VERSION.SDK_INT>=30){android.graphics.Insets bars=insets.getInsets(android.view.WindowInsets.Type.systemBars());root.setPadding(dp(22)+bars.left,dp(18)+bars.top,dp(22)+bars.right,dp(18)+bars.bottom);}return insets;});root.setBackgroundColor(Color.parseColor("#FFFFFF"));scroll.setFillViewport(true);scroll.addView(root);setContentView(scroll);
  text("Widget Bridge",28);text("Life Tracker · Daily goals + ongoing notes",16);status=text(Vault.status(this).isEmpty()&&LifeTracker.linked(this)?LifeTracker.lastSync(this):Vault.status(this),13);
  appearance();
  if(!LifeTracker.linked(this)){
   text("1. Open Life Tracker and sign in.\n2. Open Settings and select Link home-screen widget.\n3. Paste the one-time code below. It expires after five minutes.",15);
   EditText code=new EditText(this);code.setHint("One-time pairing code");code.setSingleLine(true);code.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);root.addView(code);
   button("Connect Life Tracker",()->{String value=code.getText().toString().trim();run("Connecting…",()->{LifeTracker.pair(this,value);LifeTracker.refresh(this);BridgeWork.schedule(this);},null);});
   button("Open Life Tracker",()->open("https://wampadu.github.io/life-tracker/"));return;
  }
  JSONObject snap=LifeTracker.cached(this);JSONArray rows=snap.optJSONArray("rows");
  text("Daily goals",21);text(snap.optString("date",LifeTracker.today())+" · "+snap.optInt("done")+" complete",13);
  if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row==null)continue;CheckBox box=new CheckBox(this);box.setText(row.optString("name"));box.setChecked(row.optBoolean("done"));box.setEnabled(!(row.optBoolean("linked")&&row.optBoolean("finalDone")));root.addView(box);box.setOnCheckedChangeListener((b,checked)->{if(busy)return;run("Saving goal…",()->LifeTracker.toggle(this,row.optString("key"),row.optString("id"),snap.optString("date"),checked),null);});}
  button("Add goal",this::addGoal);renderNotes(snap);button("Refresh",this::refresh);
  button("Add widget to Home screen",()->{AppWidgetManager m=AppWidgetManager.getInstance(this);if(m.isRequestPinAppWidgetSupported())m.requestPinAppWidget(new ComponentName(this,GoalWidget.class),null,null);else Toast.makeText(this,"Long-press your Home screen and choose Widgets → Widget Bridge.",Toast.LENGTH_LONG).show();});
  button("Open Life Tracker website",()->open(LifeTracker.SITE));
  button("Relink this app",()->new AlertDialog.Builder(this).setMessage("Reconnect this widget using a new Life Tracker pairing code? Your website data stays unchanged.").setPositiveButton("Relink",(d,w)->run("Disconnecting…",()->LifeTracker.unlink(this),null)).setNegativeButton("Cancel",null).show());
  button("Disconnect this app",()->new AlertDialog.Builder(this).setMessage("Remove the connection and cached widget data from this app?").setPositiveButton("Disconnect",(d,w)->run("Disconnecting…",()->LifeTracker.unlink(this),null)).setNegativeButton("Cancel",null).show());
 }
 private void appearance(){
  TextView label=text("Widget font size · "+WidgetAppearance.font(this)+" sp",16);
  SeekBar size=new SeekBar(this);size.setMax(WidgetAppearance.MAX-WidgetAppearance.MIN);size.setProgress(WidgetAppearance.font(this)-WidgetAppearance.MIN);size.setContentDescription("Widget font size");root.addView(size);
  TextView preview=text("☐  Daily goal · Ongoing notes",WidgetAppearance.font(this));
  size.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
   public void onProgressChanged(SeekBar bar,int progress,boolean user){int sp=WidgetAppearance.MIN+progress;label.setText("Widget font size · "+sp+" sp");preview.setTextSize(sp);if(user){WidgetAppearance.font(MainActivity.this,sp);}}
   public void onStartTrackingTouch(SeekBar bar){}
   public void onStopTrackingTouch(SeekBar bar){GoalWidget.renderAll(MainActivity.this);}
  });
  button("Reset widget font size",()->{WidgetAppearance.font(this,WidgetAppearance.DEFAULT);size.setProgress(WidgetAppearance.DEFAULT-WidgetAppearance.MIN);GoalWidget.renderAll(this);});
 }
 private void open(String url){startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}
 interface Task{void run()throws Exception;}
 private void run(String label,Task task,Runnable after){if(busy)return;busy=true;status.setText(label);exec.execute(()->{String err="";try{task.run();}catch(Exception e){err=LifeTracker.error(e);Vault.status(this,err);}String result=err;GoalWidget.renderAll(this);runOnUiThread(()->{if(isFinishing()||isDestroyed())return;busy=false;show();if(!result.isEmpty())Toast.makeText(this,result,Toast.LENGTH_LONG).show();else if(after!=null)after.run();});});}
 private void refresh(){run("Refreshing…",()->{try{LifeTracker.refresh(this);}catch(Exception e){if(LifeTracker.transientError(e))BridgeWork.enqueue(this,"","","",false);throw e;}},null);}
 private void addGoal(){if(busy)return;EditText input=new EditText(this);input.setHint("Goal");input.setSingleLine(true);new AlertDialog.Builder(this).setTitle("Add daily goal").setView(input).setPositiveButton("Save",(d,w)->{String v=input.getText().toString();run("Adding goal…",()->LifeTracker.add(this,v),null);}).setNegativeButton("Cancel",null).show();}
 private void renderNotes(JSONObject snap){
  notesSection=new LinearLayout(this);notesSection.setOrientation(LinearLayout.VERTICAL);root.addView(notesSection);
  LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);notesSection.addView(bar);
  TextView heading=new TextView(this);heading.setText("Ongoing notes");heading.setTextColor(Color.parseColor("#111111"));heading.setTextSize(21);bar.addView(heading,new LinearLayout.LayoutParams(0,dp(48),1));heading.setGravity(Gravity.CENTER_VERTICAL);
  Button toggle=new Button(this);toggle.setAllCaps(false);toggle.setText(notesEditing?"Done":"Edit");bar.addView(toggle);toggle.setOnClickListener(v->{if(!busy){if(notesEditing)saveInlineNotes(toggle);else editNotes();}});
  if(!notesEditing){
   TextView preview=new TextView(this);String value=snap.optString("notes","");
   preview.setText(value.isEmpty()?"Tap to write ongoing notes…":value);preview.setTextColor(Color.parseColor("#111111"));preview.setTextSize(15);preview.setPadding(0,dp(8),0,dp(12));notesSection.addView(preview);preview.setOnClickListener(v->editNotes());return;
  }
  notesInput=new EditText(this);notesInput.setTextColor(Color.parseColor("#111111"));notesInput.setGravity(Gravity.TOP|Gravity.START);notesInput.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES);notesInput.setSingleLine(false);notesInput.setMinLines(6);notesInput.setHint("Write ongoing notes…");notesInput.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(12000)});notesInput.setText(noteDraft);notesInput.setSelection(notesInput.length());
  notesInput.addTextChangedListener(new android.text.TextWatcher(){public void beforeTextChanged(CharSequence s,int start,int count,int after){}public void onTextChanged(CharSequence s,int start,int before,int count){noteDraft=s.toString();}public void afterTextChanged(android.text.Editable e){}});
  notesSection.addView(notesInput,new LinearLayout.LayoutParams(-1,-2));
  Button cancel=new Button(this);cancel.setAllCaps(false);cancel.setText("Cancel");notesSection.addView(cancel);cancel.setOnClickListener(v->{if(!busy){notesEditing=false;noteDraft="";hideNotesKeyboard();show();scrollToNotes(false);}});
 }
 private void scrollToNotes(boolean focus){
  if(notesSection==null)return;scroll.post(()->{if(notesSection==null)return;scroll.smoothScrollTo(0,notesSection.getTop());if(focus&&notesInput!=null){notesInput.requestFocus();notesInput.setSelection(notesInput.length());notesInput.postDelayed(()->{if(notesEditing&&notesInput!=null)((android.view.inputmethod.InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(notesInput,android.view.inputmethod.InputMethodManager.SHOW_IMPLICIT);},180);}});
 }
 private void hideNotesKeyboard(){if(notesInput!=null)((android.view.inputmethod.InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(notesInput.getWindowToken(),0);}
 private void editNotes(){
  if(busy||!LifeTracker.linked(this))return;
  if(!notesEditing){noteOriginal=LifeTracker.cached(this).optString("notes","");noteDraft=noteOriginal;notesEditing=true;show();}
  scrollToNotes(true);
 }
 private void saveInlineNotes(Button toggle){
  if(busy||!notesEditing||notesInput==null)return;
  String original=noteOriginal,value=noteDraft;busy=true;toggle.setEnabled(false);toggle.setText("Saving…");notesInput.setEnabled(false);hideNotesKeyboard();
  exec.execute(()->{
   String error="";try{LifeTracker.saveNotes(this,original,value);}catch(Exception e){error=LifeTracker.error(e);}
   String result=error;GoalWidget.renderAll(this);
   runOnUiThread(()->{if(isFinishing()||isDestroyed())return;busy=false;
    if(result.isEmpty()){notesEditing=false;noteDraft="";show();scrollToNotes(false);}
    else{toggle.setEnabled(true);toggle.setText("Done");notesInput.setEnabled(true);notesInput.setError(result);notesInput.requestFocus();Toast.makeText(this,result,Toast.LENGTH_LONG).show();}
   });
  });
 }
}
