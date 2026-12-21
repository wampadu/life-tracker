package com.wampadu.widgetbridge;
import android.content.Context;
import androidx.work.*;
import java.util.concurrent.TimeUnit;
public class BridgeWork extends Worker {
 public BridgeWork(Context c,WorkerParameters p){super(c,p);}
 static void schedule(Context c){
  Constraints net=new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build();
  PeriodicWorkRequest p=new PeriodicWorkRequest.Builder(BridgeWork.class,15,TimeUnit.MINUTES).setConstraints(net).build();
  WorkManager.getInstance(c).enqueueUniquePeriodicWork("bridge-periodic",ExistingPeriodicWorkPolicy.KEEP,p);
 }
 static void enqueue(Context c,String key,String id,String date,boolean done){
  Data data=new Data.Builder().putString("generation",LifeTracker.generation(c)).putString("key",key).putString("id",id).putString("date",date).putBoolean("done",done).build();
  OneTimeWorkRequest request=new OneTimeWorkRequest.Builder(BridgeWork.class).setInputData(data).build();
  WorkManager.getInstance(c).enqueueUniqueWork("bridge-actions",ExistingWorkPolicy.APPEND_OR_REPLACE,request);
 }
 public Result doWork(){
  Context c=getApplicationContext();String g=getInputData().getString("generation");
  if(!LifeTracker.linked(c)||g!=null&&!g.equals(LifeTracker.generation(c)))return Result.success();
  try{String key=getInputData().getString("key");if(key==null||key.isEmpty())LifeTracker.refresh(c);else LifeTracker.toggle(c,key,getInputData().getString("id"),getInputData().getString("date"),getInputData().getBoolean("done",false));}
  catch(Exception e){Vault.status(c,LifeTracker.error(e));}
  GoalWidget.renderAll(c);return Result.success();
 }
}