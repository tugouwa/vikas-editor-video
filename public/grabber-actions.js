// Progressive enhancement for the verified-entry finder. The finder itself
// is a plain GET form — search and browse round-trip to the Worker (which
// renders the matched cards server-side) and need no JavaScript. This file
// adds what a form cannot do, identically on the home page and on the
// Worker-rendered search page: copy-to-clipboard per entry, the QR toggle
// label, full-pack copy (Pro, checked server-side by /api/pro/full-pack)
// and the weekly take-away counter (GET /api/library/stats, POST
// /api/library/grab). Every enhancement fails quiet: none of them gates the
// cards or any action a link already serves.
(function () {
  "use strict";
  var root = document.querySelector("[data-tool='verified-library']");
  function str(name) {
    return root ? root.getAttribute(name) || "" : "";
  }

  function setWeekly(n) {
    document.querySelectorAll("[data-grab-count]").forEach(function (el) {
      el.textContent = str("data-weekly-template").replace("{n}", String(n));
      el.hidden = false;
    });
  }

  function grab(kind) {
    fetch("/api/library/grab", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: kind }),
      keepalive: true,
    })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data && typeof data.week === "number") setWeekly(data.week);
      })
      .catch(function () {});
  }

  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(
        function () {
          return true;
        },
        function () {
          return legacyCopy(text);
        }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-action='copy']");
    if (el) {
      copyText(el.getAttribute("data-copy-text") || "").then(function (ok) {
        if (!ok) return;
        var original = el.textContent;
        el.textContent = str("data-copied") || "Copied";
        el.classList.add("copied");
        grab("copy");
        setTimeout(function () {
          el.textContent = original;
          el.classList.remove("copied");
        }, 1800);
      });
      return;
    }
    el = e.target.closest("a[data-action='open']");
    if (el) {
      grab("open");
      return;
    }
    el = e.target.closest("[data-action='copy-all']");
    if (el) copyAll(el);
  });

  // QR toggle: the <details> element does the opening and closing natively;
  // the summary label swaps with the state and a scan counts only when the
  // QR is actually shown.
  document.addEventListener("toggle", function (e) {
    var details = e.target;
    if (!details.matches || !details.matches(".qr-details")) return;
    var summary = details.querySelector("summary[data-action='scan']");
    if (!summary) return;
    summary.textContent = details.open
      ? summary.getAttribute("data-qr-hide") || summary.textContent
      : summary.getAttribute("data-qr-show") || summary.textContent;
    if (details.open) grab("scan");
  }, true);

  // The weekly take-away count on pages the Worker did not render (the home
  // page's baked HTML cannot know today's number). Re-run after an in-place
  // finder swap replaces the region, so the fresh count element is filled too.
  function refreshWeekly() {
    var countEl = document.querySelector("[data-grab-count]");
    if (countEl && countEl.hidden) {
      fetch("/api/library/stats")
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .then(function (data) {
          if (data && typeof data.week === "number") setWeekly(data.week);
        })
        .catch(function () {});
    }
  }
  refreshWeekly();

  function copyAll(btn) {
    var note = document.querySelector("[data-copyall-status]");
    var locked = document.querySelector("[data-copyall-locked]");
    if (!note) return;
    var originalLabel = btn.textContent;
    var packCount = btn.getAttribute("data-pack-count") || "";
    if (locked) locked.hidden = true;
    note.hidden = false;
    note.textContent = note.getAttribute("data-note-working") || "";
    btn.disabled = true;
    fetch("/api/pro/full-pack", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "prompt" }),
    })
      .then(function (res) {
        if (res.status === 401 || res.status === 402) {
          note.hidden = true;
          if (locked) locked.hidden = false;
          return null;
        }
        if (!res.ok) {
          note.textContent = note.getAttribute("data-note-error") || "";
          return null;
        }
        return res.json().then(function (data) {
          var pack = data && typeof data.pack === "string" ? data.pack : "";
          return copyText(pack).then(function (ok) {
            if (!ok) {
              note.textContent = note.getAttribute("data-note-error") || "";
              return;
            }
            note.hidden = true;
            btn.textContent = (btn.getAttribute("data-done-label") || "").replace("{n}", packCount) || originalLabel;
            if (!btn.getAttribute("data-done-label")) btn.textContent = originalLabel;
          });
        });
      })
      .catch(function () {
        note.textContent = note.getAttribute("data-note-error") || "";
      })
      .finally(function () {
        if (btn.textContent === originalLabel) btn.disabled = false;
      });
  }

  // The header's menu on pages the Worker rendered without the framework
  // runtime (the finder's round trips): the markup is there but React is
  // not, so this wiring opens the panel, flips the state and swaps the
  // label. On pages the runtime hydrates, React owns the button and this
  // stays idle — __next_f only exists when the runtime is loaded.
  if (!window.__next_f) {
    var menuBtn = document.querySelector(".menu-btn");
    var menuPanel = document.querySelector(".menu-panel.mobile-nav");
    if (menuBtn && menuPanel) {
      var openLabel = menuBtn.getAttribute("data-menu-open") || (menuBtn.textContent || "").trim() || "Menu";
      var closeLabel = menuBtn.getAttribute("data-menu-close") || "Close";
      var setMenu = function (open) {
        menuPanel.setAttribute("data-open", String(open));
        menuBtn.setAttribute("aria-expanded", String(open));
        var labels = Array.prototype.filter.call(menuBtn.childNodes, function (node) {
          return node.nodeType === 3;
        });
        var label = labels[labels.length - 1];
        if (label) label.nodeValue = open ? closeLabel : openLabel;
      };
      menuBtn.addEventListener("click", function () {
        setMenu(menuPanel.getAttribute("data-open") !== "true");
      });
      menuPanel.addEventListener("click", function () {
        setMenu(false);
      });
    }
  }

  // The finder's round trip, answered in place. The form is a plain GET form
  // and the server does all the matching (backend/home-query.mjs re-renders
  // the matched cards); with JavaScript the same GET request is fetched and
  // the server-rendered form region is swapped into this same <form>
  // element, so the page never reloads and nothing the visitor set is lost
  // — the server re-renders the query back into the input and the select.
  // Nothing here matches client-side: the cards are always the server's.
  // Any failure — fetch, parse, an unexpected page — falls back to the
  // native submit, the exact round trip the no-JavaScript path takes, so the
  // finder can never lose its results behind this script.
  function submitInPlace(formEl, submitter) {
    var action = formEl.getAttribute("action") || "/";
    var query;
    try {
      var data = submitter ? new FormData(formEl, submitter) : new FormData(formEl);
      query = new URLSearchParams(data).toString();
    } catch (err) {
      formEl.submit();
      return;
    }
    var url = query ? action + (action.indexOf("?") >= 0 ? "&" : "?") + query : action;
    fetch(url, { headers: { Accept: "text/html" } })
      .then(function (res) {
        if (!res.ok) throw new Error("status_" + res.status);
        return res.text();
      })
      .then(function (html) {
        var next = new DOMParser()
          .parseFromString(html, "text/html")
          .querySelector("form.grabber[data-tool='verified-library']");
        if (!next) throw new Error("missing_region");
        formEl.innerHTML = next.innerHTML;
        try {
          window.history.pushState({}, "", url);
        } catch (err2) {}
        refreshWeekly();
      })
      .catch(function () {
        formEl.submit();
      });
  }

  document.addEventListener(
    "submit",
    function (e) {
      var formEl = e.target;
      if (!formEl || !formEl.matches || !formEl.matches("form.grabber[data-tool='verified-library']")) return;
      if (e.defaultPrevented) return;
      if (!window.fetch || !window.DOMParser || !window.URLSearchParams) return;
      e.preventDefault();
      submitInPlace(formEl, e.submitter);
    },
    true,
  );
})();
