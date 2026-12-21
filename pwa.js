// Don't install a service worker from the embedded PowerNet panel.
if(window.top===window&&'serviceWorker' in navigator&&window.isSecureContext){
  window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).catch(error=>console.warn('Life Tracker offline setup:',error)),{once:true});
}
