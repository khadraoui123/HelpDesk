/* HelpDesk — sign-up motion.
   Focus, typing feedback and theme changes are tuned through Anime.js with the
   HDMotion safety gate. Only colour, border, opacity and transforms are
   written; layout properties are never animated, and reduced motion snaps. */
(function () {
    "use strict";

    if (!document.body || !document.body.classList.contains("auth-page")) { return; }

    var form = document.querySelector("form[data-auth-register]");
    if (!form) { return; }

    var motion = window.HDMotion;
    var anime = window.anime;
    var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var previewSources = {
        name: "Imprimante indisponible",
        email: "Accès VPN bloqué",
        badge: "2 à traiter"
    };
    var previewNodes = {};
    var surfaces = [];
    var fields = [];
    var previewTimer = 0;
    var ready = false;

    function tr(text) {
        return window.HDI18n && window.HDI18n.t ? window.HDI18n.t(text) : text;
    }

    function reduced() {
        return !!(reduceQuery && reduceQuery.matches) || !!(motion && motion.reduced());
    }

    function canAnimate(element) {
        return !!(motion && motion.canAnimate(element)) && !reduced();
    }

    function safeSurface(element) {
        return canAnimate(element) && !element.querySelector("canvas, svg, .table-responsive, .chart-canvas-wrap");
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function parseColor(value) {
        var text = String(value || "").trim();
        var match = text.match(/^#([0-9a-f]{3,8})$/i);
        if (match) {
            var hex = match[1];
            if (hex.length === 3) {
                hex = hex.charAt(0) + hex.charAt(0) + hex.charAt(1) + hex.charAt(1) + hex.charAt(2) + hex.charAt(2);
            }
            return {
                r: parseInt(hex.slice(0, 2), 16),
                g: parseInt(hex.slice(2, 4), 16),
                b: parseInt(hex.slice(4, 6), 16),
                a: hex.length >= 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1
            };
        }

        match = text.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);
        if (match) {
            return {
                r: Number(match[1]),
                g: Number(match[2]),
                b: Number(match[3]),
                a: match[4] === undefined ? 1 : Number(match[4])
            };
        }

        match = text.match(/^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i);
        if (match) {
            return {
                r: Math.round(Number(match[1]) * 255),
                g: Math.round(Number(match[2]) * 255),
                b: Math.round(Number(match[3]) * 255),
                a: match[4] === undefined ? 1 : Number(match[4])
            };
        }

        return { r: 0, g: 0, b: 0, a: 1 };
    }

    function color(value, fallback) {
        return parseColor(String(value || "").trim() || fallback);
    }

    function rgba(value, alpha) {
        var a = typeof alpha === "number" ? alpha : value.a;
        return "rgba(" + Math.round(clamp(value.r, 0, 255)) + "," +
            Math.round(clamp(value.g, 0, 255)) + "," +
            Math.round(clamp(value.b, 0, 255)) + "," +
            Math.round(clamp(a, 0, 1) * 1000) / 1000 + ")";
    }

    function mixColor(from, to, amount) {
        var t = clamp(amount, 0, 1);
        return {
            r: from.r + (to.r - from.r) * t,
            g: from.g + (to.g - from.g) * t,
            b: from.b + (to.b - from.b) * t,
            a: from.a + (to.a - from.a) * t
        };
    }

    function mixPalette(from, to, amount) {
        var result = {};
        Object.keys(to).forEach(function (key) {
            result[key] = mixColor(from[key] || to[key], to[key], amount);
        });
        return result;
    }

    function token(style, name, fallback) {
        return (style.getPropertyValue(name) || "").trim() || fallback;
    }

    function readPalette() {
        var rootStyle = window.getComputedStyle(document.documentElement);
        var bodyStyle = window.getComputedStyle(document.body);
        var focus = color(token(bodyStyle, "--lp-focus", "#ffd23f"), "#ffd23f");

        return {
            idleBorder: color(token(bodyStyle, "--lp-border-card", "#2a2a2e"), "#2a2a2e"),
            focusBorder: focus,
            dangerBorder: color(token(rootStyle, "--danger", "#ff6b78"), "#ff6b78"),
            focusWash: color(token(bodyStyle, "--lp-focus-wash", "rgba(255,210,63,0.12)"), "rgba(255,210,63,0.12)"),
            dangerWash: color(token(rootStyle, "--danger-soft", "rgba(255,107,120,0.14)"), "rgba(255,107,120,0.14)"),
            labelIdle: color(token(bodyStyle, "--lp-text-secondary", "#b9b4ab"), "#b9b4ab"),
            labelActive: focus,
            iconIdle: color(token(bodyStyle, "--lp-text-tertiary", "#8d8a85"), "#8d8a85"),
            iconActive: focus
        };
    }

    function isInvalid(field) {
        return field.input.getAttribute("aria-invalid") === "true" || field.input.classList.contains("input-validation-error");
    }

    function isFocused(field) {
        var active = document.activeElement;
        return !!active && (active === field.input || field.group.contains(active));
    }

    function applyField(field, amount) {
        var palette = field.palette;
        var invalid = isInvalid(field);
        var t = clamp(amount, 0, 1);
        var borderFrom = invalid ? palette.dangerBorder : palette.idleBorder;
        var borderTo = invalid ? palette.dangerBorder : palette.focusBorder;
        var wash = invalid ? palette.dangerWash : palette.focusWash;
        var labelFrom = invalid ? palette.dangerBorder : palette.labelIdle;
        var labelTo = invalid ? palette.dangerBorder : palette.labelActive;
        var iconTo = invalid ? palette.dangerBorder : palette.iconActive;
        var clearWash = { r: wash.r, g: wash.g, b: wash.b, a: 0 };

        field.group.style.borderColor = rgba(mixColor(borderFrom, borderTo, t), 1);
        field.group.style.boxShadow = "0 0 0 3px " + rgba(mixColor(clearWash, wash, t));

        if (field.label) {
            field.label.style.color = rgba(mixColor(labelFrom, labelTo, t), 1);
        }
        if (field.icon) {
            field.icon.style.color = rgba(mixColor(palette.iconIdle, iconTo, t), 1);
            field.icon.style.transform = "scale(" + (1 + 0.045 * t).toFixed(3) + ")";
        }
        field.group.style.setProperty("--hd-auth-placeholder", rgba(mixColor(palette.iconIdle, iconTo, t * 0.6), 1));
    }

    function animateField(field, target) {
        if (field.target === target) { return; }
        field.target = target;

        if (!anime || !canAnimate(field.group)) {
            field.state.t = target;
            applyField(field, target);
            return;
        }

        anime.remove(field.state);
        anime({
            targets: field.state,
            t: target,
            duration: 300,
            easing: "easeOutCubic",
            update: function () { applyField(field, field.state.t); },
            complete: function () {
                field.state.t = target;
                applyField(field, target);
            }
        });
    }

    function syncField(field) {
        animateField(field, isFocused(field) ? 1 : 0);
    }

    function bindField(field) {
        field.group.addEventListener("focusin", function () { syncField(field); });
        field.group.addEventListener("focusout", function () {
            window.requestAnimationFrame(function () { syncField(field); });
        });

        // Typing only refreshes state colours. No per-keystroke transform,
        // width or opacity is touched, so the caret and layout stay put.
        field.input.addEventListener("input", function () { applyField(field, field.state.t); });
        field.input.addEventListener("invalid", function () { applyField(field, field.state.t); });
        field.input.addEventListener("blur", function () { applyField(field, field.state.t); });
    }

    function initFields() {
        Array.prototype.forEach.call(form.querySelectorAll(".input-group"), function (group) {
            var input = group.querySelector("input.form-control");
            if (!input) { return; }

            var label = form.querySelector('label[for="' + input.id + '"]')
                || group.parentElement.querySelector(".form-label");
            var field = {
                group: group,
                input: input,
                label: label,
                icon: group.querySelector(".input-group-text"),
                state: { t: 0 },
                theme: { p: 1 },
                target: 0,
                palette: null
            };

            field.palette = readPalette();
            applyField(field, 0);
            bindField(field);
            fields.push(field);
        });
    }

    function clearInline(nodes) {
        nodes.forEach(function (element) {
            element.style.removeProperty("opacity");
            element.style.removeProperty("transform");
        });
    }

    function settleSurfaces() {
        var safe = surfaces.filter(safeSurface);
        if (!anime || !safe.length) { return; }

        anime.remove(safe);
        anime.set(safe, { opacity: 0.88, translateY: 2 });
        anime({
            targets: safe,
            opacity: [0.88, 1],
            translateY: [2, 0],
            duration: 320,
            easing: "easeOutCubic",
            complete: function () { clearInline(safe); }
        });
    }

    function onThemeChange() {
        if (!ready) { return; }

        fields.forEach(function (field) {
            var from = field.palette;
            var to = readPalette();
            if (!anime || !canAnimate(field.group)) {
                field.palette = to;
                applyField(field, field.state.t);
                return;
            }

            anime.remove(field.theme);
            field.theme.p = 0;
            anime({
                targets: field.theme,
                p: [0, 1],
                duration: 320,
                easing: "easeOutCubic",
                update: function () {
                    field.palette = mixPalette(from, to, field.theme.p);
                    applyField(field, field.state.t);
                },
                complete: function () {
                    field.palette = to;
                    applyField(field, field.state.t);
                }
            });
        });

        settleSurfaces();
    }

    function valueOf(id) {
        var input = document.getElementById(id);
        return input ? input.value.trim() : "";
    }

    function previewText(key, typed) {
        if (key === "badge") {
            var password = valueOf("Password");
            var confirmation = valueOf("ConfirmPassword");
            var ready = password.length >= 8 && confirmation.length > 0 && password === confirmation;
            return ready ? tr("Prêt à créer") : tr(previewSources.badge);
        }
        return typed || tr(previewSources[key]);
    }

    function renderPreview(animate) {
        var next = {
            name: previewText("name", valueOf("FullName").slice(0, 32)),
            email: previewText("email", valueOf("Email").slice(0, 32)),
            badge: previewText("badge", "")
        };

        Object.keys(next).forEach(function (key) {
            var node = previewNodes[key];
            if (!node || node.textContent === next[key]) { return; }

            node.textContent = next[key];

            if (!animate || !anime || !canAnimate(node)) { return; }
            anime.remove(node);
            anime.set(node, { opacity: 0.4, translateY: 3 });
            anime({
                targets: node,
                opacity: [0.4, 1],
                translateY: [3, 0],
                duration: 260,
                easing: "easeOutCubic",
                complete: function () { clearInline([node]); }
            });
        });
    }

    function schedulePreview() {
        window.clearTimeout(previewTimer);
        previewTimer = window.setTimeout(function () { renderPreview(true); }, 170);
    }

    function initPreview() {
        Object.keys(previewSources).forEach(function (key) {
            var node = document.querySelector('[data-auth-live="' + key + '"]');
            if (!node) { return; }
            node.setAttribute("data-i18n-skip", "");
            previewNodes[key] = node;
        });

        var preview = Object.keys(previewNodes).length;
        if (!preview) { return; }

        ["FullName", "Email", "Password", "ConfirmPassword"].forEach(function (id) {
            var input = document.getElementById(id);
            if (input) { input.addEventListener("input", schedulePreview); }
        });

        document.addEventListener("hd:languagechange", function () {
            window.clearTimeout(previewTimer);
            renderPreview(false);
        });

        renderPreview(false);
    }

    function snapAll() {
        window.clearTimeout(previewTimer);
        fields.forEach(function (field) {
            if (anime) {
                anime.remove(field.state);
                anime.remove(field.theme);
            }
            field.palette = readPalette();
            field.state.t = field.target;
            applyField(field, field.target);
        });
        clearInline(surfaces);
        clearInline(Object.keys(previewNodes).map(function (key) { return previewNodes[key]; }));
        renderPreview(false);
    }

    function init() {
        initFields();
        initPreview();

        surfaces = Array.prototype.slice.call(document.querySelectorAll(
            ".auth-card, .auth-visual .mock-window, .auth-topbar .hd-preferences"
        ));

        document.addEventListener("hd:themechange", onThemeChange);

        if (reduceQuery) {
            function onReduceChange() {
                if (reduceQuery.matches) { snapAll(); }
            }
            if (typeof reduceQuery.addEventListener === "function") {
                reduceQuery.addEventListener("change", onReduceChange);
            } else if (typeof reduceQuery.addListener === "function") {
                reduceQuery.addListener(onReduceChange);
            }
        }

        ready = true;
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init, { once: true });
    } else {
        init();
    }
})();
