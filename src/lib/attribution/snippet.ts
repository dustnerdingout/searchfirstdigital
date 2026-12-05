/**
 * Tracking snippet for client sites. Stores first-touch landing page, referrer and UTMs,
 * then reports a lead when a form is submitted (or when `sfd.lead(value)` is called).
 * Forms opt out with `data-sfd-ignore`; a value can be set with `data-sfd-value="250"`.
 */
export function trackingSnippet(endpoint: string): string {
  return `<script>
(function(){
  var KEY="sfd_touch", E=${JSON.stringify(endpoint)};
  try {
    var t = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!t) {
      var p = new URLSearchParams(location.search);
      t = { landing_page: location.pathname + location.search, referrer: document.referrer || "",
            utm_source: p.get("utm_source"), utm_medium: p.get("utm_medium"),
            utm_campaign: p.get("utm_campaign"), utm_term: p.get("utm_term") };
      localStorage.setItem(KEY, JSON.stringify(t));
    }
  } catch (e) { t = { landing_page: location.pathname, referrer: document.referrer || "" }; }
  function send(value, label) {
    var body = JSON.stringify(Object.assign({}, t, { value: Number(value) || 0, label: label || document.title }));
    if (navigator.sendBeacon) navigator.sendBeacon(E, new Blob([body], { type: "text/plain" }));
    else fetch(E, { method: "POST", body: body, keepalive: true, headers: { "content-type": "text/plain" } });
  }
  window.sfd = { lead: send };
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (!f || f.hasAttribute("data-sfd-ignore")) return;
    send(f.getAttribute("data-sfd-value"), f.getAttribute("data-sfd-label"));
  }, true);
})();
</script>`;
}
