/* Manuel SatJam : coloration syntaxique (mêmes catégories que l'éditeur), ancres, plan mobile. */
(function () {
  "use strict";
  function set(s) { var o = {}; s.split(" ").forEach(function (k) { o[k] = 1; }); return o; }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function span(c, t) { return '<span class="' + c + '">' + esc(t) + "</span>"; }

  var SJ = {
    st: set("system library import porttype type component composite port connect requirement"),
    bh: set("param var state initial tags transition from to rate timer delay receive on when do branch prob init"),
    sc: set("event at activate deactivate set of disconnect simulation repetitions autogenerate"),
    md: set("in out inactive disabled color unit outage restore loss latency datarate")
  };
  var PRISM = set("ctmc dtmc mdp module endmodule const double int bool init label formula rewards endrewards true false global");
  var NED = set("network module simple channel submodules connections parameters gates input output allowunconnected for import package double bool string int default volatile");
  var ACT = set("send emit and or not true false");
  var CPP = set("class virtual override return switch case if else double int bool const static namespace public protected private new delete void struct for while nullptr true false");

  var RE = /(\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*")|(\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(->|-->|:=)|([A-Za-z_][A-Za-z0-9_]*)/g;

  function lex(src, word, hash) {
    var out = "", last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(src))) {
      if (m[1] && m[1].charAt(0) === "#" && !hash) { // pas un commentaire dans ce langage
        out += esc(src.slice(last, m.index + 1)); last = m.index + 1; RE.lastIndex = last; continue;
      }
      out += esc(src.slice(last, m.index));
      if (m[1]) out += span("t-com", m[1]);
      else if (m[2]) out += span("t-str", m[2]);
      else if (m[3]) out += span("t-num", m[3]);
      else if (m[4]) out += span("t-ar", m[4]);
      else out += word(m[5], src, RE.lastIndex);
      last = RE.lastIndex;
    }
    return out + esc(src.slice(last));
  }

  var hl = {
    sj: function (s) {
      return lex(s, function (w, src, end) {
        if (SJ.st[w]) return span("t-st", w);
        if (SJ.bh[w]) return span("t-bh", w);
        if (SJ.sc[w]) return span("t-sc", w);
        if (SJ.md[w]) return span("t-md", w);
        if (w === "h") return span("t-un", w);
        return esc(w);
      }, false);
    },
    prism: function (s) { return lex(s, function (w) { return PRISM[w] ? span("t-kw", w) : esc(w); }, false); },
    ned: function (s) { return lex(s, function (w) { return NED[w] ? span("t-kw", w) : esc(w); }, true); },
    ini: function (s) { return lex(s, function (w) { return esc(w); }, true); },
    sh: function (s) { return lex(s, function (w) { return esc(w); }, true); },
    cpp: function (s) { return lex(s, function (w) { return CPP[w] ? span("t-kw", w) : esc(w); }, false); },
    act: function (s) { return lex(s, function (w) { return ACT[w] ? span("t-bh", w) : esc(w); }, false); },
    ebnf: function (s) {
      // règle ::= …  ;  'terminal'  ;  NonTerminal ;  ( ) ? * + |
      var out = "", re = /(\/\/[^\n]*)|('(?:[^'\\]|\\.)*')|(::=|[()?*+|\]\[])|([A-Za-z_][A-Za-z0-9_]*)/g, last = 0, m;
      while ((m = re.exec(s))) {
        out += esc(s.slice(last, m.index));
        if (m[1]) out += span("t-com", m[1]);
        else if (m[2]) out += span("t-te", m[2]);
        else if (m[3]) out += span("t-op", m[3]);
        else out += /^[A-Z]/.test(m[4]) ? span("t-nt", m[4]) : esc(m[4]);
        last = re.lastIndex;
      }
      return out + esc(s.slice(last));
    }
  };

  document.querySelectorAll("pre code[class]").forEach(function (el) {
    var f = hl[el.className.split(" ")[0]];
    if (f) el.innerHTML = f(el.textContent);
  });

  // ancres sur les titres
  document.querySelectorAll(".doc h2[id], .doc h3[id]").forEach(function (h) {
    var a = document.createElement("a");
    a.href = "#" + h.id; a.className = "anchor"; a.textContent = "#"; a.setAttribute("aria-label", "Lien vers cette section");
    h.appendChild(a);
  });

  // plan mobile : se referme après un clic
  var t = document.getElementById("navtoggle");
  document.querySelectorAll(".side a").forEach(function (a) { a.addEventListener("click", function () { if (t) t.checked = false; }); });
})();
