(function () {
  if (typeof window === "undefined") return;

  function patchMapdCon() {
    if (!window.MapdCon) return;
    const proto = window.MapdCon.prototype;
    if (proto.__nextProxyPatched) return;

    const originalGetEndpoints = proto.getEndpoints;
    if (typeof originalGetEndpoints !== "function") return;

    proto.getEndpoints = function () {
      const eps = originalGetEndpoints.call(this);
      return (eps || []).map((e) => String(e).replace(/\/$/, "") + "/api/thrift");
    };

    proto.__nextProxyPatched = true;
  }

  patchMapdCon();
})();
