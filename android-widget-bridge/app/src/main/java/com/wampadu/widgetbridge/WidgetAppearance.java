package com.wampadu.widgetbridge;
import android.content.Context;
final class WidgetAppearance {
 static final int MIN=10,MAX=22,DEFAULT=14;
 static int font(Context c){return Math.max(MIN,Math.min(MAX,c.getSharedPreferences("widget_appearance",Context.MODE_PRIVATE).getInt("font_sp",DEFAULT)));}
 static void font(Context c,int size){c.getSharedPreferences("widget_appearance",Context.MODE_PRIVATE).edit().putInt("font_sp",Math.max(MIN,Math.min(MAX,size))).apply();}
}
