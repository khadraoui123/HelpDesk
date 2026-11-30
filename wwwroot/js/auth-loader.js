/* HelpDesk — login loader. Drives the scoped Uiverse eye loader with HDMotion
   springs because site.css disables CSS keyframes and transitions globally. */
(function () {
    "use strict";

    var overlay = document.querySelector("[data-hd-login-loader]");
    if (!overlay) { return; }

    var panel = overlay.querySelector("[data-hd-login-loader-panel]");
    var text = overlay.querySelector("[data-hd-loader-text]");
    var parts = Array.prototype.slice.call(overlay.querySelectorAll("[data-hd-loader-eye]"));
    var loginForm = document.querySelector("form[data-auth-login]");
    var motion = window.HDMotion;
    var storageKey = "hdLoginLoading";
    var timers = [];
    var pendingHide = 0;
    var state = "hidden";
    var step = 0;

    var moves = [
        { x: 0, y: 0 },
        { x: -15, y: 0 },
        { x: 15, y: 0 },
        { x: 0, y: 15 },
        { x: 0, y: 0 }
    ];

    function tr(value) {
        return window.HDI18n && window.HDI18n.t ? window.HDI18n.t(value) : value;
    }

    function reduced() {
        return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
            || !!(motion && motion.reduced && motion.reduced());
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function later(callback, delay) {
        var id = window.setTimeout(callback, delay);
        timers.push(id);
        return id;
    }

    function clearTimers() {
        timers.forEach(function (id) { window.clearTimeout(id); });
        timers = [];
    }

    function paintEyes() {
        if (!parts.length) { return; }

        var x = clamp(eyeX ? eyeX.value : 0, -15, 15);
        var y = clamp(eyeY ? eyeY.value : 0, -15, 15);
        var height = clamp(eyeHeight ? eyeHeight.value : 48, 18, 48);

        parts.forEach(function (part) {
            part.style.backgroundPosition = x.toFixed(1) + "px " + y.toFixed(1) + "px";
            part.style.height = height.toFixed(1) + "px";
        });
    }

    var eyeX = null;
    var eyeY = null;
    var eyeHeight = null;
    var reveal = null;

    if (motion && typeof motion.spring === "function") {
        eyeX = motion.spring({ value: 0, response: 0.3, damping: 1, onUpdate: paintEyes });
        eyeY = motion.spring({ value: 0, response: 0.3, damping: 1, onUpdate: paintEyes });
        eyeHeight = motion.spring({ value: 48, response: 0.16, damping: 1, onUpdate: paintEyes });
        reveal = motion.spring({
            value: 0,
            response: 0.4,
            damping: 1,
            onUpdate: function (value) {
                var t = clamp(value, 0, 1);
                overlay.style.opacity = t.toFixed(3);
                if (panel) {
                    panel.style.transform = "translateY(" + ((1 - t) * 10).toFixed(2) +
                        "px) scale(" + (0.97 + 0.03 * t).toFixed(3) + ")";
                }
            },
            onRest: function () {
                if (state === "hiding") {
                    finalize();
                    return;
                }
                if (state === "visible") {
                    overlay.style.opacity = "1";
                    if (panel) { panel.style.transform = "none"; }
                }
            }
        });
    }

    function setText(mode) {
        if (!text) { return; }
        var next = tr(mode === "complete" ? "Connexion terminée" : "Connexion en cours…");
        if (text.textContent !== next) { text.textContent = next; }
        overlay.setAttribute("aria-label", next);
    }

    function settleEyes() {
        if (!eyeX) {
            parts.forEach(function (part) {
                part.style.backgroundPosition = "0px 0px";
                part.style.height = "48px";
            });
            return;
        }
        eyeX.to(0);
        eyeY.to(0);
        eyeHeight.to(48);
    }

    function startEyes() {
        clearTimers();
        if (!eyeX || reduced()) {
            settleEyes();
            return;
        }

        eyeX.set(0, 0);
        eyeY.set(0, 0);
        eyeHeight.set(48, 0);
        paintEyes();
        step = 0;

        function cycle() {
            var target = moves[step % moves.length];
            eyeX.to(target.x);
            eyeY.to(target.y);

            if (step % 4 === 0) {
                eyeHeight.to(18);
                later(function () { eyeHeight.to(48); }, 180);
            }

            step += 1;
            later(cycle, 760);
        }

        cycle();
    }

    function stopEyes() {
        clearTimers();
        settleEyes();
    }

    function finalize() {
        overlay.hidden = true;
        overlay.style.removeProperty("opacity");
        overlay.setAttribute("aria-busy", "false");
        if (panel) { panel.style.removeProperty("transform"); }
        state = "hidden";
    }

    function show(mode) {
        if (pendingHide) {
            window.clearTimeout(pendingHide);
            pendingHide = 0;
        }

        if (state === "hiding") { state = "hidden"; }

        if (state === "visible") {
            setText(mode);
            return;
        }

        state = "visible";
        overlay.hidden = false;
        overlay.setAttribute("aria-busy", "true");
        setText(mode);

        if (!reveal || reduced()) {
            overlay.style.opacity = "1";
            if (panel) { panel.style.transform = "none"; }
        } else {
            reveal.set(0, 0);
            reveal.to(1);
        }

        startEyes();
    }

    function hide() {
        if (state !== "visible") { return; }
        state = "hiding";
        stopEyes();

        if (!reveal || reduced()) {
            finalize();
            return;
        }
        reveal.to(0);
    }

    function complete() {
        if (state !== "visible") { return; }
        setText("complete");
        stopEyes();
        pendingHide = window.setTimeout(hide, reduced() ? 220 : 520);
    }

    if (loginForm) {
        loginForm.addEventListener("submit", function (event) {
            if (event.defaultPrevented) { return; }
            if (typeof loginForm.checkValidity === "function" && !loginForm.checkValidity()) { return; }

            try { window.sessionStorage.setItem(storageKey, "1"); } catch (error) { /* optional */ }
            show("loading");
        });
    }

    function init() {
        var pending = false;
        try {
            pending = window.sessionStorage.getItem(storageKey) === "1";
            window.sessionStorage.removeItem(storageKey);
        } catch (error) {
            pending = false;
        }

        // A failed login returns the login view itself. Never play the success
        // loader there; the fresh form means authentication did not complete.
        if (!pending || loginForm) { return; }

        show("complete");
        window.requestAnimationFrame(function () {
            window.requestAnimationFrame(complete);
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
