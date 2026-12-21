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
  boolean refresh=key==null||key.isEmpty();
  OneTimeWorkRequest.Builder builder=new OneTimeWorkRequest.Builder(BridgeWork.class).setInputData(data).setBackoffCriteria(BackoffPolicy.EXPONENTIAL,30,TimeUnit.SECONDS);
  if(refresh)builder.setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build());
  OneTimeWorkRequest request=builder.build();
  if(refresh)WorkManager.getInstance(c).enqueueUniqueWork("bridge-refresh",ExistingWorkPolicy.REPLACE,request);
  else WorkManager.getInstance(c).enqueueUniqueWork("bridge-actions",ExistingWorkPolicy.APPEND_OR_REPLACE,request);
 }
 public Result doWork(){
  Context c=getApplicationContext();String g=getInputData().getString("generation");
  if(!LifeTracker.linked(c)||g!=null&&!g.equals(LifeTracker.generation(c)))return Result.success();
  String key=getInputData().getString("key");boolean refresh=key==null||key.isEmpty();
  try{if(refresh)LifeTracker.refresh(c);else LifeTracker.toggle(c,key,getInputData().getString("id"),getInputData().getString("date"),getInputData().getBoolean("done",false));}
  catch(Exception e){
   Vault.status(c,LifeTracker.error(e));GoalWidget.renderAll(c);
   boolean transientError=e instanceof java.io.IOException&&(!(e instanceof LifeTracker.HttpError)||((LifeTracker.HttpError)e).status>=500||((LifeTracker.HttpError)e).status==429);
   // Retry reads only. Never silently replay a stale checkbox mutation.
   if(refresh&&transientError&&getRunAttemptCount()<3)return Result.retry();
   return Result.success();
  }
  GoalWidget.renderAll(c);return Result.success();
 }
}