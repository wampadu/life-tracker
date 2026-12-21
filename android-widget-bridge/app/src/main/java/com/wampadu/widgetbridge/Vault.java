package com.wampadu.widgetbridge;
import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import java.nio.charset.StandardCharsets;

final class Vault {
 private static final String ALIAS="widget-bridge-v1";
 private static SharedPreferences prefs(Context c){return c.getSharedPreferences("bridge_private",Context.MODE_PRIVATE);}
 private static synchronized SecretKey key() throws Exception {
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
  if(!store.containsAlias(ALIAS)){
   KeyGenerator gen=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
   gen.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());gen.generateKey();
  }
  return (SecretKey)store.getKey(ALIAS,null);
 }
 static synchronized void put(Context c,String name,String text) throws Exception{
  Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.ENCRYPT_MODE,key());cipher.updateAAD(name.getBytes(StandardCharsets.UTF_8));
  String enc=Base64.encodeToString(cipher.getIV(),Base64.NO_WRAP)+":"+Base64.encodeToString(cipher.doFinal(text.getBytes(StandardCharsets.UTF_8)),Base64.NO_WRAP);
  if(!prefs(c).edit().putString(name,enc).commit())throw new Exception("Device storage unavailable");
 }
 static synchronized String get(Context c,String name){
  try{String raw=prefs(c).getString(name,"");if(raw.isEmpty())return "";String[] p=raw.split(":",2);
   Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,Base64.decode(p[0],Base64.NO_WRAP)));cipher.updateAAD(name.getBytes(StandardCharsets.UTF_8));
   return new String(cipher.doFinal(Base64.decode(p[1],Base64.NO_WRAP)),StandardCharsets.UTF_8);
  }catch(Exception e){return "";}
 }
 static synchronized void clear(Context c){prefs(c).edit().clear().commit();}
 static void status(Context c,String s){prefs(c).edit().putString("status",s).apply();}
 static String status(Context c){return prefs(c).getString("status","");}
}