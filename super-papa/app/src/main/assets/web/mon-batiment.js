/* Super Papa : « Mon bâtiment » — fiche d'un bâtiment à partir des bases ouvertes de l'État (porté d'Assistant Mairie). */
function _createForOfIteratorHelper(e, t) { var _n = "undefined" != typeof Symbol && e[Symbol.iterator] || e["@@iterator"]; if (!_n) { if (Array.isArray(e) || (_n = _unsupportedIterableToArray(e)) || t && e && "number" == typeof e.length) { _n && (e = _n); var o = 0, F = function F() {}; return { s: F, n: function n() { return o >= e.length ? { done: !0 } : { done: !1, value: e[o++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var a, i, u = !0; return { s: function s() { _n = _n.call(e); }, n: function n() { u = !0; var r = _n.next(); return r.done ? { done: !0 } : { value: r.value, done: u = !1 }; }, e: function e(r) { a = !0, i = r; }, f: function f() { try { if (!u) { var r = _n.return; if (null != r && (r = r.call(_n), Object(r) !== r)) throw TypeError("iterator result is not an object"); } } finally { if (a) throw i; } } }; }
function _callSpread(a, e, l) { return a.apply(e, l); }
function _toConsumableArray(t) { var m = _iterableToArray(t); return m === t ? _arrayLikeToArray(t) : m || _unsupportedIterableToArray(t) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArray(r) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { for (var t, o = [], a = e.call(r); !(t = a.next()).done;) o.push(t.value); return o; } }
function _slicedToArray(e, i) { return _iterableToArrayLimit(e, i) || _unsupportedIterableToArray(e, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(t, e) { if (t) { if ("string" == typeof t) return _arrayLikeToArray(t, e); var o = {}.toString.call(t).slice(8, -1); return "Object" === o && t.constructor && (o = t.constructor.name), "Map" === o || "Set" === o ? Array.from(t) : "Arguments" === o || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(o) ? _arrayLikeToArray(t, e) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _iterableToArrayLimit(r, l) { var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == t || t === ("undefined" != typeof Symbol && [][Symbol.iterator]) || t === []["@@iterator"])) return r; if (null != t) { var e, n, i, a, o = [], u = !0, f = !1; try { if (i = (t = t.call(r)).next, 0 === l) { if (Object(t) !== t) return; u = !1; } else for (; !(u = (e = i.call(t)).done) && (o.push(e.value), o.length !== l); u = !0); } catch (r) { f = !0, n = r; } finally { try { if (!u && null != (a = t.return) && (a = a.call(t), Object(a) !== a)) return; } finally { if (f) throw n; } } return o; } }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
/* Mon bâtiment : fiche d'un bâtiment de la commune à partir des bases ouvertes de l'État. */
(function () {
  'use strict';

  var I = window.App && App._interne;
  if (!I) return;
  var N = window.Natif || null;
  var esc = I.esc,
    PAGES = I.PAGES,
    APRES = I.APRES,
    ACTIONS = {};
  var attentesWeb = {},
    numWeb = 0;
  /* Réponse du téléphone quand une page de l'État est lue par la partie Android (voir Natif.lireWeb). */
  App.webReponse = function (r, code, corps) {
    var f = attentesWeb[r];
    delete attentesWeb[r];
    if (f) f(code, corps);
  };
  var $ = function $(s) {
    return document.querySelector(s);
  };
  var $$ = function $$(s) {
    return Array.prototype.slice.call(document.querySelectorAll(s));
  };
  var NB = " ";
  var fmtN = function fmtN(n) {
    return new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 2
    }).format(n).replace(/[   ]/g, NB);
  };
  var vDate = function vDate(iso) {
    var m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[3] + "/" + m[2] + "/" + m[1] : "";
  };
  var CLEB = "superpapa_batiments";
  function lireB() {
    var base = {
      liste: [],
      poste: "curieux",
      conf: [],
      photo: 0
    };
    try {
      var o = JSON.parse(localStorage.getItem(CLEB));
      if (o && !Array.isArray(o)) for (var k in o) base[k] = o[k];
    } catch (e) {/* vide */}
    return base;
  }
  function ecrireB(o) {
    try {
      localStorage.setItem(CLEB, JSON.stringify(o));
      return true;
    } catch (e) {
      I.toast("Mémoire du téléphone pleine : dossier non gardé.");
      return false;
    }
  }
  var bnorm = function bnorm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  };
  var BAT_LIEUX = ["bâtiment", "batiment", "mairie", "école", "ecole", "collège", "college", "lycée", "lycee", "église", "eglise", "salle des fêtes", "salle des fetes", "gymnase", "salle de sport", "bibliothèque", "bibliotheque", "médiathèque", "mediatheque", "musée", "musee", "restaurant", "commerce", "magasin", "bureau", "bureaux", "banque", "hôtel", "hotel", "maison", "immeuble"];
  function batPhrase(q) {
    var place = String(q || "").replace(/^\s*(je\s+)?(cherche|recherche|trouve|veux trouver|veux)\s+/i, "");
    place = place.replace(/^(un|une|le|la|l['’]|mon|ma)\s*/i, "");
    place = place.replace(new RegExp("^(" + BAT_LIEUX.map(function (k) {
      return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("|") + ")\\b\\s*", "i"), "");
    place = place.replace(/^(à|a|au|aux|dans|sur|près de|pres de|vers|en|de|du|des)\s+/i, "").trim();
    return {
      place: place
    };
  }
  var BAT = {
    q: "",
    cands: [],
    pt: null,
    adr: "",
    cle: "",
    cc: "",
    r: 60,
    main: null,
    voisins: [],
    bdnb: null,
    bdnbNote: "",
    urba: null,
    urbaNote: "",
    geo: null,
    geoNote: "",
    routes: [],
    routesNote: "",
    sir: [],
    sirNote: "",
    msg: "",
    busy: false,
    rot: 30,
    pending: null,
    notes: "",
    dossierId: "",
    projetId: "",
    parcIdu: "",
    parcNote: "",
    energie: "",
    ouv: {},
    ok: false
  };
  /* Accès rapide aux services de l'État : mémoire des réponses (3 jours), requêtes identiques regroupées,
     une seconde tentative si le réseau coupe, et la dernière réponse connue si le service ne répond plus. */
  var BAT_MEM = new Map(),
    BAT_VOL = new Map(),
    BAT_TTL = 3 * 86400000,
    BAT_CACHE = "superpapa_cache_geo";
  var batCacheLire = function batCacheLire() {
    try {
      return JSON.parse(localStorage.getItem(BAT_CACHE)) || {};
    } catch (e) {
      return {};
    }
  };
  var batCacheEcrire = function batCacheEcrire(url, j) {
    try {
      var c = batCacheLire();
      c[url] = {
        t: Date.now(),
        j: j
      };
      var cles = Object.keys(c).sort(function (a, b) {
        return c[b].t - c[a].t;
      });
      cles.slice(120).forEach(function (k) {
        return delete c[k];
      });
      var txt = JSON.stringify(c);
      while (txt.length > 2500000 && Object.keys(c).length > 5) {
        delete c[Object.keys(c).sort(function (a, b) {
          return c[a].t - c[b].t;
        })[0]];
        txt = JSON.stringify(c);
      }
      localStorage.setItem(BAT_CACHE, txt);
    } catch (e) {/* mémoire pleine : on continue sans garder */}
  };
  var batUnFetch = /*#__PURE__*/function () {
    var _batUnFetch = _asyncToGenerator(function* (url, ms) {
      var c = new AbortController();
      var t = setTimeout(function () {
        return c.abort();
      }, ms);
      try {
        var r;
        try {
          r = yield fetch(url, {
            signal: c.signal
          });
        } catch (e) {
          if (!(N && N.lireWeb) || c.signal.aborted) throw e;
          return yield batNatif(url, ms);
        }
        if (!r.ok) {
          var e = new Error("HTTP " + r.status);
          e.status = r.status;
          throw e;
        }
        return yield r.json();
      } finally {
        clearTimeout(t);
      }
    });
    function batUnFetch(_x, _x2) {
      return _batUnFetch.apply(this, arguments);
    }
    return batUnFetch;
  }();
  var batNatif = function batNatif(url, ms) {
    return new Promise(function (ok, non) {
      var k = "w" + ++numWeb;
      var t = setTimeout(function () {
        delete attentesWeb[k];
        non(new Error("délai dépassé"));
      }, ms);
      attentesWeb[k] = function (code, corps) {
        clearTimeout(t);
        if (code >= 200 && code < 300) {
          try {
            ok(JSON.parse(corps));
          } catch (e) {
            non(e);
          }
        } else {
          var e = new Error("HTTP " + code);
          e.status = code || undefined;
          non(e);
        }
      };
      try {
        N.lireWeb(url, k);
      } catch (e) {
        clearTimeout(t);
        delete attentesWeb[k];
        non(e);
      }
    });
  };
  var batTimeout = function batTimeout(url) {
    var m = BAT_MEM.get(url);
    if (m && Date.now() - m.t < BAT_TTL) return Promise.resolve(m.j);
    if (BAT_VOL.has(url)) return BAT_VOL.get(url);
    var p = _asyncToGenerator(function* () {
      var d = batCacheLire()[url];
      if (d && Date.now() - d.t < BAT_TTL) {
        BAT_MEM.set(url, d);
        return d.j;
      }
      try {
        var j;
        try {
          j = yield batUnFetch(url, 9000);
        } catch (e) {
          if (e.status && e.status < 500 && e.status !== 429) throw e;
          yield new Promise(function (r) {
            return setTimeout(r, 600);
          });
          j = yield batUnFetch(url, 12000);
        }
        BAT_MEM.set(url, {
          t: Date.now(),
          j: j
        });
        batCacheEcrire(url, j);
        return j;
      } catch (e) {
        if (d) return d.j;
        throw e;
      }
    })();
    BAT_VOL.set(url, p);
    p.finally(function () {
      return BAT_VOL.delete(url);
    }).catch(function () {});
    return p;
  };
  var batErr = function batErr(autre) {
    return navigator.onLine === false ? "Pas de connexion : ouvre un dossier gardé hors connexion plus bas." : autre;
  };
  var batM = function batM(lon, lat, lon0, lat0) {
    return [(lon - lon0) * 111320 * Math.cos(lat0 * Math.PI / 180), (lat - lat0) * 110540];
  };
  /* Géométrie complète : tous les morceaux du bâtiment et toutes les cours intérieures (trous). */
  var batPolys = function batPolys(g) {
    if (!g || !g.coordinates) return null;
    var P = g.type === "MultiPolygon" ? g.coordinates : g.type === "Polygon" ? [g.coordinates] : [];
    var out = P.map(function (poly) {
      return poly.map(function (r) {
        return r.map(function (p) {
          return [p[0], p[1]];
        });
      }).filter(function (r) {
        return r.length >= 4;
      });
    }).filter(function (poly) {
      return poly.length;
    });
    return out.length ? out : null;
  };
  var batArea = function batArea(ring) {
    if (!ring || ring.length < 4) return 0;
    var lon0 = ring[0][0],
      lat0 = ring[0][1];
    var m = ring.map(function (p) {
      return batM(p[0], p[1], lon0, lat0);
    });
    var a = 0;
    for (var i = 0; i < m.length - 1; i++) a += m[i][0] * m[i + 1][1] - m[i + 1][0] * m[i][1];
    return Math.abs(a) / 2;
  };
  var batAreaP = function batAreaP(P) {
    return (P || []).reduce(function (t, poly) {
      return t + Math.max(0, batArea(poly[0]) - poly.slice(1).reduce(function (h, r) {
        return h + batArea(r);
      }, 0));
    }, 0);
  };
  var batInside = function batInside(ring, lon, lat) {
    var c = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var _ring$i = _slicedToArray(ring[i], 2),
        xi = _ring$i[0],
        yi = _ring$i[1],
        _ring$j = _slicedToArray(ring[j], 2),
        xj = _ring$j[0],
        yj = _ring$j[1];
      if (yi > lat !== yj > lat && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  /* Dedans = dans un contour extérieur et dans aucune de ses cours intérieures. */
  var batInsideP = function batInsideP(P, pt) {
    return (P || []).some(function (poly) {
      return batInside(poly[0], pt[0], pt[1]) && !poly.slice(1).some(function (h) {
        return batInside(h, pt[0], pt[1]);
      });
    });
  };
  var batEdgeRing = function batEdgeRing(ring, pt) {
    var best = 1e9;
    for (var i = 0; i < ring.length - 1; i++) {
      var a = batM(ring[i][0], ring[i][1], pt[0], pt[1]),
        b = batM(ring[i + 1][0], ring[i + 1][1], pt[0], pt[1]);
      var dx = b[0] - a[0],
        dy = b[1] - a[1],
        L = dx * dx + dy * dy;
      var t = L ? -(a[0] * dx + a[1] * dy) / L : 0;
      t = Math.max(0, Math.min(1, t));
      best = Math.min(best, Math.hypot(a[0] + t * dx, a[1] + t * dy));
    }
    return best;
  };
  /* Distance (m) entre un point et le bord d'un bâtiment ; 0 s'il est dedans. */
  var batEdgeP = function batEdgeP(P, pt) {
    var _ref2;
    return batInsideP(P, pt) ? 0 : _callSpread(Math.min, Math, _toConsumableArray((_ref2 = []).concat.apply(_ref2, _toConsumableArray(P || [])).map(function (r) {
      return batEdgeRing(r, pt);
    })));
  };
  var batEdge = function batEdge(x, pt) {
    return Array.isArray(x) && Array.isArray(x[0]) && Array.isArray(x[0][0]) && Array.isArray(x[0][0][0]) ? batEdgeP(x, pt) : batInside(x, pt[0], pt[1]) ? 0 : batEdgeRing(x, pt);
  };
  var batDist = function batDist(a, b) {
    var m = batM(b[0], b[1], a[0], a[1]);
    return Math.hypot(m[0], m[1]);
  };
  /* Centre : centre de gravité du plus grand morceau ; s'il tombe dehors (bâtiment en L, en U, avec cour), un point garanti à l'intérieur. */
  function batCentre(P) {
    var big = P.slice().sort(function (a, b) {
        return batArea(b[0]) - batArea(a[0]);
      })[0],
      r = big[0],
      lon0 = r[0][0],
      lat0 = r[0][1];
    var A = 0,
      cx = 0,
      cy = 0;
    for (var i = 0; i < r.length - 1; i++) {
      var p = batM(r[i][0], r[i][1], lon0, lat0),
        q = batM(r[i + 1][0], r[i + 1][1], lon0, lat0),
        k = p[0] * q[1] - q[0] * p[1];
      A += k;
      cx += (p[0] + q[0]) * k;
      cy += (p[1] + q[1]) * k;
    }
    var kx = 111320 * Math.cos(lat0 * Math.PI / 180);
    var c = A ? [lon0 + cx / (3 * A) / kx, lat0 + cy / (3 * A) / 110540] : [r.reduce(function (t, p) {
      return t + p[0];
    }, 0) / r.length, r.reduce(function (t, p) {
      return t + p[1];
    }, 0) / r.length];
    if (batInsideP([big], c)) return c;
    var y = c[1],
      xs = [];
    big.forEach(function (ring) {
      for (var _i = 0; _i < ring.length - 1; _i++) {
        var _ring$_i = _slicedToArray(ring[_i], 2),
          x1 = _ring$_i[0],
          y1 = _ring$_i[1],
          _ring = _slicedToArray(ring[_i + 1], 2),
          x2 = _ring[0],
          y2 = _ring[1];
        if (y1 > y !== y2 > y) xs.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
    });
    xs.sort(function (a, b) {
      return a - b;
    });
    var best = null;
    for (var _i2 = 0; _i2 + 1 < xs.length; _i2 += 2) if (!best || xs[_i2 + 1] - xs[_i2] > best[1] - best[0]) best = [xs[_i2], xs[_i2 + 1]];
    return best ? [(best[0] + best[1]) / 2, y] : c;
  }
  var batReal = function batReal(m) {
    return m.aire >= 25 && (m.h == null || m.h >= 3) && !m.legere;
  };
  function batBuild(f, pt) {
    var _ref3;
    var p = f.properties || {},
      P = batPolys(f.geometry);
    if (!P) return null;
    var ring = P.slice().sort(function (a, b) {
      return batArea(b[0]) - batArea(a[0]);
    })[0][0];
    var c = batCentre(P);
    var h = typeof p.hauteur === "number" ? p.hauteur : null;
    if (h == null && typeof p.altitude_maximale_toit === "number" && typeof p.altitude_minimale_sol === "number") h = Math.round((p.altitude_maximale_toit - p.altitude_minimale_sol) * 10) / 10;
    var per = (_ref3 = []).concat.apply(_ref3, _toConsumableArray(P)).reduce(function (t, r) {
      for (var i = 0; i < r.length - 1; i++) t += batDist(r[i], r[i + 1]);
      return t;
    }, 0);
    var simpl = P.length > 1 || P.some(function (poly) {
      return poly.length > 1;
    });
    return {
      per: per,
      id: f.id || p.cleabs,
      rnb: p.identifiants_rnb || "",
      polys: P,
      ring: ring,
      simpl: simpl,
      c: c,
      h: h,
      aire: Math.round(batAreaP(P)),
      nature: p.nature || "",
      usage: p.usage_1 || "",
      usage2: p.usage_2 || "",
      etages: p.nombre_d_etages,
      logements: p.nombre_de_logements,
      murs: p.materiaux_des_murs,
      toit: p.materiaux_de_la_toiture,
      legere: !!p.construction_legere,
      maj: String(p.date_modification || "").slice(0, 10),
      pp: p.precision_planimetrique,
      pa: p.precision_altimetrique,
      dist: pt ? Math.round(batDist(pt, c)) : 0,
      de: pt ? Math.round(batEdgeP(P, pt) * 10) / 10 : 0,
      dedans: pt ? batInsideP(P, pt) : false
    };
  }
  /* Un seul analyseur de numéro pour tout le module : 12, 12 bis, 12B, 12 b, 12 ter, 12 C… (le « q » de « quai » n'est pas un suffixe). */
  var SUF = {
    bis: "bis",
    ter: "ter",
    quater: "quater",
    quinquies: "quinquies"
  };
  var SUF_EQ = {
    b: "bis",
    t: "ter",
    q: "quater"
  };
  var ADR_ABR = {
    st: "saint",
    ste: "sainte",
    gal: "general",
    mal: "marechal",
    pdt: "president",
    dr: "docteur",
    prof: "professeur"
  };
  var adrNorm = function adrNorm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim().split(" ").map(function (w) {
      return ADR_ABR[w] || w;
    }).join(" ");
  };
  var RUE_MOTS = /^(rue|avenue|av|boulevard|bd|place|pl|chemin|allee|impasse|quai|route|cours|square|passage|cite|villa|sentier|esplanade|parvis|rond point|lieu dit|ld|hameau|residence|faubourg|fg|promenade|voie|ruelle|chaussee|mail|cour)$/;
  function adrParse(s) {
    var t = " " + adrNorm(s).replace(/(\d)(bis|ter|quater|quinquies|[a-z])\b/g, "$1 $2") + " ";
    var m = t.match(/ (\d+)(?: (bis|ter|quater|quinquies)(?: ([a-z]))?| ([a-z]))?(?= )(.*)$/);
    if (!m) return null;
    var x = m[2] ? SUF[m[2]] + (m[3] ? " " + m[3] : "") : m[4] || "";
    var rest = (m[5] || "").replace(/ \d{5}( .*)?$/, " ").trim();
    var v = rest.split(" ").filter(function (w) {
      return w && !RUE_MOTS.test(w) && w.length > 2 && !/^(de|du|des|la|le|les|aux)$/.test(w);
    });
    return {
      n: m[1],
      x: x,
      v: v
    };
  }
  /* Même numéro et même suffixe. « b » vaut « bis » (t = ter, q = quater) seulement si aucune adresse n'a le suffixe exact. */
  function adrSameNum(want, got, all) {
    if (!want || !got || want.n !== got.n) return false;
    if (want.x === got.x) return true;
    var eq = function eq(a, b) {
      return (SUF_EQ[a] || a) === (SUF_EQ[b] || b);
    };
    if (!eq(want.x, got.x)) return false;
    return !(all || []).some(function (o) {
      return o && o.n === want.n && o.x === want.x;
    });
  }
  /* Même rue : tous les mots utiles du nom le plus court se retrouvent dans l'autre. */
  var adrSameRue = function adrSameRue(a, b) {
    if (!a || !b || !a.v.length || !b.v.length) return false;
    var _ref4 = a.v.length <= b.v.length ? [a.v, b.v] : [b.v, a.v],
      _ref5 = _slicedToArray(_ref4, 2),
      s = _ref5[0],
      l = _ref5[1];
    return s.every(function (w) {
      return l.includes(w);
    });
  };
  /* Bâtiments de la BD TOPO autour d'un point (rayon en mètres, vérifié sur le service le 19/11/2026), toutes les pages. */
  function batTopo(_x3, _x4) {
    return _batTopo.apply(this, arguments);
  }
  function _batTopo() {
    _batTopo = _asyncToGenerator(function* (pt, r) {
      var cql = "DWITHIN(geometrie,POINT(".concat(pt[1], " ").concat(pt[0], "),").concat(r, ",meters)");
      var F = [];
      for (var start = 0; start < 900; start += 300) {
        var j = yield batTimeout("https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:batiment&COUNT=300&STARTINDEX=".concat(start, "&OUTPUTFORMAT=application/json&CQL_FILTER=").concat(encodeURIComponent(cql)));
        F = F.concat(j.features || []);
        if (!(j.numberMatched > start + (j.numberReturned || 0))) break;
      }
      return F;
    });
    return _batTopo.apply(this, arguments);
  }
  /* Parcelle cadastrale qui contient un point (API Carto de l'IGN, sans clé). */
  function batParcelle(_x5) {
    return _batParcelle.apply(this, arguments);
  }
  function _batParcelle() {
    _batParcelle = _asyncToGenerator(function* (pt) {
      var j = yield batTimeout("https://apicarto.ign.fr/api/cadastre/parcelle?geom=" + encodeURIComponent(JSON.stringify({
        type: "Point",
        coordinates: pt
      })));
      var f = j && j.features && j.features[0];
      return f ? {
        idu: f.properties.idu || "",
        polys: batPolys(f.geometry)
      } : null;
    });
    return _batParcelle.apply(this, arguments);
  }
  /* Part de la surface d'un bâtiment qui se trouve dans la parcelle (échantillonnage régulier). */
  function batPart(m, par) {
    var _ref6, _ref7;
    var all = _callSpread((_ref6 = []).concat, _ref6, _toConsumableArray(_callSpread((_ref7 = []).concat, _ref7, _toConsumableArray(m.polys)))),
      xs = all.map(function (p) {
        return p[0];
      }),
      ys = all.map(function (p) {
        return p[1];
      });
    var x0 = Math.min.apply(Math, _toConsumableArray(xs)),
      x1 = Math.max.apply(Math, _toConsumableArray(xs)),
      y0 = Math.min.apply(Math, _toConsumableArray(ys)),
      y1 = Math.max.apply(Math, _toConsumableArray(ys));
    var n = 0,
      k = 0;
    for (var i = 0; i < 24; i++) for (var j = 0; j < 24; j++) {
      var p = [x0 + (i + 0.5) / 24 * (x1 - x0), y0 + (j + 0.5) / 24 * (y1 - y0)];
      if (!batInsideP(m.polys, p)) continue;
      n++;
      if (batInsideP(par.polys, p)) k++;
    }
    return n ? k / n : 0;
  }
  /* Bâtiments officiellement rattachés à l'adresse (Référentiel national des bâtiments), toutes les pages, seulement ceux qui existent. */
  function batRnbAdr(_x6) {
    return _batRnbAdr.apply(this, arguments);
  }
  function _batRnbAdr() {
    _batRnbAdr = _asyncToGenerator(function* (cle) {
      var url = "https://rnb-api.beta.gouv.fr/api/alpha/buildings/address/?cle_interop_ban=".concat(encodeURIComponent(cle)),
        L = [];
      for (var k = 0; url && k < 5; k++) {
        var r = yield batTimeout(url);
        L = L.concat(r && r.results || []);
        url = r && r.next;
      }
      return L.filter(function (b) {
        return b.status === "constructed" && b.is_active !== false;
      });
    });
    return _batRnbAdr.apply(this, arguments);
  }
  var BAT_CONF = {
    sur: "Sûr",
    prob: "Probable",
    conf: "À confirmer"
  };
  function batSetConf(k, why) {
    BAT.conf = k;
    BAT.confWhy = why;
  }
  function batLoad() {
    return _batLoad.apply(this, arguments);
  }
  function _batLoad() {
    _batLoad = _asyncToGenerator(function* () {
      BAT.busy = true;
      BAT.ok = false;
      BAT.choose = null;
      BAT.conf = "";
      BAT.confWhy = "";
      BAT.msg = "Recherche en cours : bâtiments autour du point…";
      batDraw();
      try {
        var pt = BAT.pt;
        /* Les trois sources principales partent en même temps (plus rapide). */
        var pTopo = batTopo(pt, BAT.r);
        var pRnb = BAT.cle ? batRnbAdr(BAT.cle) : null;
        if (pRnb) pRnb.catch(function () {});
        var pPar = BAT.cle ? batParcelle(pt).catch(function () {
          return null;
        }) : null;
        var all = (yield pTopo).map(function (f) {
          return batBuild(f, pt);
        }).filter(Boolean);
        var add = function add(m) {
          if (m && !all.some(function (x) {
            return x.id === m.id;
          })) all.push(m);
        };
        var pick = null;
        BAT.mainSrc = "";
        BAT.mainNote = "";
        BAT.rnbIds = [];
        /* 1. Lien officiel adresse → bâtiment (RNB). */
        if (BAT.cle) {
          try {
            var res = yield pRnb;
            var found = [];
            var _iterator = _createForOfIteratorHelper(res),
              _step;
            try {
              var _loop = function* _loop() {
                var b = _step.value;
                var ids = (b.ext_ids || []).filter(function (e) {
                  return e.source === "bdtopo";
                }).map(function (e) {
                  return e.id;
                });
                var fnd = function fnd() {
                  return all.find(function (m) {
                    return ids.includes(m.id) || String(m.rnb || "").split("/").includes(b.rnb_id);
                  });
                };
                var m = fnd();
                /* Bâtiment officiel hors du rayon : on va le chercher autour de sa propre position. */
                if (!m && b.point && b.point.coordinates) {
                  try {
                    (yield batTopo(b.point.coordinates, 30)).map(function (f) {
                      return batBuild(f, pt);
                    }).filter(Boolean).forEach(add);
                    m = fnd();
                  } catch (e) {/* suite */}
                }
                /* Absent de la BD TOPO : on garde la forme publiée par le RNB (hauteur inconnue). */
                if (!m && b.shape) {
                  m = batBuild({
                    id: "rnb-" + b.rnb_id,
                    geometry: b.shape,
                    properties: {
                      identifiants_rnb: b.rnb_id
                    }
                  }, pt);
                  if (m) {
                    m.rnbForme = 1;
                    add(m);
                  }
                }
                if (m) {
                  m.rnbId = b.rnb_id;
                  found.push(m);
                  BAT.rnbIds.push(b.rnb_id);
                }
              };
              for (_iterator.s(); !(_step = _iterator.n()).done;) {
                yield* _loop();
              }
            } catch (err) {
              _iterator.e(err);
            } finally {
              _iterator.f();
            }
            var vrais = found.filter(batReal),
              _pool = vrais.length ? vrais : found;
            if (_pool.length) {
              _pool.sort(function (a, b) {
                return b.aire - a.aire;
              });
              var top = _pool.filter(function (m) {
                return m.aire >= _pool[0].aire * 0.8;
              }).sort(function (a, b) {
                return a.de - b.de;
              });
              pick = top[0];
              BAT.mainSrc = "rnb";
              if (found.length > 1) BAT.mainNote = "Cette adresse compte " + found.length + " bâtiments dans le référentiel national : le plus grand est retenu, les autres sont en gris sur le plan.";
              if (vrais.length === 1 || vrais.length > 1 && top.length === 1) batSetConf("sur", "Bâtiment officiellement rattaché à cette adresse (référentiel national des bâtiments).");else batSetConf("prob", "Plusieurs bâtiments officiels de taille proche à cette adresse : le plus proche du point d’adresse est retenu.");
            } else if (res.length) BAT.mainNote = "Le bâtiment rattaché à cette adresse dans le référentiel national n’a pas pu être retrouvé dans la base de l’IGN.";
          } catch (e) {
            BAT.mainNote = "Le référentiel national des bâtiments n’a pas répondu : bâtiment choisi d’après le cadastre et la position.";
          }
        }
        var reels = all.filter(batReal),
          pool = reels.length ? reels : all;
        /* Sans numéro (rue, commune) : jamais de bâtiment désigné, l'agent choisit. */
        if (!pick && BAT.noNum) {
          batChooseMode(pool, "Adresse sans numéro : touche ton bâtiment dans la liste ou sur le plan, ou ajoute le numéro.");
          return;
        }
        /* 2. Parcelle cadastrale qui contient le point d'adresse. */
        if (!pick && BAT.cle) {
          try {
            var par = yield pPar;
            BAT.parcelle = par;
            if (par && par.polys) {
              var inP = pool.filter(function (m) {
                return m.de <= 60 && batPart(m, par) > 0.5;
              });
              if (inP.length === 1) {
                pick = inP[0];
                BAT.mainSrc = "parcelle";
                batSetConf("prob", "Seul vrai bâtiment de la parcelle cadastrale de cette adresse.");
              } else if (inP.length > 1) BAT.parcPool = inP;
            }
          } catch (e) {/* cadastre absent : niveau suivant */}
        }
        if (!pick && !BAT.fromGps) {
          var P2 = BAT.parcPool && BAT.parcPool.length ? BAT.parcPool : pool;
          /* 3. Bâtiment qui contient le point. 4. Le plus proche, seulement s'il est nettement plus proche que le deuxième. */
          var dd = P2.filter(function (m) {
            return m.dedans;
          });
          if (dd.length === 1) {
            pick = dd[0];
            BAT.mainSrc = "dedans";
            batSetConf("prob", "Le point de l’adresse est dans ce bâtiment.");
          } else {
            var s = P2.slice().sort(function (a, b) {
              return a.de - b.de;
            });
            if (s[0] && (!s[1] || s[1].de - s[0].de >= 5)) {
              pick = s[0];
              BAT.mainSrc = "geo";
              batSetConf("conf", "Choisi seulement parce qu’il est le plus proche du point de l’adresse.");
            }
          }
          BAT.parcPool = null;
          if (!pick) {
            batChooseMode(P2, "Plusieurs bâtiments possibles à cet endroit : touche le tien.");
            return;
          }
        }
        /* Position seule : on ne devine jamais quand plusieurs vrais bâtiments sont dans la marge d'erreur. */
        if (!pick && BAT.fromGps) {
          var marge = Math.max(10, 2 * (BAT.gpsPrec || 30));
          var near = pool.filter(function (m) {
            return m.de <= marge;
          }).sort(function (a, b) {
            return a.de - b.de;
          });
          if (BAT.gpsPrec > 25) {
            BAT.gpsBad = 1;
            if (BAT.alt && BAT.alt.length) {
              BAT.fromGps = 0;
              BAT.busy = false;
              BAT.ok = false;
              BAT.main = null;
              BAT.cands = BAT.alt;
              BAT.gpsList = 1;
              BAT.msg = "Position trop imprécise (" + BAT.gpsPrec + " m) pour choisir un bâtiment tout seul. Touche ton adresse, recommence près d’une fenêtre, ou écris l’adresse.";
              batDraw();
              return;
            }
            batChooseMode(near.length ? near : pool, "Position trop imprécise (" + BAT.gpsPrec + " m) pour choisir un bâtiment tout seul. Touche ton bâtiment, recommence près d’une fenêtre, ou écris l’adresse.");
            return;
          }
          if (near.length === 1) {
            pick = near[0];
            BAT.mainSrc = "gps";
            batSetConf(pick.dedans && marge <= 20 ? "prob" : "conf", pick.dedans ? "Ta position est dans ce bâtiment, et aucun autre n’est dans la marge d’erreur (" + marge + " m)." : "Seul bâtiment dans la marge d’erreur de la position (" + marge + " m).");
          } else if (BAT.alt && BAT.alt.length > 1) {
            BAT.fromGps = 0;
            BAT.busy = false;
            BAT.ok = false;
            BAT.main = null;
            BAT.cands = BAT.alt;
            BAT.gpsList = 1;
            BAT.msg = "Position mesurée à " + (BAT.gpsPrec || "?") + " m près : " + (near.length || "aucun") + " bâtiment(s) dans la marge d’erreur, la position seule ne permet pas de savoir lequel. Touche ton adresse : le bâtiment officiellement rattaché à l’adresse sera utilisé, et ton choix sera retenu ici.";
            batDraw();
            return;
          } else {
            batChooseMode(near.length ? near : pool, "Plusieurs bâtiments possibles autour de ta position : touche le tien.");
            return;
          }
        }
        yield batFinish(pick, all);
      } catch (e) {
        BAT.ok = false;
        BAT.msg = batErr("Le service n’a pas répondu. Réessaie dans un instant.");
        BAT.busy = false;
        batDraw();
      }
    });
    return _batLoad.apply(this, arguments);
  }
  /* Choix par l'agent : liste des vrais bâtiments les plus proches, numérotés comme sur le plan. */
  function batChooseMode(list, msg) {
    BAT.choose = list.slice().sort(function (a, b) {
      return a.de - b.de;
    }).slice(0, 8);
    BAT.chooseAll = list;
    BAT.main = null;
    BAT.voisins = [];
    BAT.ok = false;
    BAT.busy = false;
    BAT.msg = BAT.choose.length ? msg : "Aucun bâtiment trouvé dans ce rayon. Augmente le rayon ou déplace le point.";
    batDraw();
  }
  function batChoose(i) {
    var m = BAT.choose && BAT.choose[i];
    if (!m) return;
    var all = (BAT.chooseAll || []).slice();
    if (!all.includes(m)) all.push(m);
    BAT.choose = null;
    BAT.mainSrc = "agent";
    BAT.mainNote = "";
    batSetConf("conf", "Bâtiment choisi par toi sur la liste.");
    BAT.busy = true;
    batDraw();
    batFinish(m, all);
  }
  function batSearch(_x7) {
    return _batSearch.apply(this, arguments);
  }
  function _batSearch() {
    _batSearch = _asyncToGenerator(function* (q) {
      BAT.q = q;
      var ph = batPhrase(q);
      BAT.alt = [];
      BAT.choose = null;
      BAT.dossierId = "";
      BAT.projetId = "";
      BAT.notes = "";
      BAT.main = null;
      BAT.parcIdu = "";
      BAT.parcNote = "";
      BAT.energie = "";
      BAT.sir = [];
      BAT.sirNote = "";
      if (!ph.place) {
        BAT.msg = "Donne une adresse, une ville ou un quartier, ou touche « Ma position ».";
        BAT.cands = [];
        batDraw();
        return;
      }
      BAT.busy = true;
      BAT.ok = false;
      BAT.msg = "Recherche en cours : adresse…";
      batDraw();
      try {
        var j = yield batTimeout("https://data.geopf.fr/geocodage/search?q=".concat(encodeURIComponent(ph.place), "&limit=5"));
        BAT.cands = (j.features || []).map(function (f) {
          return {
            lon: f.geometry.coordinates[0],
            lat: f.geometry.coordinates[1],
            label: f.properties.label,
            id: f.properties.type === "housenumber" ? f.properties.id : "",
            cc: f.properties.citycode,
            type: f.properties.type,
            score: f.properties.score
          };
        });
        if (!BAT.cands.length) {
          BAT.msg = "Aucune adresse trouvée. Précise avec la ville ou le code postal.";
          BAT.ok = false;
          BAT.busy = false;
          batDraw();
          return;
        }
        BAT.busy = false;
        BAT.gpsList = 0;
        var want = /^\s*\d/.test(ph.place) ? adrParse(ph.place) : null;
        var parsed = BAT.cands.map(function (c) {
          return adrParse(c.label);
        });
        var okNum = function okNum(i) {
          return want ? adrSameNum(want, parsed[i], parsed) : true;
        };
        /* Un numéro demandé mais absent des réponses : ne jamais prendre un autre numéro tout seul. */
        if (want && !BAT.cands.some(function (c, i) {
          return c.type === "housenumber" && okNum(i);
        })) {
          BAT.ok = false;
          BAT.msg = "Le numéro " + want.n + (want.x ? " " + want.x : "") + " n’a pas été trouvé tel quel. Touche la bonne adresse, ou vérifie le numéro.";
          batDraw();
          return;
        }
        var top = BAT.cands[0];
        if (BAT.cands.length === 1 && okNum(0) || top.score > 0.85 && top.type === "housenumber" && okNum(0) && !(BAT.cands[1] && BAT.cands[1].type === "housenumber" && BAT.cands[1].score > top.score - 0.02)) {
          batPick(0);
          return;
        }
        BAT.ok = false;
        BAT.msg = "Plusieurs adresses trouvées : touche la bonne.";
        batDraw();
      } catch (e) {
        BAT.busy = false;
        BAT.msg = batErr("Le service d’adresses n’a pas répondu. Réessaie.");
        batDraw();
      }
    });
    return _batSearch.apply(this, arguments);
  }
  function batPick(i) {
    var c = BAT.cands[i];
    if (!c) return;
    BAT.pt = [c.lon, c.lat];
    BAT.adr = c.type === "housenumber" ? c.label : "";
    BAT.cle = c.id;
    BAT.cc = c.cc;
    BAT.cands = [];
    BAT.parcelle = null;
    BAT.parcPool = null;
    BAT.noNum = c.type !== "housenumber" ? 1 : 0;
    if (BAT.noNum) BAT.r = Math.max(BAT.r, c.type === "street" ? 100 : 150);
    if (BAT.gpsList && BAT.gpsPt && c.id) {
      var l = batConf().filter(function (x) {
        return x.id !== c.id || batDist([x.glon, x.glat], BAT.gpsPt) > 60;
      });
      l.unshift({
        id: c.id,
        label: c.label,
        cc: c.cc,
        lon: c.lon,
        lat: c.lat,
        glon: BAT.gpsPt[0],
        glat: BAT.gpsPt[1]
      });
      var B = lireB();
      B.conf = l.slice(0, 30);
      ecrireB(B);
    }
    BAT.gpsList = 0;
    BAT.gpsAuto = 0;
    BAT.noAdr = 0;
    BAT.fromGps = 0;
    BAT.gpsBad = 0;
    batLoad();
  }
  /* Position : plusieurs mesures (satellites, Wi-Fi et antennes, mélangées par le téléphone). On écarte les mesures aberrantes et on garde la médiane. */
  var batMed = function batMed(a) {
    var s = a.slice().sort(function (x, y) {
        return x - y;
      }),
      k = s.length >> 1;
    return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
  };
  function batGpsPos(pts) {
    if (!pts.length) return null;
    var m0 = [batMed(pts.map(function (p) {
      return p.lon;
    })), batMed(pts.map(function (p) {
      return p.lat;
    }))];
    var keep = pts.filter(function (p) {
      return batDist(m0, [p.lon, p.lat]) <= 2 * p.acc;
    });
    if (!keep.length) keep = pts.slice().sort(function (a, b) {
      return a.acc - b.acc;
    }).slice(0, 1);
    var last = keep.slice(-5),
      pos = [batMed(last.map(function (p) {
        return p.lon;
      })), batMed(last.map(function (p) {
        return p.lat;
      }))];
    var disp = Math.sqrt(last.reduce(function (t, p) {
      return t + Math.pow(batDist(pos, [p.lon, p.lat]), 2);
    }, 0) / last.length);
    return {
      pos: pos,
      prec: Math.round(Math.max(_callSpread(Math.min, Math, _toConsumableArray(keep.map(function (p) {
        return p.acc;
      }))), disp)),
      n: keep.length
    };
  }
  function batGps() {
    if (!navigator.geolocation) {
      BAT.ok = false;
      BAT.msg = "La position n’est pas disponible sur cet appareil. Écris une adresse.";
      batDraw();
      return;
    }
    BAT.dossierId = "";
    BAT.projetId = "";
    BAT.notes = "";
    BAT.main = null;
    BAT.parcIdu = "";
    BAT.parcNote = "";
    BAT.energie = "";
    BAT.sir = [];
    BAT.sirNote = "";
    BAT.busy = true;
    BAT.ok = false;
    BAT.cands = [];
    BAT.choose = null;
    BAT.gpsBad = 0;
    BAT.msg = "Recherche de ta position : plusieurs mesures, 15 secondes au plus…";
    batDraw();
    var pts = [];
    var done = false,
      wid = null,
      t1 = 0;
    var fin = function fin() {
      if (done) return;
      done = true;
      clearTimeout(t1);
      try {
        navigator.geolocation.clearWatch(wid);
      } catch (e) {/* rien */}
      BAT.stopGps = null;
      var G = batGpsPos(pts);
      if (!G) {
        BAT.busy = false;
        BAT.msg = "Position introuvable. Active la localisation du téléphone (mode « haute précision »), approche-toi d’une fenêtre, ou écris l’adresse.";
        batDraw();
        return;
      }
      BAT.pt = G.pos;
      BAT.gpsPt = G.pos.slice();
      BAT.gpsPrec = G.prec;
      BAT.gpsN = G.n;
      BAT.adr = "";
      BAT.cle = "";
      BAT.cc = "";
      BAT.noAdr = 0;
      BAT.noNum = 0;
      BAT.parcelle = null;
      batGpsAdr();
    };
    var err = function err(er) {
      if (pts.length) {
        fin();
        return;
      }
      done = true;
      clearTimeout(t1);
      try {
        navigator.geolocation.clearWatch(wid);
      } catch (e) {/* rien */}
      BAT.busy = false;
      BAT.ok = false;
      BAT.msg = er && er.code === 1 ? "Position refusée. Pas grave : écris simplement l’adresse. Pour l’autoriser : réglages du téléphone, Applications, Super Papa, Autorisations." : "Position introuvable. Active la localisation du téléphone, approche-toi d’une fenêtre, ou écris une adresse.";
      batDraw();
    };
    try {
      wid = navigator.geolocation.watchPosition(function (p) {
        if (done) return;
        pts.push({
          lon: p.coords.longitude,
          lat: p.coords.latitude,
          acc: p.coords.accuracy || 999
        });
        var G = batGpsPos(pts);
        BAT.msg = "Mesure " + pts.length + " : précision " + G.prec + " m. Je continue pour affiner…";
        batDraw();
        if (G.n >= 4 && G.prec <= 8) fin();
      }, err, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      });
    } catch (e) {
      err(null);
      return;
    }
    t1 = setTimeout(fin, 15000);
    BAT.stopGps = function () {
      done = true;
      clearTimeout(t1);
      try {
        navigator.geolocation.clearWatch(wid);
      } catch (e) {/* rien */}
      BAT.busy = false;
      BAT.msg = "";
      BAT.stopGps = null;
    };
  }
  var batConf = function batConf() {
    return lireB().conf || [];
  };
  function batGpsAdr() {
    return _batGpsAdr.apply(this, arguments);
  }
  function _batGpsAdr() {
    _batGpsAdr = _asyncToGenerator(function* () {
      var pt = BAT.pt,
        R = Math.max(30, 2 * (BAT.gpsPrec || 30) + 15);
      BAT.msg = "Recherche des adresses autour de toi…";
      batDraw();
      var c = [];
      try {
        var rv = yield batTimeout("https://data.geopf.fr/geocodage/reverse?lon=".concat(pt[0], "&lat=").concat(pt[1], "&limit=20&index=address"));
        c = (rv.features || []).filter(function (f) {
          return f.properties && f.properties.type === "housenumber";
        }).map(function (f) {
          return {
            lon: f.geometry.coordinates[0],
            lat: f.geometry.coordinates[1],
            label: f.properties.label,
            id: f.properties.id,
            cc: f.properties.citycode,
            type: "housenumber",
            d: Math.round(batDist(pt, f.geometry.coordinates))
          };
        }).filter(function (x) {
          return x.d <= R;
        });
      } catch (e) {/* sans adresse */}
      var conf = batConf().filter(function (x) {
        return batDist(pt, [x.glon, x.glat]) <= Math.max(30, (BAT.gpsPrec || 30) + 15);
      });
      conf.forEach(function (x) {
        var i = c.findIndex(function (y) {
          return y.id === x.id;
        });
        var o = {
          lon: x.lon,
          lat: x.lat,
          label: x.label,
          id: x.id,
          cc: x.cc,
          type: "housenumber",
          d: Math.round(batDist(pt, [x.lon, x.lat])),
          conf: 1
        };
        if (i >= 0) c.splice(i, 1);
        c.unshift(o);
      });
      var seen = new Set();
      c = c.filter(function (x) {
        return seen.has(x.id) ? false : seen.add(x.id);
      }).sort(function (x, y) {
        return (y.conf || 0) - (x.conf || 0) || x.d - y.d;
      }).slice(0, 8);
      BAT.busy = false;
      var pr = "Position mesurée " + BAT.gpsN + " fois, précision " + BAT.gpsPrec + " m. ";
      if (!c.length) {
        BAT.alt = [];
        BAT.fromGps = 1;
        BAT.msg = pr + "Aucune adresse connue à moins de " + R + " m : le bâtiment est cherché à partir de la position seule.";
        batLoad();
        return;
      }
      BAT.alt = c;
      if (c[0] && c[0].conf && BAT.gpsPrec <= 25) {
        BAT.cands = [c[0]];
        BAT.gpsAuto = 1;
        batPick(0);
        return;
      }
      /* Bâtiment trouvé par la position, puis son adresse officielle (référentiel national des bâtiments). */
      BAT.msg = pr;
      BAT.fromGps = 1;
      batLoad();
    });
    return _batGpsAdr.apply(this, arguments);
  }
  function batNoPick() {
    BAT.noAdr = 1;
    BAT.fromGps = 1;
    BAT.noNum = 0;
    BAT.cands = [];
    BAT.gpsList = 0;
    BAT.adr = "";
    BAT.cle = "";
    BAT.cc = "";
    BAT.alt = [];
    BAT.bdnbNote = "Aucune adresse choisie : bâtiment cherché à partir de la position seule.";
    batLoad();
  }
  function bat3D() {
    var ch = !BAT.main && BAT.choose && BAT.choose.length ? BAT.choose : null;
    var m = BAT.main || (ch ? {
      c: BAT.pt
    } : null);
    if (!m) return "";
    var lon0 = m.c[0],
      lat0 = m.c[1],
      th = BAT.rot * Math.PI / 180,
      co = Math.cos(th),
      si = Math.sin(th),
      R = BAT.r;
    var projM = function projM(x, y0, z) {
      var y = -y0,
        X = x * co - y * si,
        Y = x * si + y * co;
      return [X, -z + Y * 0.5, Y];
    };
    var proj = function proj(p, z) {
      var q = batM(p[0], p[1], lon0, lat0);
      return projM(q[0], q[1], z);
    };
    var list = (ch ? (BAT.chooseAll || ch).filter(function (x) {
      return x.de <= R;
    }).slice(0, 60).concat(ch.filter(function (x) {
      return x.de > R;
    })) : [m].concat(BAT.voisins)).filter(function (x) {
      return x.ring;
    });
    var items = list.map(function (b, i) {
      var hh = b.h != null ? b.h : 3;
      var base = b.ring.map(function (p) {
          return proj(p, 0);
        }),
        top = b.ring.map(function (p) {
          return proj(p, hh);
        });
      var depth = base.reduce(function (s, p) {
        return s + p[2];
      }, 0) / base.length;
      return {
        b: b,
        base: base,
        top: top,
        depth: depth,
        main: !ch && i === 0,
        inc: b.h == null,
        num: ch ? ch.indexOf(b) : -1
      };
    });
    var circ = [];
    for (var k = 0; k < 72; k++) {
      var a = k / 72 * 2 * Math.PI;
      circ.push(projM(R * Math.cos(a), R * Math.sin(a), 0));
    }
    var pts = circ.slice();
    items.forEach(function (it) {
      it.base.concat(it.top).forEach(function (p) {
        return pts.push(p);
      });
    });
    var xs = pts.map(function (p) {
        return p[0];
      }),
      ys = pts.map(function (p) {
        return p[1];
      });
    var x0 = Math.min.apply(Math, _toConsumableArray(xs)),
      x1 = Math.max.apply(Math, _toConsumableArray(xs)),
      y0 = Math.min.apply(Math, _toConsumableArray(ys)),
      y1 = Math.max.apply(Math, _toConsumableArray(ys));
    var W = 320,
      H = 250,
      pad = 14,
      s = Math.min((W - 2 * pad) / Math.max(1, x1 - x0), (H - 2 * pad) / Math.max(1, y1 - y0));
    var tx0 = function tx0(p) {
        return (p[0] - x0) * s + pad + (W - 2 * pad - (x1 - x0) * s) / 2;
      },
      ty0 = function ty0(p) {
        return (p[1] - y0) * s + pad + (H - 2 * pad - (y1 - y0) * s) / 2;
      };
    var T = function T(p) {
      return "".concat(tx0(p).toFixed(1), ",").concat(ty0(p).toFixed(1));
    };
    var cl = "<clipPath id=\"bat-clip\"><polygon points=\"".concat(circ.map(T).join(" "), "\"/></clipPath>");
    var g = "";
    /* Photo aérienne IGN (facultative) posée à plat sous le plan */
    if (photoOn()) {
      var lat = lat0 * Math.PI / 180,
        Rt = 6378137,
        mx = lon0 * Math.PI / 180 * Rt,
        my = Math.log(Math.tan(Math.PI / 4 + lat / 2)) * Rt,
        h = R * 1.05 / Math.cos(lat);
      var url = "https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG:3857&BBOX=".concat([mx - h, my - h, mx + h, my + h].join(","), "&WIDTH=512&HEIGHT=512&FORMAT=image/jpeg");
      var E = R * 1.05,
        nw = projM(-E, E, 0),
        ne = projM(E, E, 0),
        sw = projM(-E, -E, 0);
      var _a = (tx0(ne) - tx0(nw)) / 512,
        b = (ty0(ne) - ty0(nw)) / 512,
        c = (tx0(sw) - tx0(nw)) / 512,
        d = (ty0(sw) - ty0(nw)) / 512;
      g += "<g clip-path=\"url(#bat-clip)\"><image href=\"".concat(url, "\" width=\"512\" height=\"512\" preserveAspectRatio=\"none\" transform=\"matrix(").concat(_a.toFixed(5), " ").concat(b.toFixed(5), " ").concat(c.toFixed(5), " ").concat(d.toFixed(5), " ").concat(tx0(nw).toFixed(2), " ").concat(ty0(nw).toFixed(2), ")\"/></g>");
    }
    g += "<polygon points=\"".concat(circ.map(T).join(" "), "\" fill=\"").concat(photoOn() ? "none" : "transparent", "\" stroke=\"var(--doux)\" stroke-width=\".8\" stroke-dasharray=\"4 3\"/>");
    /* Routes réelles (IGN, BD TOPO), limitées au cercle */
    var photo = photoOn();
    var rg = "",
      lab = [];
    (BAT.routes || []).forEach(function (r) {
      var q = r.p.map(function (c) {
        return proj(c, 0);
      });
      var wm = Math.max(2.5, r.w || (r.i <= 4 ? 7 : r.i <= 5 ? 5 : 3)),
        wpx = Math.max(1.2, wm * s * 0.9);
      var road = ["Sentier", "Chemin", "Escalier", "Piste cyclable"].indexOf(r.t) >= 0 || /sentier|chemin|escalier|piste/i.test(r.t);
      var d = "M" + q.map(T).join(" L");
      rg += "<path d=\"".concat(d, "\" fill=\"none\" stroke=\"").concat(photo ? "#fff" : "var(--doux)", "\" stroke-opacity=\"").concat(road ? 0.6 : photo ? 0.55 : 0.28, "\" stroke-width=\"").concat((road ? 1.2 : wpx).toFixed(1), "\" stroke-linecap=\"round\" stroke-linejoin=\"round\"").concat(r.s !== "0" ? ' stroke-dasharray="4 2"' : "", "/>");
      if (r.n) {
        var len = 0;
        for (var i = 1; i < r.p.length; i++) {
          var _a2 = batM(r.p[i - 1][0], r.p[i - 1][1], lon0, lat0),
            _b = batM(r.p[i][0], r.p[i][1], lon0, lat0);
          len += Math.hypot(_b[0] - _a2[0], _b[1] - _a2[1]);
        }
        lab.push({
          n: r.n,
          len: len,
          q: q
        });
      }
    });
    g += "<g clip-path=\"url(#bat-clip)\">".concat(rg, "</g>");
    var seen = {};
    lab.sort(function (a, b) {
      return b.len - a.len;
    });
    var lt = "",
      nl = 0;
    lab.forEach(function (l) {
      if (seen[l.n] || nl >= 6 || l.len < 18) return;
      seen[l.n] = 1;
      nl++;
      var mid = l.q[Math.floor(l.q.length / 2)];
      lt += "<text x=\"".concat(tx0(mid).toFixed(1), "\" y=\"").concat(ty0(mid).toFixed(1), "\" font-size=\"8\" text-anchor=\"middle\" fill=\"var(--encre)\" stroke=\"var(--carte)\" stroke-width=\"2.4\" paint-order=\"stroke\" style=\"font-weight:600\">").concat(esc(l.n), "</text>");
    });
    items.sort(function (a, b) {
      return a.depth - b.depth;
    });
    items.forEach(function (it) {
      var col = it.main ? "var(--rouge)" : "var(--doux)";
      var walls = [];
      for (var i = 0; i < it.base.length - 1; i++) {
        var _a3 = it.base[i],
          _b2 = it.base[i + 1],
          _c = it.top[i + 1],
          _d = it.top[i];
        var nx = _b2[1] - _a3[1],
          shade = 0.28 + 0.4 * Math.abs(nx / Math.hypot(_b2[0] - _a3[0], _b2[2] - _a3[2] || 1e-6));
        walls.push({
          d: (_a3[2] + _b2[2]) / 2,
          p: "".concat(T(_a3), " ").concat(T(_b2), " ").concat(T(_c), " ").concat(T(_d)),
          o: Math.min(0.75, shade)
        });
      }
      walls.sort(function (a, b) {
        return a.d - b.d;
      });
      walls.forEach(function (w) {
        g += "<polygon points=\"".concat(w.p, "\" fill=\"").concat(col, "\" fill-opacity=\"").concat(w.o.toFixed(2), "\" stroke=\"var(--trait)\" stroke-width=\".6\"").concat(it.inc ? ' stroke-dasharray="3 2"' : "", "/>");
      });
      g += "<polygon points=\"".concat(it.top.map(T).join(" "), "\" fill=\"").concat(it.num >= 0 ? "var(--ambre)" : col, "\" fill-opacity=\"").concat(it.main ? 0.9 : it.num >= 0 ? 0.8 : 0.5, "\" stroke=\"var(--encre)\" stroke-width=\".7\"").concat(it.num >= 0 ? " data-bat=\"batChoix\" data-i=\"".concat(it.num, "\" style=\"cursor:pointer\"") : "", "/>");
    });
    /* Numéros des bâtiments à choisir : écartés les uns des autres pour rester lisibles, reliés à leur bâtiment par un trait. */
    var placed = [];
    items.filter(function (it) {
      return it.num >= 0;
    }).sort(function (a, b) {
      return a.num - b.num;
    }).forEach(function (it) {
      var c0 = it.top.reduce(function (a, p) {
        return [a[0] + tx0(p) / it.top.length, a[1] + ty0(p) / it.top.length];
      }, [0, 0]);
      var c = c0.slice(),
        k = 0;
      while (k < 40 && placed.some(function (p) {
        return Math.hypot(p[0] - c[0], p[1] - c[1]) < 18;
      })) {
        k++;
        var _a4 = k * 0.9;
        c = [c0[0] + Math.cos(_a4) * 9 * Math.sqrt(k), c0[1] + Math.sin(_a4) * 9 * Math.sqrt(k)];
      }
      c = [Math.min(W - 10, Math.max(10, c[0])), Math.min(H - 10, Math.max(10, c[1]))];
      placed.push(c);
      g += "<g data-bat=\"batChoix\" data-i=\"".concat(it.num, "\" style=\"cursor:pointer\">").concat(k ? "<line x1=\"".concat(c0[0].toFixed(1), "\" y1=\"").concat(c0[1].toFixed(1), "\" x2=\"").concat(c[0].toFixed(1), "\" y2=\"").concat(c[1].toFixed(1), "\" stroke=\"var(--encre)\" stroke-width=\".8\"/>") : "", "<circle cx=\"").concat(c[0].toFixed(1), "\" cy=\"").concat(c[1].toFixed(1), "\" r=\"8\" fill=\"var(--carte)\" stroke=\"var(--encre)\" stroke-width=\"1\"/><text x=\"").concat(c[0].toFixed(1), "\" y=\"").concat((c[1] + 3.2).toFixed(1), "\" font-size=\"9\" text-anchor=\"middle\" fill=\"var(--encre)\" style=\"font-weight:700\">").concat(it.num + 1, "</text></g>");
    });
    g += lt;
    if (photo) g += "<text x=\"".concat(W - 4, "\" y=\"").concat(H - 4, "\" font-size=\"7\" text-anchor=\"end\" fill=\"#fff\" stroke=\"#000\" stroke-width=\"1.6\" paint-order=\"stroke\">Photo a\xE9rienne \xA9 IGN</text>");
    return "<svg viewBox=\"0 0 ".concat(W, " ").concat(H, "\" role=\"img\" aria-label=\"Plan en volume : b\xE2timent, voisins et routes dans un rayon de ").concat(R, " m\xE8tres\" class=\"bat-svg\"><defs>").concat(cl, "</defs>").concat(g, "</svg>");
  }
  var douceur = function douceur() {
    return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  };
  var photoOn = function photoOn() {
    return !!lireB().photo;
  };
  var SRC = {
    ban: ["Base adresse nationale", "https://adresse.data.gouv.fr/"],
    bdtopo: ["BD TOPO (IGN)", "https://geoservices.ign.fr/bdtopo"],
    bdnb: ["Base de données nationale des bâtiments (CSTB)", "https://bdnb.io/"],
    rnb: ["Référentiel national des bâtiments", "https://rnb.beta.gouv.fr/"],
    cadastre: ["Cadastre (IGN, API Carto)", "https://cadastre.data.gouv.fr/"],
    gpu: ["Géoportail de l’urbanisme", "https://www.geoportail-urbanisme.gouv.fr/"],
    geor: ["Géorisques (BRGM, ministère de la Transition écologique)", "https://www.georisques.gouv.fr/"],
    sirene: ["Sirene (INSEE), annuaire des entreprises", "https://annuaire-entreprises.data.gouv.fr/"],
    calc: ["Calculé par l’appli", null],
    vous: ["Ton choix", null]
  };
  var TYPEZ = {
    U: "zone urbaine",
    AU: "zone à urbaniser",
    A: "zone agricole",
    N: "zone naturelle ou forestière"
  };
  var urlOk = function urlOk(u) {
    return /^https?:\/\//i.test(String(u || "")) ? String(u) : "";
  };
  /* Activités déclarées à l'adresse (répertoire Sirene de l'INSEE, API Recherche d'entreprises, sans clé) : établissements ouverts au numéro exact (bis, ter compris), dans la même rue. */
  function batSirene() {
    return _batSirene.apply(this, arguments);
  }
  function _batSirene() {
    _batSirene = _asyncToGenerator(function* () {
      BAT.sir = [];
      BAT.sirNote = "";
      var pt = BAT.adrPt || BAT.pt,
        A0 = BAT.cle && BAT.adr ? adrParse(BAT.adr) : null;
      try {
        var L = [];
        var tour = /*#__PURE__*/function () {
          var _tour = _asyncToGenerator(function* (rad) {
            for (var page = 1; page <= 6; page++) {
              var j = yield batTimeout("https://recherche-entreprises.api.gouv.fr/near_point?lat=".concat(pt[1], "&long=").concat(pt[0], "&radius=").concat(rad, "&per_page=25&page=").concat(page, "&limite_matching_etablissements=10"));
              (j && j.results || []).forEach(function (r) {
                return (r.matching_etablissements || []).forEach(function (e) {
                  if (e.etat_administratif && e.etat_administratif !== "A") return;
                  var lat = +e.latitude,
                    lon = +e.longitude,
                    d = isFinite(lat) && isFinite(lon) ? Math.round(batDist(pt, [lon, lat])) : 999;
                  if (A0) {
                    var E = adrParse(e.adresse);
                    if (!E || !adrSameNum(A0, E) || !adrSameRue(A0, E)) return;
                  } else if (d > 10) return;
                  var naf = String(e.activite_principale || r.activite_principale || "");
                  var nom = e.liste_enseignes && e.liste_enseignes[0] || e.nom_commercial || r.nom_complet || r.nom_raison_sociale || "";
                  L.push({
                    nom: String(nom).slice(0, 80),
                    naf: naf,
                    adr: e.adresse || "",
                    d: d
                  });
                });
              });
              if (!j || !j.total_pages || page >= j.total_pages) break;
            }
          });
          function tour(_x0) {
            return _tour.apply(this, arguments);
          }
          return tour;
        }();
        yield tour(A0 ? 0.015 : 0.01);
        if (A0 && !L.length) yield tour(0.05);
        var seen = new Set();
        BAT.sir = L.filter(function (x) {
          var k = x.nom + x.naf;
          if (seen.has(k)) return false;
          seen.add(k);
          return true;
        }).sort(function (a, b) {
          return a.d - b.d;
        }).slice(0, 15);
        if (!BAT.sir.length) BAT.sirNote = A0 ? "Aucune entreprise en activité déclarée à ce numéro dans Sirene." : "Sans adresse choisie, les activités déclarées ne sont pas recherchées au numéro exact.";
      } catch (e) {
        BAT.sirNote = "Le répertoire des entreprises (INSEE) n’a pas répondu : activités non affichées.";
      }
    });
    return _batSirene.apply(this, arguments);
  }
  /* Le bâtiment est choisi : il s'affiche tout de suite, puis les compléments arrivent en même temps. */
  function batFinish(_x8, _x9) {
    return _batFinish.apply(this, arguments);
  }
  function _batFinish() {
    _batFinish = _asyncToGenerator(function* (pick, all) {
      var pt = BAT.pt;
      all = all.slice().sort(function (a, b) {
        return (b === pick) - (a === pick) || a.de - b.de;
      });
      BAT.main = pick;
      BAT.voisins = all.filter(function (m) {
        return m !== pick;
      }).slice(0, 12);
      BAT.bdnb = null;
      BAT.bdnbNote = "";
      BAT.urba = null;
      BAT.urbaNote = "";
      BAT.routes = [];
      BAT.routesNote = "";
      BAT.geo = null;
      BAT.geoNote = "";
      BAT.energie = "";
      BAT.parcNote = "";
      if (!BAT.parcelle || !BAT.parcelle.idu) BAT.parcIdu = "";else BAT.parcIdu = BAT.parcelle.idu;
      var cle = BAT.cle,
        cc = BAT.cc;
      if (!cle && !BAT.noAdr && (pick.rnbId || pick.rnb)) {
        try {
          var rid = pick.rnbId || String(pick.rnb).split("/")[0];
          var b = yield batTimeout("https://rnb-api.beta.gouv.fr/api/alpha/buildings/".concat(encodeURIComponent(rid), "/"));
          var ad = (b && b.addresses || []).filter(function (a) {
            return a.id;
          });
          if (ad.length) {
            var lab = function lab(a) {
              return ([a.street_number, a.street_rep, a.street].filter(Boolean).join(" ").replace(/^(\d+) (bis|ter|quater)\b/i, "$1$2") + " " + (a.city_zipcode || "") + " " + (a.city_name || "")).replace(/\s+/g, " ").trim();
            };
            var ref = BAT.gpsPt || pt,
              alt = BAT.alt || [];
            var sc = ad.map(function (a) {
              var o = alt.find(function (x) {
                return x.id === a.id;
              });
              return {
                a: a,
                o: o,
                d: o ? batDist(ref, [o.lon, o.lat]) : 1e9
              };
            }).sort(function (x, y) {
              return x.d - y.d;
            });
            var a0 = sc[0].a;
            cle = a0.id;
            cc = a0.city_insee_code;
            BAT.cle = cle;
            BAT.cc = cc;
            BAT.adr = lab(a0);
            if (!sc[0].o && ad.length > 1) batSetConf("conf", (BAT.confWhy ? BAT.confWhy + " " : "") + "Adresse à confirmer : ce bâtiment a plusieurs adresses officielles.");
            if (ad.length > 1) BAT.bdnbNote = "Ce bâtiment a " + ad.length + " adresses officielles : " + ad.map(lab).join(" ; ") + "." + (sc[0].o ? " Celle retenue est la plus proche de ta position." : " Aucune ne figure parmi les adresses proches : adresse à confirmer.");
          }
        } catch (e) {/* adresse par la base adresse nationale */}
      }
      if (!cle && !BAT.noAdr) {
        try {
          var rv = yield batTimeout("https://data.geopf.fr/geocodage/reverse?lon=".concat(pick.c[0], "&lat=").concat(pick.c[1], "&limit=5&index=address"));
          var autres = all.filter(function (m) {
            return m !== pick && batReal(m);
          });
          var ok = (rv.features || []).filter(function (ft) {
            return ft.properties && ft.properties.type === "housenumber" && ft.geometry;
          }).map(function (ft) {
            return {
              ft: ft,
              d: batEdgeP(pick.polys, ft.geometry.coordinates)
            };
          }).filter(function (o) {
            return o.d <= 6 && autres.every(function (m) {
              return batEdgeP(m.polys, o.ft.geometry.coordinates) > o.d;
            });
          }).sort(function (a, b) {
            return a.d - b.d;
          });
          if (ok.length) {
            var ft = ok[0].ft;
            cle = ft.properties.id;
            cc = ft.properties.citycode;
            BAT.adr = BAT.adr || ft.properties.label;
          } else BAT.bdnbNote = "Aucune adresse connue n’est clairement rattachée à ce bâtiment : adresse non affichée.";
        } catch (e) {/* sans adresse */}
      }
      BAT.adrPt = BAT.cle ? BAT.pt : null;
      BAT.ok = true;
      BAT.busy = false;
      BAT.msg = "Bâtiment trouvé" + (BAT.adr ? " : " + BAT.adr : "") + ". " + (BAT.mainNote ? BAT.mainNote + " " : "") + (BAT.voisins.length ? BAT.voisins.length + " bâtiment" + (BAT.voisins.length > 1 ? "s" : "") + " voisin" + (BAT.voisins.length > 1 ? "s" : "") + " dans " + BAT.r + " m. " : "Aucun voisin dans " + BAT.r + " m. ") + "La fiche est juste en dessous ; les autres informations arrivent.";
      batDraw();
      var dz = $("#bat-fiche");
      if (dz && dz.scrollIntoView) dz.scrollIntoView({
        behavior: douceur(),
        block: "start"
      });
      var tBdnb = _asyncToGenerator(function* () {
        try {
          var sel = "batiment_groupe_id,surface_emprise_sol,nb_niveau,annee_construction,mat_mur_txt,mat_toit_txt,usage_principal_bdnb_open,fiabilite_emprise_sol,fiabilite_hauteur,nb_log,alea_sismique,alea_radon,alea_argile,alea_debordement,alea_ruissellement,alea_submersion_marine,distance_monument_historique,denomination_monument_historique,perimetre_bat_historique,l_parcelle_id";
          var B = "https://api.bdnb.io/v1/bdnb/donnees/";
          var _rid = pick.rnbId || String(pick.rnb || "").split("/")[0];
          if (_rid) {
            var c = yield batTimeout("".concat(B, "batiment_construction?rnb_id=eq.").concat(encodeURIComponent(_rid), "&select=batiment_groupe_id&limit=3"));
            var gid = c && c[0] && c[0].batiment_groupe_id;
            if (gid) {
              var g = yield batTimeout("".concat(B, "batiment_groupe_complet?batiment_groupe_id=eq.").concat(encodeURIComponent(gid), "&select=").concat(sel, "&limit=1"));
              if (g && g[0]) {
                BAT.bdnb = g[0];
                BAT.bdnb.batiment_groupe_id = gid;
                BAT.bdnbSrc = "rnb";
                return;
              }
            }
          }
          if (cle && cc) {
            var _b3 = yield batTimeout("".concat(B, "batiment_groupe_complet?code_commune_insee=eq.").concat(encodeURIComponent(cc), "&cle_interop_adr_principale_ban=eq.").concat(encodeURIComponent(cle), "&select=").concat(sel, "&limit=10"));
            var L = (_b3 || []).filter(function (x) {
              return x && x.surface_emprise_sol;
            });
            var sP = BAT.parcelle && BAT.parcelle.polys ? all.filter(function (m) {
              return batPart(m, BAT.parcelle) > 0.5;
            }).reduce(function (t, m) {
              return t + m.aire;
            }, 0) : 0;
            var ec = function ec(x, ref) {
              return ref ? Math.abs(x.surface_emprise_sol - ref) / Math.max(1, ref) : 9;
            };
            var _ok = L.map(function (x) {
              return {
                x: x,
                e: Math.min(ec(x, pick.aire), ec(x, sP))
              };
            }).filter(function (o) {
              return o.e <= 0.3;
            }).sort(function (p, q) {
              return p.e - q.e;
            });
            BAT.bdnb = _ok.length ? _ok[0].x : null;
            BAT.bdnbSrc = "adresse";
            if (!BAT.bdnb) BAT.bdnbNote = BAT.bdnbNote || (L.length ? "La base nationale des bâtiments a " + L.length + " bâtiment(s) à cette adresse, mais aucun ne correspond au bâtiment trouvé : ses données ne sont pas utilisées." : "Cette adresse n’est pas dans la base nationale des bâtiments.");
          } else if (!_rid) BAT.bdnbNote = BAT.bdnbNote || "Sans adresse ni identifiant national, la base nationale des bâtiments n’est pas consultée.";
        } catch (e) {
          BAT.bdnbNote = "La base nationale des bâtiments n’a pas répondu : seules les données de l’IGN sont affichées.";
        }
      })();
      /* Étiquette énergie : demande séparée, pour qu'un échec ne gêne pas le reste de la base nationale. */
      var tEnergie = tBdnb.then(/*#__PURE__*/_asyncToGenerator(function* () {
        var gid = BAT.bdnb && BAT.bdnb.batiment_groupe_id;
        if (!gid) return;
        try {
          var r = yield batTimeout("https://api.bdnb.io/v1/bdnb/donnees/batiment_groupe_dpe_representatif_logement?batiment_groupe_id=eq.".concat(encodeURIComponent(gid), "&select=classe_bilan_dpe&limit=1"));
          var c = r && r[0] && r[0].classe_bilan_dpe;
          if (c && /^[A-G]$/.test(String(c))) BAT.energie = String(c);
        } catch (e) {/* étiquette non fournie */}
      }));
      var tPar = _asyncToGenerator(function* () {
        if (BAT.parcIdu) return;
        try {
          var _ref1 = BAT.fromGps || BAT.noNum || BAT.mainSrc === "agent" || !BAT.adrPt ? pick.c : BAT.pt;
          var par = yield batParcelle(_ref1);
          if (par && par.idu) {
            BAT.parcelle = par;
            BAT.parcIdu = par.idu;
          } else BAT.parcNote = "Aucune parcelle cadastrale trouvée à ce point.";
        } catch (e) {
          BAT.parcNote = "Le cadastre (IGN) n’a pas répondu : parcelle non affichée.";
        }
      })();
      var tUrba = _asyncToGenerator(function* () {
        try {
          var g = yield batTimeout("https://apicarto.ign.fr/api/gpu/zone-urba?geom=" + encodeURIComponent(JSON.stringify({
            type: "Point",
            coordinates: pick.c
          })));
          var q = g && g.features && g.features[0] && g.features[0].properties;
          if (q) BAT.urba = {
            z: q.libelle || "",
            t: q.typezone || "",
            l: q.libelong || "",
            doc: q.idurba || "",
            d: String(q.datvalid || ""),
            u: urlOk(q.urlfic)
          };else BAT.urbaNote = "Aucun zonage d’urbanisme trouvé à ce point dans le Géoportail de l’urbanisme.";
        } catch (e) {
          BAT.urbaNote = "Le Géoportail de l’urbanisme n’a pas répondu : zonage non affiché.";
        }
      })();
      var tRoutes = _asyncToGenerator(function* () {
        try {
          var pn = "geometrie,nature,nom_voie_ban_gauche,nom_voie_ban_droite,nom_collaboratif_gauche,importance,largeur_de_chaussee,position_par_rapport_au_sol,etat_de_l_objet,fictif";
          var rj = yield batTimeout("https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:troncon_de_route&COUNT=400&OUTPUTFORMAT=application/json&PROPERTYNAME=".concat(encodeURIComponent(pn), "&CQL_FILTER=").concat(encodeURIComponent("DWITHIN(geometrie,POINT(".concat(pt[1], " ").concat(pt[0], "),").concat(BAT.r + 15, ",meters)"))));
          (rj.features || []).forEach(function (f) {
            var q = f.properties || {},
              g = f.geometry;
            if (!g || q.fictif || q.etat_de_l_objet && q.etat_de_l_objet !== "En service") return;
            var lines = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
            var nom = q.nom_voie_ban_gauche || q.nom_voie_ban_droite || q.nom_collaboratif_gauche || "";
            lines.forEach(function (l) {
              if (l.length > 1) BAT.routes.push({
                n: nom,
                t: q.nature || "",
                w: q.largeur_de_chaussee || null,
                i: q.importance || "",
                s: q.position_par_rapport_au_sol || "0",
                p: l.map(function (c) {
                  return [Math.round(c[0] * 1e6) / 1e6, Math.round(c[1] * 1e6) / 1e6];
                })
              });
            });
          });
          if (!BAT.routes.length) BAT.routesNote = "Aucune route trouvée dans ce cercle dans la base de l’IGN.";
        } catch (e) {
          BAT.routesNote = "Les routes de l’IGN n’ont pas répondu : le plan est affiché sans les routes.";
        }
      })();
      var tGeo = _asyncToGenerator(function* () {
        try {
          var G = "https://georisques.gouv.fr/api/v1/",
            ll = pick.c[0] + "," + pick.c[1];
          var _yield$Promise$all = yield Promise.all([batTimeout(G + "installations_classees?latlon=" + ll + "&rayon=500&page=1&page_size=10"), batTimeout(G + "cavites?latlon=" + ll + "&rayon=500&page=1&page_size=10")]),
            _yield$Promise$all2 = _slicedToArray(_yield$Promise$all, 2),
            a = _yield$Promise$all2[0],
            _b4 = _yield$Promise$all2[1];
          var dist = function dist(o) {
            return typeof o.longitude === "number" && typeof o.latitude === "number" ? Math.round(batDist(pick.c, [o.longitude, o.latitude])) : null;
          };
          BAT.geo = {
            n1: a && a.results || 0,
            n2: _b4 && _b4.results || 0,
            icpe: (a && a.data || []).slice(0, 5).map(function (o) {
              return {
                n: o.raisonSociale || "",
                r: o.regime || "",
                sv: o.statutSeveso || "",
                e: o.etatActivite || "",
                d: dist(o)
              };
            }),
            cav: (_b4 && _b4.data || []).slice(0, 5).map(function (o) {
              return {
                n: o.nom || "",
                t: o.type || "",
                d: dist(o)
              };
            })
          };
        } catch (e) {
          BAT.geoNote = "Géorisques n’a pas répondu : installations classées et cavités non affichées.";
        }
      })();
      var tSir = batSirene();
      var T = [tBdnb, tEnergie, tPar, tUrba, tRoutes, tGeo, tSir];
      T.forEach(function (p) {
        return p.then(function () {
          if (BAT.main === pick) batDraw();
        });
      });
      yield Promise.all(T.map(function (p) {
        return p.then(function () {}, function () {});
      }));
      if (BAT.main !== pick) return;
      BAT.msg = BAT.msg.replace(" ; les autres informations arrivent.", ".");
      batDraw();
    });
    return _batFinish.apply(this, arguments);
  }
  /* ---------- Données déduites du bâtiment, rangées par section : chaque valeur garde sa source ---------- */
  function batFacts() {
    var m = BAT.main;
    if (!m) return null;
    var b = BAT.bdnb || {};
    var S = {
      identite: [],
      batiment: [],
      detail: [],
      urbanisme: [],
      risques: [],
      activites: [],
      voirie: []
    };
    var add = function add(sec, l, v, s, k, n, lien) {
      if (v != null && v !== "") S[sec].push({
        l: l,
        v: String(v),
        s: s,
        k: k || "donnee",
        n: n || "",
        lien: lien || null
      });
    };
    var vide = function vide(sec, l, v, n) {
      return S[sec].push({
        l: l,
        v: v || "Non fournie par la source",
        s: null,
        k: "vide",
        n: n || ""
      });
    };
    /* Identité */
    if (BAT.conf) add("identite", "Choix du bâtiment", BAT_CONF[BAT.conf] + (BAT.confWhy ? " : " + BAT.confWhy : ""), BAT.mainSrc === "rnb" ? "rnb" : BAT.mainSrc === "parcelle" ? "cadastre" : BAT.mainSrc === "agent" ? "vous" : "bdtopo", BAT.conf === "sur" ? "donnee" : "estime");
    if (BAT.adr) add("identite", "Adresse", BAT.adr, "ban");else vide("identite", "Adresse", "Non confirmée : aucune adresse officielle n’est clairement rattachée à ce bâtiment.");
    var parc = BAT.parcIdu || (Array.isArray(b.l_parcelle_id) && b.l_parcelle_id.length ? b.l_parcelle_id.join(", ") : "");
    if (parc) add("identite", "Parcelle cadastrale (identifiant)", parc, BAT.parcIdu ? "cadastre" : "bdnb");else vide("identite", "Parcelle cadastrale (identifiant)", "Non trouvée", BAT.parcNote);
    var rid = m.rnbId || m.rnb;
    if (rid) add("identite", "Identifiant du bâtiment (RNB)", rid, "rnb");else vide("identite", "Identifiant du bâtiment (RNB)", "Non fourni par la source");
    add("identite", "Coordonnées (centre du bâtiment)", "latitude " + m.c[1].toFixed(5) + " ; longitude " + m.c[0].toFixed(5), "bdtopo", "donnee");
    /* Le bâtiment */
    var emprise = b.surface_emprise_sol || m.aire;
    var eIGN = !b.surface_emprise_sol;
    var aErr = eIGN && m.pp != null && m.per ? Math.round(m.per * m.pp) : null;
    add("batiment", "Surface au sol", emprise ? fmtN(emprise) + NB + "m²" + (aErr != null ? " (± " + fmtN(aErr) + NB + "m², soit ± " + Math.round(aErr / emprise * 100) + NB + "%)" : " (marge non publiée)") : null, b.surface_emprise_sol ? "bdnb" : "calc", b.surface_emprise_sol ? "donnee" : "estime", b.surface_emprise_sol ? "" : "Calculée à partir du contour IGN.");
    var hErr = m.h != null && m.pa != null ? m.pa : null;
    if (m.h != null) add("batiment", "Hauteur", fmtN(m.h) + NB + "m" + (hErr != null ? " (± " + fmtN(hErr) + NB + "m)" : " (marge non publiée)"), "bdtopo");else vide("batiment", "Hauteur", "Non fournie par l’IGN");
    var niv = b.nb_niveau || (typeof m.etages === "number" && m.etages > 0 ? m.etages : null),
      nivS = b.nb_niveau ? "bdnb" : "bdtopo",
      nivK = "donnee",
      nivN = "";
    if (!niv && m.h) {
      niv = Math.max(1, Math.round(m.h / 3));
      nivS = "calc";
      nivK = "estime";
      nivN = "Estimé : hauteur divisée par 3 m, hypothèse à vérifier sur place.";
    }
    if (niv) add("batiment", "Étages (niveaux)", niv, nivS, nivK, nivN);else vide("batiment", "Étages (niveaux)");
    var log = b.nb_log != null ? b.nb_log : m.logements;
    if (log != null && log !== "") add("batiment", "Logements", log, b.nb_log != null ? "bdnb" : "bdtopo");else vide("batiment", "Logements");
    var us = b.usage_principal_bdnb_open || (m.usage && !/indiff/i.test(m.usage) ? m.usage : "");
    if (us) add("batiment", "Usage", us, b.usage_principal_bdnb_open ? "bdnb" : "bdtopo");else vide("batiment", "Usage");
    var mu = b.mat_mur_txt ? String(b.mat_mur_txt).toLowerCase() : m.murs;
    if (mu) add("batiment", "Matériaux des murs", mu, b.mat_mur_txt ? "bdnb" : "bdtopo");else vide("batiment", "Matériaux des murs");
    var mt = b.mat_toit_txt ? String(b.mat_toit_txt).toLowerCase() : m.toit;
    if (mt) add("batiment", "Matériaux du toit", mt, b.mat_toit_txt ? "bdnb" : "bdtopo");else vide("batiment", "Matériaux du toit");
    if (b.annee_construction) add("batiment", "Année de construction", b.annee_construction, "bdnb");else vide("batiment", "Année de construction");
    if (BAT.energie) add("batiment", "Étiquette énergie (diagnostic de performance énergétique)", BAT.energie, "bdnb");else vide("batiment", "Étiquette énergie (diagnostic de performance énergétique)");
    add("batiment", "Construction légère", m.legere ? "oui" : null, "bdtopo");
    if (b.surface_emprise_sol && m.aire && Math.abs(b.surface_emprise_sol - m.aire) / Math.max(1, b.surface_emprise_sol) > 0.3) add("detail", "Écart entre les deux sources de surface", "Contour IGN : " + fmtN(m.aire) + NB + "m² contre " + fmtN(b.surface_emprise_sol) + NB + "m² : à vérifier sur place", "calc", "estime");
    add("detail", "Donnée IGN mise à jour le", m.maj ? vDate(m.maj) : null, "bdtopo", "donnee", "Plus elle est ancienne, plus il faut vérifier.");
    add("detail", "Précision de la position", m.pp != null ? "environ " + fmtN(m.pp) + NB + "m" : null, "bdtopo");
    add("detail", "Précision de la hauteur", m.pa != null ? "environ " + fmtN(m.pa) + NB + "m" : null, "bdtopo");
    add("detail", "Fiabilité de la surface", b.fiabilite_emprise_sol ? String(b.fiabilite_emprise_sol).toLowerCase() : null, "bdnb");
    add("detail", "Fiabilité de la hauteur", b.fiabilite_hauteur ? String(b.fiabilite_hauteur).toLowerCase() : null, "bdnb");
    /* Urbanisme */
    if (BAT.urba) {
      var u = BAT.urba,
        dd = /^\d{8}$/.test(u.d) ? u.d.slice(0, 4) + "-" + u.d.slice(4, 6) + "-" + u.d.slice(6) : "";
      add("urbanisme", "Zone du plan local d’urbanisme", (u.z || u.t || "Zone sans nom") + (u.t && TYPEZ[u.t] ? " (" + TYPEZ[u.t] + ")" : u.t && u.t !== u.z ? " (" + u.t + ")" : ""), "gpu");
      add("urbanisme", "Libellé complet de la zone", u.l, "gpu");
      add("urbanisme", "Document d’urbanisme", u.doc ? u.doc + (dd ? ", validé le " + vDate(dd) : "") : null, "gpu", "donnee", "Le règlement de la zone est à lire dans ce document.");
      if (u.u) add("urbanisme", "Règlement ou pièce liée à la zone", "Lien fourni par la source", "gpu", "donnee", "", {
        t: "Ouvrir le document",
        u: u.u
      });
    }
    if (b.distance_monument_historique != null) add("urbanisme", "Monument historique le plus proche", fmtN(Math.round(b.distance_monument_historique)) + NB + "m" + (b.denomination_monument_historique ? " : " + b.denomination_monument_historique : ""), "bdnb");else if (BAT.bdnb) vide("urbanisme", "Monument historique le plus proche", "Non indiqué par la base");
    if (b.perimetre_bat_historique != null && b.perimetre_bat_historique !== "") add("urbanisme", "Périmètre de protection des monuments historiques", b.perimetre_bat_historique === true ? "oui, dans un périmètre" : b.perimetre_bat_historique === false ? "non" : String(b.perimetre_bat_historique), "bdnb");
    /* Risques */
    add("risques", "Séisme", b.alea_sismique, "bdnb");
    add("risques", "Radon", b.alea_radon, "bdnb");
    add("risques", "Argile (retrait-gonflement)", b.alea_argile, "bdnb");
    add("risques", "Débordement de cours d’eau", b.alea_debordement, "bdnb");
    add("risques", "Ruissellement", b.alea_ruissellement, "bdnb");
    add("risques", "Submersion marine", b.alea_submersion_marine, "bdnb");
    if (BAT.geo) {
      var g = BAT.geo,
        ds = function ds(x) {
          return x.d != null ? x.d + NB + "m" : "distance inconnue";
        };
      add("risques", "Installations classées à moins de 500 m", g.n1 ? g.n1 + (g.n1 > g.icpe.length ? " (les " + g.icpe.length + " premières)" : "") + " : " + g.icpe.map(function (x) {
        return (x.n || "sans nom") + " (" + [x.r, x.sv, x.e, ds(x)].filter(Boolean).join(", ") + ")";
      }).join(" ; ") : "aucune", "geor");
      add("risques", "Cavités souterraines à moins de 500 m", g.n2 ? g.n2 + " : " + g.cav.map(function (x) {
        return (x.n || "sans nom") + " (" + [x.t, ds(x)].filter(Boolean).join(", ") + ")";
      }).join(" ; ") : "aucune recensée", "geor");
    }
    /* Activités à l'adresse */
    (BAT.sir || []).forEach(function (x) {
      return add("activites", "Établissement déclaré à l’adresse", x.nom || "Sans nom", "sirene", "donnee", "Code d’activité " + (x.naf || "non indiqué") + ".");
    });
    /* Voirie proche */
    var vo = {};
    (BAT.routes || []).forEach(function (r) {
      if (!r.n) return;
      var d = Math.min.apply(null, r.p.map(function (p) {
        return batDist(m.c, p);
      }));
      var k = r.n;
      if (!vo[k] || d < vo[k].d) vo[k] = {
        n: r.n,
        t: r.t,
        w: r.w,
        d: Math.round(d)
      };
    });
    Object.keys(vo).map(function (k) {
      return vo[k];
    }).sort(function (a, c) {
      return a.d - c.d;
    }).slice(0, 6).forEach(function (x) {
      return add("voirie", x.t || "Voie", x.n, "bdtopo", "donnee", "À environ " + x.d + " m" + (x.w ? ", chaussée d’environ " + fmtN(x.w) + " m" : "") + ".");
    });
    return S;
  }
  var secNotes = {
    batiment: function batiment() {
      return [BAT.bdnbNote];
    },
    urbanisme: function urbanisme() {
      return [BAT.urbaNote];
    },
    risques: function risques() {
      return [BAT.geoNote, BAT.bdnb ? "" : BAT.bdnbNote];
    },
    activites: function activites() {
      return [BAT.sirNote];
    },
    voirie: function voirie() {
      return [BAT.routesNote];
    }
  };
  var rowH = function rowH(x) {
    var s = x.s && SRC[x.s];
    var src = s ? s[1] ? "<a href=\"#\" class=\"source\" data-bat=\"ouvrirLien\" data-url=\"".concat(esc(s[1]), "\">").concat(esc(s[0]), "</a>") : esc(s[0]) : "";
    var et = x.k === "vide" ? "" : "<span class=\"etiquette ".concat(x.k === "estime" ? "ambre" : "vert", "\">").concat(x.k === "estime" ? "Calculé ou estimé" : "Donnée officielle", "</span> ");
    var lien = x.lien ? "<div><a href=\"#\" class=\"source\" data-bat=\"ouvrirLien\" data-url=\"".concat(esc(x.lien.u), "\">").concat(esc(x.lien.t), "</a></div>") : "";
    return "<div class=\"bat-ligne\"><div class=\"bat-l\">".concat(esc(x.l), "</div><div class=\"bat-v").concat(x.k === "vide" ? " doux" : "", "\">").concat(esc(x.v), "</div>").concat(lien, "<div class=\"bat-s\">").concat(et).concat(src).concat(x.n ? " " + esc(x.n) : "", "</div></div>");
  };
  var POSTES = {
    curieux: {
      t: "Curieux",
      ordre: ["identite", "vue", "batiment", "risques", "urbanisme", "activites"],
      ouvert: ["identite", "vue"]
    },
    habitant: {
      t: "J’y habite",
      ordre: ["risques", "batiment", "urbanisme", "identite", "vue", "activites"],
      ouvert: ["risques", "batiment"]
    },
    manager: {
      t: "Manager du site",
      ordre: ["batiment", "risques", "activites", "identite", "vue", "urbanisme"],
      ouvert: ["batiment", "risques"]
    },
    projet: {
      t: "Achat ou travaux",
      ordre: ["urbanisme", "risques", "batiment", "identite", "vue", "activites"],
      ouvert: ["urbanisme", "risques"]
    }
  };
  var SEC_T = {
    identite: "Identité",
    batiment: "Le bâtiment",
    urbanisme: "Urbanisme",
    risques: "Risques",
    activites: "Activités à l’adresse et voirie proche",
    vue: "Vue 3D et carte"
  };
  var VERIF = "<div class=\"encadre-verif\">\xC0 v\xE9rifier sur place : ces donn\xE9es ouvertes peuvent \xEAtre anciennes ou incompl\xE8tes.</div>";
  function batVueCorps() {
    var m = BAT.main;
    if (!m) return "";
    var lon = m.c[0].toFixed(6),
      lat = m.c[1].toFixed(6);
    var geo = "https://cartes.gouv.fr/explorer-les-cartes/?c=".concat(lon, "%2C").concat(lat, "&z=19&l=ORTHOIMAGERY.ORTHOPHOTOS%24GEOPORTAIL%3AOGC%3AWMTS%281%3B1%3B1%3B0%29%2CCADASTRALPARCELS.PARCELLAIRE_EXPRESS%24GEOPORTAIL%3AOGC%3AWMTS%281%3B1%3B1%3B0%29");
    var miss = BAT.voisins.concat([m]).filter(function (x) {
      return x.h == null;
    }).length;
    return "".concat(bat3D(), "<div class=\"rangee\"><button class=\"bouton second\" data-bat=\"batPhoto\">").concat(photoOn() ? "Retirer la photo aérienne" : "Ajouter la photo aérienne", "</button><a href=\"#\" class=\"bouton second\" data-bat=\"ouvrirLien\" data-url=\"").concat(esc(geo), "\" style=\"text-decoration:none\">Ouvrir la carte (cartes.gouv.fr)</a></div>\n    <label>Tourner le volume</label><input id=\"bat-rot\" type=\"range\" min=\"0\" max=\"359\" value=\"").concat(BAT.rot, "\" aria-label=\"Tourner le volume\">\n    <p class=\"doux\">").concat(m.simpl ? "Forme simplifiée : ce bâtiment a une cour intérieure ou plusieurs morceaux ; seul le plus grand contour est dessiné, mais la surface au sol les compte tous. " : "", "Contour et hauteur seulement, toit plat. Le b\xE2timent choisi est en rouge, les voisins en gris (").concat(BAT.voisins.length, " dans ").concat(BAT.r, " m)").concat(miss ? " ; " + miss + " bâtiment(s) sans hauteur connue sont dessinés à 3 m en pointillés (inexact)" : "", ". La photo a\xE9rienne vue du dessus peut \xEAtre un peu d\xE9cal\xE9e par rapport aux contours.</p>\n    <div class=\"bat-s\"><span class=\"etiquette vert\">Donn\xE9e officielle</span> <a href=\"#\" class=\"source\" data-bat=\"ouvrirLien\" data-url=\"https://geoservices.ign.fr/bdtopo\">BD TOPO (IGN)</a>, <a href=\"#\" class=\"source\" data-bat=\"ouvrirLien\" data-url=\"https://geoservices.ign.fr/bdortho\">photo a\xE9rienne BD ORTHO (IGN)</a></div>").concat(VERIF);
  }
  function batFicheHTML() {
    var m = BAT.main;
    if (!m) {
      if (BAT.choose && BAT.choose.length) {
        return "<div class=\"carte\"><h3>Choisis le b\xE2timent</h3>".concat(BAT.choose.map(function (x, i) {
          return "<button type=\"button\" class=\"bouton second bat-choix\" data-bat=\"batChoix\" data-i=\"".concat(i, "\">").concat(esc("Bâtiment " + (i + 1) + " : " + (x.de ? "à " + fmtN(Math.round(x.de)) + " m" : "au point indiqué") + " · " + fmtN(x.aire) + " m² au sol" + (x.h != null ? " · " + fmtN(x.h) + " m de haut" : "") + (x.usage ? " · " + x.usage : "")), "</button>");
        }).join("")).concat(BAT.gpsBad ? "<button type=\"button\" class=\"bouton second bat-choix\" data-bat=\"batGps\">Recommencer pr\xE8s d\u2019une fen\xEAtre</button>" : "", "<p class=\"doux\">Les num\xE9ros sont les m\xEAmes que sur le plan ci-dessous.</p>").concat(bat3D(), "</div>");
      }
      return "";
    }
    var S = batFacts(),
      P = POSTES[lireB().poste] || POSTES.curieux;
    var rows = function rows(k) {
      return S[k].map(rowH).join("");
    };
    var notes = function notes(k) {
      return secNotes[k] ? secNotes[k]().filter(Boolean).map(function (n) {
        return "<div class=\"encadre-alerte\">".concat(esc(n), "</div>");
      }).join("") : "";
    };
    var corps = {
      identite: function identite() {
        return rows("identite") + notes("identite");
      },
      batiment: function batiment() {
        return rows("batiment") + notes("batiment") + (S.detail.length ? "<details class=\"bat-detail\"><summary>Pr\xE9cisions et fiabilit\xE9 des donn\xE9es</summary>".concat(rows("detail"), "</details>") : "");
      },
      urbanisme: function urbanisme() {
        return (rows("urbanisme") || "") + notes("urbanisme") + "<div class=\"bat-s\">Avant des travaux, le r\xE8glement de la zone se lit dans le document d\u2019urbanisme, \xE0 la mairie ou en ligne.</div>";
      },
      risques: function risques() {
        return (rows("risques") || "<div class=\"bat-v doux\">Aucune donn\xE9e de risque re\xE7ue pour ce b\xE2timent.</div>") + notes("risques") + "<div class=\"bat-s\">Pour un \xE9tat complet des risques : <a href=\"#\" class=\"source\" data-bat=\"ouvrirLien\" data-url=\"".concat(esc(SRC.geor[1]), "\">").concat(esc(SRC.geor[0]), "</a>.</div>");
      },
      activites: function activites() {
        return (rows("activites") || "<div class=\"bat-v doux\">Aucune activit\xE9 trouv\xE9e.</div>") + notes("activites") + "<details class=\"bat-detail\"><summary>Voirie proche</summary>".concat(rows("voirie") || "<div class=\"bat-v doux\">Aucune voie nomm\xE9e trouv\xE9e.</div>").concat(notes("voirie"), "</details>");
      },
      vue: batVueCorps
    };
    var lonlat = BAT.adr || "Position " + m.c[1].toFixed(5) + " ; " + m.c[0].toFixed(5);
    var pick = function pick(k) {
      var r = S.identite.concat(S.batiment, S.urbanisme).find(function (x) {
        return x.l === k;
      });
      return r;
    };
    var resume = ["Parcelle cadastrale (identifiant)", "Surface au sol", "Hauteur", "Étages (niveaux)", "Zone du plan local d’urbanisme"].map(pick).filter(function (x) {
      return x && x.k !== "vide";
    }).map(function (x) {
      return "<div class=\"bat-ligne\"><div class=\"bat-l\">".concat(esc(x.l), "</div><div class=\"bat-v\">").concat(esc(x.v), "</div><div class=\"bat-s\">").concat(esc((SRC[x.s] || [""])[0]), "</div></div>");
    }).join("");
    var h = "<div class=\"carte\"><h3>".concat(esc(lonlat), "</h3>").concat(BAT.conf ? "<span class=\"etiquette ".concat(BAT.conf === "sur" ? "vert" : BAT.conf === "prob" ? "ambre" : "rouge", "\">Choix du b\xE2timent : ").concat(esc(BAT_CONF[BAT.conf]), "</span>") : "").concat(resume).concat(VERIF, "</div>");
    h += P.ordre.map(function (k) {
      var open = BAT.ouv[k] != null ? BAT.ouv[k] : P.ouvert.indexOf(k) >= 0;
      return "<details class=\"bat-sec\" data-k=\"".concat(k, "\"").concat(open ? " open" : "", "><summary><span>").concat(SEC_T[k]).concat(P.ouvert.indexOf(k) >= 0 ? " <span class=\"etiquette\">Utile pour toi</span>" : "", "</span></summary><div class=\"bat-corps\">").concat(corps[k]()).concat(k === "vue" ? "" : VERIF, "</div></details>");
    }).join("");
    return h;
  }
  var batSaved = function batSaved() {
    return lireB().liste || [];
  };
  function batSnapshot() {
    var nt = $("#bat-notes");
    if (nt) BAT.notes = nt.value;
    return {
      id: BAT.dossierId || "b" + Date.now(),
      when: new Date().toISOString(),
      adr: BAT.adr,
      pt: BAT.pt,
      r: BAT.r,
      main: BAT.main,
      voisins: BAT.voisins,
      bdnb: BAT.bdnb,
      bdnbNote: BAT.bdnbNote,
      urba: BAT.urba,
      urbaNote: BAT.urbaNote,
      geo: BAT.geo,
      geoNote: BAT.geoNote,
      routes: BAT.routes,
      routesNote: BAT.routesNote,
      conf: BAT.conf || "",
      confWhy: BAT.confWhy || "",
      mainSrc: BAT.mainSrc || "",
      sir: BAT.sir || [],
      sirNote: BAT.sirNote || "",
      parc: BAT.parcIdu || "",
      parcNote: BAT.parcNote || "",
      energie: BAT.energie || "",
      notes: BAT.notes || "",
      projetId: BAT.projetId || ""
    };
  }
  var batKo = function batKo(o) {
    return Math.max(1, Math.round(JSON.stringify(o).length / 1024));
  };
  function batText() {
    var S = batFacts();
    if (!S) return "";
    var dump = function dump(k, t) {
      return S[k].length ? t + "\n" + S[k].map(function (x) {
        return "- " + x.l + " : " + x.v + (x.s && SRC[x.s] ? " (" + SRC[x.s][0] + ")" : "");
      }).join("\n") + "\n" : "";
    };
    return "Bâtiment : " + (BAT.adr || "position " + BAT.pt[1].toFixed(5) + ", " + BAT.pt[0].toFixed(5)) + "\n" + dump("identite", "Identité") + dump("batiment", "Le bâtiment") + dump("urbanisme", "Urbanisme") + dump("risques", "Risques") + dump("activites", "Activités à l’adresse") + dump("voirie", "Voirie proche") + (BAT.notes ? "Notes : " + BAT.notes + "\n" : "") + "Données ouvertes : à vérifier sur place.";
  }
  function batSavedHTML() {
    var l = batSaved();
    return l.length ? "<h2>Dossiers gard\xE9s hors connexion</h2>".concat(l.map(function (d, i) {
      return "<div class=\"carte\"><h3>".concat(esc(d.adr || "Position " + d.pt[1].toFixed(4) + ", " + d.pt[0].toFixed(4)), "</h3><div class=\"doux\">").concat(esc(new Date(d.when).toLocaleDateString("fr-FR")), " \xB7 ").concat(batKo(d)).concat(NB, "Ko").concat(d.notes ? " · avec notes" : "", "</div><div class=\"rangee\"><button class=\"bouton second\" data-bat=\"batOuvrir\" data-i=\"").concat(i, "\">Ouvrir</button><button class=\"bouton danger\" data-bat=\"batSuppr\" data-i=\"").concat(i, "\">Supprimer</button></div></div>");
    }).join("")) : "";
  }
  function batActionsHTML() {
    if (!BAT.main) return "";
    var pend = BAT.pending;
    if (pend === "save") return "<div class=\"carte\"><p>Garder ce dossier sur le t\xE9l\xE9phone (".concat(batKo(batSnapshot()), " Ko), pour le consulter sans connexion ?</p><div class=\"rangee\"><button class=\"bouton\" data-bat=\"batSauveOui\">Oui, garder</button><button class=\"bouton second\" data-bat=\"batNon\">Non</button></div></div>");
    if (pend === "share") return "<div class=\"carte\"><p>Envoyer la fiche du b\xE2timent en texte (".concat(Math.max(1, Math.round(batText().length / 1024)), " Ko) ? Tu choisis ensuite \xE0 qui, rien n\u2019est envoy\xE9 avant.</p><div class=\"rangee\"><button class=\"bouton\" data-bat=\"batPartageOui\">Oui, envoyer</button><button class=\"bouton second\" data-bat=\"batNon\">Non</button></div></div>");
    return "<div class=\"rangee\"><button class=\"bouton second\" data-bat=\"batSauve\">".concat(BAT.dossierId ? "Mettre à jour le dossier gardé" : "Garder hors connexion", "</button><button class=\"bouton second\" data-bat=\"batPartage\">Envoyer la fiche</button><button class=\"bouton second\" data-bat=\"batActualiser\">Relire les sources maintenant</button></div><div class=\"doux\">Les r\xE9ponses des services de l\u2019\xC9tat sont gard\xE9es 3 jours pour aller plus vite.</div>");
  }
  function batNotesHTML() {
    if (!BAT.main) return "";
    return "<div class=\"carte\"><h3>Notes sur ce b\xE2timent</h3><textarea id=\"bat-notes\" placeholder=\"Tes remarques, contacts, travaux pr\xE9vus, d\xE9marches en cours\u2026\">".concat(esc(BAT.notes || ""), "</textarea><div class=\"doux\">Les notes sont gard\xE9es avec le dossier hors connexion.</div><div class=\"rangee\"><button class=\"bouton second\" data-bat=\"batProjet\">").concat(BAT.projetId && I.D().projets.some(function (p) {
      return p.id === BAT.projetId;
    }) ? "Voir le projet lié" : "Projet lié", "</button></div></div>");
  }
  function batPosteHTML() {
    var p = lireB().poste;
    return "<div class=\"carte\"><h3>Je regarde comme :</h3><div class=\"bat-poste\">".concat(Object.keys(POSTES).map(function (k) {
      return "<button class=\"bouton ".concat(p === k ? "" : "second", "\" data-bat=\"batPoste\" data-p=\"").concat(k, "\">").concat(POSTES[k].t, "</button>");
    }).join(""), "</div><div class=\"doux\">La fiche met en avant ce qui te sert le plus ; le reste reste accessible.</div></div>");
  }
  var notesCle = "";
  function batDraw() {
    var set = function set(id, h) {
      var el = $("#" + id);
      if (el) el.innerHTML = h;
    };
    if (!$("#bat-msg")) return;
    var cands = BAT.cands.length > 1 || BAT.gpsList ? "".concat(BAT.cands.map(function (c, i) {
      return "<button type=\"button\" class=\"bouton second bat-choix\" data-bat=\"batAdresse\" data-i=\"".concat(i, "\">").concat(esc(c.label)).concat(c.d != null ? "<span class=\"doux\"> \xB7 \xE0 ".concat(c.d, " m").concat(c.conf ? " · déjà confirmée ici" : "", "</span>") : "", "</button>");
    }).join("")).concat(BAT.gpsList ? "<button type=\"button\" class=\"bouton second bat-choix\" data-bat=\"batSansAdresse\">Aucune de ces adresses : continuer avec la position seule</button>" : "") : "";
    var msg = BAT.msg ? "<div class=\"carte\" aria-live=\"polite\"><strong>".concat(esc(BAT.msg), "</strong></div>") : "";
    set("bat-msg", msg + cands + (BAT.ok && BAT.main && BAT.alt && BAT.alt.length > 1 ? "<button class=\"bouton second\" data-bat=\"batAutres\">Pas la bonne adresse ? Voir les adresses proches</button>" : ""));
    $$('[data-bat="batChercher"],[data-bat="batGps"]').forEach(function (x) {
      x.disabled = !!BAT.busy;
    });
    set("bat-fiche", batFicheHTML());
    var cle = BAT.main ? (BAT.main.id || "") + "|" + BAT.dossierId : "";
    if (cle !== notesCle || !$("#bat-notes") && BAT.main) {
      notesCle = cle;
      set("bat-notescarte", batNotesHTML());
    }
    set("bat-actions", batActionsHTML());
    set("bat-saved", batSavedHTML());
  }
  function batPage() {
    var h = "<div id=\"bat-poste\">".concat(batPosteHTML(), "</div>\n    <div class=\"carte\"><h3>Chercher un b\xE2timent</h3>\n      <label for=\"bat-q\">Adresse du b\xE2timent</label>\n      <input id=\"bat-q\" type=\"search\" autocomplete=\"off\" placeholder=\"Num\xE9ro, rue, commune\" enterkeyhint=\"search\">\n      <div class=\"rangee\"><button class=\"bouton\" data-bat=\"batChercher\">Chercher cette adresse</button><button class=\"bouton second\" data-bat=\"batGps\">Utiliser ma position</button></div>\n      <details class=\"bat-detail\"><summary>Affiner la recherche</summary><label for=\"bat-r\">Rayon autour du point pour les b\xE2timents voisins</label><select id=\"bat-r\" ><option value=\"30\">30 m</option><option value=\"60\">60 m</option><option value=\"100\">100 m</option><option value=\"150\">150 m</option></select></details>\n      <div class=\"doux\">Chercher envoie l\u2019adresse ou la position aux services publics (IGN, CSTB, INSEE, BRGM) : rien d\u2019autre, aucun compte.</div>\n    </div>\n    <div id=\"bat-msg\"></div><div id=\"bat-fiche\"></div><div id=\"bat-notescarte\"></div><div id=\"bat-actions\"></div><div id=\"bat-saved\"></div>\n    <div class=\"encadre-verif\">Sources : IGN (BD TOPO, photo a\xE9rienne, G\xE9oportail de l\u2019urbanisme, cadastre), base adresse nationale, CSTB (base nationale des b\xE2timents), r\xE9f\xE9rentiel national des b\xE2timents, INSEE (Sirene), G\xE9orisques. Licence Ouverte 2.0. Ces donn\xE9es donnent une premi\xE8re id\xE9e : v\xE9rifie-les avant toute d\xE9cision (achat, travaux, s\xE9curit\xE9).</div>");
    return I.entete("Sources officielles gratuites", "Mon bâtiment", {}) + '<div class="bat"><p class="doux">Chez toi, ton lieu de travail, un monument : tape une adresse et découvre le bâtiment en volume.</p>' + h + '</div>';
  }
  function batAvant() {
    notesCle = "";
    var qi = $("#bat-q");
    if (qi) qi.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        batSearch(qi.value);
      }
    });
    var r = $("#bat-r");
    if (r) r.value = String(BAT.r);
    if (qi && BAT.q) qi.value = BAT.q;
    batDraw();
  }
  /* ---------- actions ---------- */
  ACTIONS.batChercher = function () {
    var q = $("#bat-q");
    if (q) batSearch(q.value);
  };
  ACTIONS.batGps = function () {
    batGps();
  };
  ACTIONS.batAdresse = function (d) {
    batPick(+d.i);
  };
  ACTIONS.batChoix = function (d) {
    batChoose(+d.i);
  };
  ACTIONS.batSansAdresse = function () {
    batNoPick();
  };
  ACTIONS.batAutres = function () {
    BAT.cands = BAT.alt || [];
    BAT.gpsList = 1;
    BAT.msg = "Touche ton adresse :";
    BAT.ok = false;
    batDraw();
  };
  ACTIONS.batRayon = function (d, el) {
    BAT.r = +el.value;
    if (BAT.pt && !BAT.busy) batLoad();else batDraw();
  };
  ACTIONS.batPoste = function (d) {
    var B = lireB();
    B.poste = POSTES[d.p] ? d.p : "curieux";
    ecrireB(B);
    BAT.ouv = {};
    var el = $("#bat-poste");
    if (el) el.innerHTML = batPosteHTML();
    batDraw();
  };
  ACTIONS.batPhoto = function () {
    var B = lireB();
    B.photo = B.photo ? 0 : 1;
    ecrireB(B);
    batDraw();
  };
  ACTIONS.batSauve = function () {
    BAT.pending = "save";
    batDraw();
  };
  ACTIONS.batPartage = function () {
    BAT.pending = "share";
    batDraw();
  };
  ACTIONS.batNon = function () {
    BAT.pending = null;
    batDraw();
  };
  ACTIONS.batSauveOui = function () {
    var B = lireB(),
      s = batSnapshot(),
      i = B.liste.findIndex(function (x) {
        return x.id === s.id;
      });
    if (i >= 0) B.liste[i] = s;else B.liste.unshift(s);
    B.liste = B.liste.slice(0, 20);
    if (ecrireB(B)) {
      BAT.dossierId = s.id;
      I.toast("Dossier gardé : il s’ouvre sans connexion.");
    }
    BAT.pending = null;
    batDraw();
  };
  ACTIONS.batPartageOui = function () {
    var t = batText();
    BAT.pending = null;
    batDraw();
    if (N && N.partagerTexte) N.partagerTexte("Mon bâtiment", t);else if (I.copier) {
      I.copier(t);
    }
  };
  ACTIONS.batOuvrir = function (d) {
    var x = batSaved()[+d.i];
    if (!x) return;
    Object.assign(BAT, {
      pt: x.pt,
      adr: x.adr,
      r: x.r,
      main: x.main,
      voisins: x.voisins,
      bdnb: x.bdnb,
      bdnbNote: x.bdnbNote,
      urba: x.urba || null,
      urbaNote: x.urbaNote || "",
      geo: x.geo || null,
      geoNote: x.geoNote || "",
      routes: x.routes || [],
      routesNote: x.routesNote || "",
      conf: x.conf || "",
      confWhy: x.confWhy || "",
      mainSrc: x.mainSrc || "",
      sir: x.sir || [],
      sirNote: x.sirNote || "",
      parcIdu: x.parc || "",
      parcNote: x.parcNote || "",
      energie: x.energie || "",
      notes: x.notes || "",
      projetId: x.projetId || "",
      dossierId: x.id,
      parcelle: null,
      choose: null,
      cands: [],
      gpsList: 0,
      ok: true,
      busy: false,
      pending: null,
      ouv: {},
      cle: "",
      cc: "",
      adrPt: null,
      alt: [],
      msg: "Dossier ouvert depuis le téléphone, sans connexion."
    });
    var r = $("#bat-r");
    if (r) r.value = String(BAT.r);
    notesCle = "";
    batDraw();
    var dz = $("#bat-fiche");
    if (dz && dz.scrollIntoView) dz.scrollIntoView({
      behavior: douceur(),
      block: "start"
    });
  };
  ACTIONS.batSuppr = function (d) {
    var x = batSaved()[+d.i];
    if (!x) return;
    I.ouvrirFenetre("Supprimer ce dossier ?", "<p>" + esc(x.adr || "Dossier sans adresse") + " : la fiche gardée et ses notes seront effacées du téléphone.</p>", '<button class="bouton second" data-act="fermer">Garder</button><button class="bouton danger" data-bat="batSupprOui" data-i="' + +d.i + '">Supprimer</button>');
  };
  ACTIONS.batSupprOui = function (d) {
    I.fermerFenetre();
    var B = lireB();
    var x = B.liste[+d.i];
    B.liste.splice(+d.i, 1);
    ecrireB(B);
    if (x && x.id === BAT.dossierId) BAT.dossierId = "";
    batDraw();
  };
  ACTIONS.batProjet = function () {
    var D = I.D(),
      nt = $("#bat-notes");
    if (nt) BAT.notes = nt.value;
    var ex = BAT.projetId && D.projets.find(function (p) {
      return p.id === BAT.projetId;
    });
    if (ex) {
      I.aller("projetEdit", {
        id: ex.id
      });
      return;
    }
    if (!BAT.main) return;
    var titre = ("Bâtiment : " + (BAT.adr || "position " + BAT.main.c[1].toFixed(5) + ", " + BAT.main.c[0].toFixed(5))).slice(0, 120);
    var jour = new Date().toISOString().slice(0, 10);
    var p = {
      id: I.id(),
      titre: titre,
      cat: "Perso",
      statut: "afaire",
      duree: "",
      cout: "",
      ageLimite: "",
      lien: "",
      notes: BAT.notes || "",
      etape: "",
      etapeDate: "",
      essentiel: false,
      maj: jour
    };
    D.projets.push(p);
    I.sauver();
    BAT.projetId = p.id;
    var B = lireB(),
      i = B.liste.findIndex(function (x) {
        return x.id === BAT.dossierId;
      });
    if (i >= 0) {
      B.liste[i].projetId = p.id;
      ecrireB(B);
    }
    I.toast("Projet créé à partir du bâtiment.");
    I.aller("projetEdit", {
      id: p.id
    });
  };
  ACTIONS.batNotes = function (d, el) {
    BAT.notes = el.value;
    var B = lireB(),
      i = B.liste.findIndex(function (x) {
        return x.id === BAT.dossierId;
      });
    if (i >= 0) {
      B.liste[i].notes = BAT.notes;
      if (ecrireB(B)) I.toast("Notes enregistrées.");
    }
  };
  /* Saisie en direct : rotation du volume, notes, ouverture des sections. */
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (t && t.id === "bat-rot") {
      BAT.rot = +t.value;
      var el = $(".bat-svg");
      if (el && BAT.main) el.outerHTML = bat3D();
    } else if (t && t.id === "bat-notes") BAT.notes = t.value;
  });
  document.addEventListener("toggle", function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains("bat-sec")) BAT.ouv[t.dataset.k] = t.open;
  }, true);
  ACTIONS.ouvrirLien = function (d) {
    I.ouvrirLien(d.url);
  };
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-bat]");
    if (!b || b.disabled || !ACTIONS[b.getAttribute("data-bat")]) return;
    e.preventDefault();
    ACTIONS[b.getAttribute("data-bat")](b.dataset || {
      i: b.getAttribute("data-i")
    }, b);
  });
  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "bat-r") ACTIONS.batRayon(null, e.target);
  });
  PAGES.batiment = batPage;
  I.NOMS.batiment = "Mon bâtiment";
  APRES.batiment = function () {
    document.querySelectorAll(".onglet").forEach(function (b) {
      var on = b.getAttribute("data-onglet") === "outils";
      b.classList.toggle("actif", on);
      b.setAttribute("aria-current", on ? "page" : "false");
    });
    batAvant();
  };
  var ecran = document.getElementById("ecran");
  if (ecran && window.MutationObserver) new MutationObserver(function () {
    if (BAT.stopGps && !document.getElementById("bat-msg")) BAT.stopGps();
  }).observe(ecran, {
    childList: true
  });
  var batViderCache = function batViderCache() {
    BAT_MEM.clear();
    try {
      localStorage.removeItem(BAT_CACHE);
    } catch (e) {}
  };
  ACTIONS.batActualiser = function () {
    batViderCache();
    if (BAT.pt) batLoad();
  };
  window.BATIMENT = {
    page: batPage,
    viderCache: batViderCache,
    etat: BAT
  };
})();
