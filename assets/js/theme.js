
/* Day and night themes. "Auto" switches to night about 30 minutes before local sunset and back to day at sunrise.
   Location: the visitor's own position if they chose "Use my location" (kept in this browser only),
   otherwise a rough position guessed from the device's time zone. */
(function(){
  const LEAD_MIN = 30;
  const KEY_MODE = "sc-theme-mode", KEY_POS = "sc-theme-pos";
  const store = {
    get(k){ try { return localStorage.getItem(k) } catch(e){ return null } },
    set(k,v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k,v) } catch(e){} }
  };
  const ZONES = {
    "America/Chicago":[32.0,-96.0],"America/New_York":[39.5,-77.0],"America/Denver":[39.7,-105.0],"America/Phoenix":[33.4,-112.1],
    "America/Los_Angeles":[36.0,-119.5],"America/Anchorage":[61.2,-149.9],"Pacific/Honolulu":[21.3,-157.9],"America/Detroit":[42.3,-83.0],
    "America/Indiana/Indianapolis":[39.8,-86.2],"America/Kentucky/Louisville":[38.3,-85.8],"America/Boise":[43.6,-116.2],
    "America/Toronto":[43.7,-79.4],"America/Vancouver":[49.3,-123.1],"America/Edmonton":[53.5,-113.5],"America/Winnipeg":[49.9,-97.1],
    "America/Halifax":[44.6,-63.6],"America/St_Johns":[47.6,-52.7],"America/Mexico_City":[19.4,-99.1],"America/Bogota":[4.7,-74.1],
    "America/Lima":[-12.0,-77.0],"America/Sao_Paulo":[-23.5,-46.6],"America/Argentina/Buenos_Aires":[-34.6,-58.4],"America/Santiago":[-33.4,-70.7],
    "Europe/London":[51.5,-0.1],"Europe/Dublin":[53.3,-6.3],"Europe/Lisbon":[38.7,-9.1],"Europe/Madrid":[40.4,-3.7],"Europe/Paris":[48.9,2.4],
    "Europe/Brussels":[50.8,4.4],"Europe/Amsterdam":[52.4,4.9],"Europe/Berlin":[52.5,13.4],"Europe/Rome":[41.9,12.5],"Europe/Vienna":[48.2,16.4],
    "Europe/Prague":[50.1,14.4],"Europe/Warsaw":[52.2,21.0],"Europe/Stockholm":[59.3,18.1],"Europe/Oslo":[59.9,10.8],"Europe/Helsinki":[60.2,24.9],
    "Europe/Athens":[38.0,23.7],"Europe/Istanbul":[41.0,29.0],"Europe/Moscow":[55.8,37.6],"Africa/Cairo":[30.0,31.2],"Africa/Lagos":[6.5,3.4],
    "Africa/Nairobi":[-1.3,36.8],"Africa/Johannesburg":[-26.2,28.0],"Asia/Dubai":[25.2,55.3],"Asia/Kolkata":[22.0,79.0],"Asia/Shanghai":[31.2,121.5],
    "Asia/Hong_Kong":[22.3,114.2],"Asia/Singapore":[1.35,103.8],"Asia/Tokyo":[35.7,139.7],"Asia/Seoul":[37.6,127.0],"Asia/Jakarta":[-6.2,106.8],
    "Australia/Sydney":[-33.9,151.2],"Australia/Melbourne":[-37.8,145.0],"Australia/Brisbane":[-27.5,153.0],"Australia/Perth":[-31.95,115.9],
    "Australia/Adelaide":[-34.9,138.6],"Pacific/Auckland":[-36.85,174.8]
  };
  function guessPos(){
    let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "" } catch(e){}
    if (ZONES[tz]) return ZONES[tz];
    const y = new Date().getFullYear();
    const std = Math.max(new Date(y,0,1).getTimezoneOffset(), new Date(y,6,1).getTimezoneOffset()); // minutes west of UTC, standard time
    const south = /^(Australia|Antarctica)\/|Argentina|Santiago|Sao_Paulo|Montevideo|Johannesburg|Auckland/.test(tz);
    return [south ? -30 : 40, -std / 4];
  }
  function pos(){
    const p = store.get(KEY_POS);
    if (p) { try { const a = JSON.parse(p); if (Array.isArray(a) && a.length === 2) return a } catch(e){} }
    return guessPos();
  }
  /* NOAA solar position (accurate to about a minute); returns [sunrise, sunset] as Date objects, or null in polar day or night */
  function sunTimes(date, lat, lon){
    const rad = Math.PI/180, d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12));
    const jd = d.getTime()/86400000 + 2440587.5, t = (jd - 2451545)/36525;
    const L0 = (280.46646 + t*(36000.76983 + 0.0003032*t)) % 360;
    const M = 357.52911 + t*(35999.05029 - 0.0001537*t);
    const e = 0.016708634 - t*(0.000042037 + 0.0000001267*t);
    const C = Math.sin(M*rad)*(1.914602 - t*(0.004817 + 0.000014*t)) + Math.sin(2*M*rad)*(0.019993 - 0.000101*t) + Math.sin(3*M*rad)*0.000289;
    const omega = 125.04 - 1934.136*t, lambda = L0 + C - 0.00569 - 0.00478*Math.sin(omega*rad);
    const eps0 = 23 + (26 + (21.448 - t*(46.815 + t*(0.00059 - t*0.001813)))/60)/60, eps = eps0 + 0.00256*Math.cos(omega*rad);
    const decl = Math.asin(Math.sin(eps*rad)*Math.sin(lambda*rad));
    const y = Math.tan(eps*rad/2)**2;
    const eqt = 4/rad*(y*Math.sin(2*L0*rad) - 2*e*Math.sin(M*rad) + 4*e*y*Math.sin(M*rad)*Math.cos(2*L0*rad) - 0.5*y*y*Math.sin(4*L0*rad) - 1.25*e*e*Math.sin(2*M*rad));
    const cosH = (Math.cos(90.833*rad) - Math.sin(lat*rad)*Math.sin(decl)) / (Math.cos(lat*rad)*Math.cos(decl));
    if (cosH > 1 || cosH < -1) return cosH > 1 ? "night" : "day";
    const H = Math.acos(cosH)/rad;
    const noon = 720 - 4*lon - eqt; // minutes after UTC midnight
    const base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    return [new Date(base + (noon - 4*H)*60000), new Date(base + (noon + 4*H)*60000)];
  }
  function autoIsNight(now){
    const [lat, lon] = pos(), st = sunTimes(now, lat, lon);
    if (st === "night") return true; if (st === "day") return false;
    return now < st[0] || now >= new Date(st[1].getTime() - LEAD_MIN*60000);
  }
  function sunsetSoon(now){
    const [lat, lon] = pos(), st = sunTimes(now, lat, lon);
    if (!Array.isArray(st)) return null;
    const ms = st[1] - now; return ms > 0 && ms <= LEAD_MIN*60000 ? st[1] : null;
  }
  function mode(){ const m = store.get(KEY_MODE); return m === "day" || m === "night" ? m : "auto" }
  function apply(){
    const m = mode(), night = m === "night" || (m === "auto" && autoIsNight(new Date()));
    const want = night ? "dark" : "light";
    if (document.documentElement.getAttribute("data-theme") !== want) document.documentElement.setAttribute("data-theme", want);
    const b = document.getElementById("themeBtn");
    if (b) {
      b.textContent = m === "auto" ? (night ? "☾ Night (auto)" : "☀ Day (auto)") : (m === "night" ? "☾ Night" : "☀ Day");
      b.title = "Theme: " + (m === "auto" ? "switches to night about 30 minutes before local sunset and back to day at sunrise" : "set by hand") + ". Click to change.";
    }
    const n = document.getElementById("themeNote"), soon = sunsetSoon(new Date());
    if (n) {
      const shut = store.get("sc-note-shut") === new Date().toDateString();
      n.hidden = !soon || shut;
      if (soon) n.querySelector("span").textContent = "Sunset at " + soon.toLocaleTimeString([], {hour:"numeric", minute:"2-digit"}) + ". Maybe a good moment for a break, and a look outside.";
    }
    const l = document.getElementById("themeLoc");
    if (l) l.textContent = store.get(KEY_POS) ? "Using your location for sunset" : "Use my location for sunset";
  }
  window.SC_THEME = { apply, sunTimes, pos };
  apply();
  document.addEventListener("DOMContentLoaded", () => {
    const box = document.createElement("div");
    box.className = "themebox";
    box.innerHTML = '<p id="themeNote" hidden><span></span> <button type="button" class="linkish" aria-label="Dismiss">✕</button></p><button type="button" id="themeBtn"></button><button type="button" id="themeLoc" class="linkish"></button>';
    document.body.appendChild(box);
    document.getElementById("themeBtn").addEventListener("click", () => {
      const next = { auto:"day", day:"night", night:"auto" }[mode()];
      store.set(KEY_MODE, next === "auto" ? null : next); apply();
    });
    document.querySelector("#themeNote button").addEventListener("click", () => { store.set("sc-note-shut", new Date().toDateString()); apply(); });
    document.getElementById("themeLoc").addEventListener("click", () => {
      if (store.get(KEY_POS)) { store.set(KEY_POS, null); apply(); return; }
      if (!navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(p => {
        store.set(KEY_POS, JSON.stringify([+p.coords.latitude.toFixed(2), +p.coords.longitude.toFixed(2)])); apply();
      }, () => {}, { timeout: 15000, maximumAge: 86400000 });
    });
    apply();
    setInterval(apply, 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) apply(); });
  });
})();
