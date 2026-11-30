/* HelpDesk — HDMotion: one spring engine for the whole application.
   Framework-free, velocity-aware damped harmonic oscillator with a single
   rAF clock. Every value moves from its current on-screen state, so a new
   target interrupts cleanly. CSS only exposes transform/opacity variables;
   it never self-animates with keyframes, transitions, layout properties or
   artificial easing.

   @typedef {Object} SpringOptions
   @property {number} [value] Initial value.
   @property {number} [velocity] Initial velocity.
   @property {number} [response] Period-like response time in seconds.
   @property {number} [damping] 1 = critically damped, <1 = underdamped.
   @property {number} [delay] Seconds to wait before moving.
   @property {(value:number, velocity:number, settled:boolean)=>void} [onUpdate]
   @property {()=>void} [onRest]
*/
(function (global) {
    "use strict";

    var doc = global.document;
    var reduceQuery = global.matchMedia ? global.matchMedia("(prefers-reduced-motion: reduce)") : null;
    var transparencyQuery = global.matchMedia ? global.matchMedia("(prefers-reduced-transparency: reduce)") : null;
    var reduced = !!(reduceQuery && reduceQuery.matches);

    // One clock, substepped. Large frame gaps are capped instead of replayed
    // fast; high-refresh displays get smaller real steps and stay continuous.
    var MAX_FRAME_DELTA = 0.05;
    var MAX_SUBSTEP = 1 / 120;
    var REST_POSITION = 0.0004;
    var REST_VELOCITY = 0.015;

    /** @type {Spring[]} */
    var active = [];
    /** @type {Array<(reduced:boolean)=>void>} */
    var reducedHandlers = [];
    var frameId = 0;
    var lastTime = 0;
    var noop = function () { };

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function number(value, fallback) {
        return typeof value === "number" && isFinite(value) ? value : fallback;
    }

    function round(value) {
        return Math.round(value * 10000) / 10000;
    }

    /** @param {unknown} value */
    function toArray(value) {
        if (!value) { return []; }
        if (Array.isArray(value)) { return value; }
        if (typeof value.length === "number" && !value.nodeType) {
            return Array.prototype.slice.call(value);
        }
        return [value];
    }

    function onReduced(callback) {
        if (typeof callback !== "function") { return noop; }
        reducedHandlers.push(callback);
        return function () {
            var index = reducedHandlers.indexOf(callback);
            if (index > -1) { reducedHandlers.splice(index, 1); }
        };
    }

    function unschedule(spring) {
        var index = active.indexOf(spring);
        if (index > -1) { active.splice(index, 1); }
    }

    function tick(now) {
        var delta = clamp((now - lastTime) / 1000, 0, MAX_FRAME_DELTA);
        lastTime = now;

        var due = active.slice();
        var steps = delta > 0 ? Math.ceil(delta / MAX_SUBSTEP) : 0;
        var stepDelta = steps ? delta / steps : 0;

        for (var i = 0; i < due.length; i += 1) {
            var spring = due[i];
            for (var n = 0; n < steps; n += 1) {
                if (spring.step(stepDelta)) {
                    unschedule(spring);
                    break;
                }
            }
            spring.flush();
        }

        frameId = active.length ? global.requestAnimationFrame(tick) : 0;
    }

    function schedule(spring) {
        if (active.indexOf(spring) === -1) { active.push(spring); }
        if (!frameId) {
            lastTime = global.performance ? global.performance.now() : Date.now();
            frameId = global.requestAnimationFrame(tick);
        }
    }

    /**
     * Analytic damped oscillator. Integrating in small fixed substeps keeps
     * velocity continuous regardless of display refresh rate or frame drops.
     */
    function Spring(options) {
        options = options || {};
        /** @type {number} */
        this.value = number(options.value, 0);
        /** @type {number} */
        this.velocity = number(options.velocity, 0);
        this.target = this.value;
        this.response = clamp(number(options.response, 0.42), 0.12, 1.2);
        this.damping = clamp(number(options.damping, 1), 0.55, 1.4);
        this.delay = Math.max(0, number(options.delay, 0));
        this.onUpdate = typeof options.onUpdate === "function" ? options.onUpdate : noop;
        this.onRest = typeof options.onRest === "function" ? options.onRest : noop;

        this.from = this.value;
        this.startVelocity = this.velocity;
        this.elapsed = 0;
        this.running = false;
        this.settled = true;
        this._rested = false;
        this._dirty = false;
    }

    /** Place the spring without motion. */
    Spring.prototype.set = function (value, velocity, silent) {
        if (typeof value !== "number" || !isFinite(value)) { return this; }
        this.value = value;
        this.velocity = number(velocity, 0);
        this.target = value;
        this.from = value;
        this.startVelocity = this.velocity;
        this.elapsed = 0;
        this.running = false;
        this.settled = true;
        this._rested = false;
        unschedule(this);
        if (!silent) {
            this._dirty = true;
        } else {
            this._dirty = false;
        }
        if (!silent) { this.flush(); }
        return this;
    };

    /** Retarget from the live value and velocity; never restart from zero. */
    Spring.prototype.to = function (target, velocity) {
        if (typeof target !== "number" || !isFinite(target)) { return this; }

        this.flush();

        if (reduced) {
            return this.set(target, 0);
        }

        this.from = this.value;
        this.startVelocity = typeof velocity === "number" && isFinite(velocity) ? velocity : this.velocity;
        this.target = target;
        this.elapsed = 0;
        this.running = true;
        this.settled = false;
        this._rested = false;
        this._dirty = false;
        schedule(this);
        return this;
    };

    Spring.prototype.stop = function () {
        this.running = false;
        this.settled = true;
        unschedule(this);
        return this;
    };

    Spring.prototype.step = function (dt) {
        if (!this.running) { return true; }

        if (this.delay > 0) {
            this.delay -= dt;
            if (this.delay > 0) { return false; }
            dt = -this.delay;
            this.delay = 0;
        }

        this.elapsed += dt;
        var time = this.elapsed;
        var omega = (2 * Math.PI) / this.response;
        var zeta = this.damping;
        var offset = this.from - this.target;
        var value;
        var velocity;

        if (zeta >= 1) {
            var coefficient = this.startVelocity + omega * offset;
            var envelope = Math.exp(-omega * time);
            value = this.target + (offset + coefficient * time) * envelope;
            velocity = (coefficient - omega * (offset + coefficient * time)) * envelope;
        } else {
            var dampedOmega = omega * Math.sqrt(1 - zeta * zeta);
            var b = (this.startVelocity + zeta * omega * offset) / dampedOmega;
            var decay = Math.exp(-zeta * omega * time);
            var sine = Math.sin(dampedOmega * time);
            var cosine = Math.cos(dampedOmega * time);
            value = this.target + decay * (offset * cosine + b * sine);
            velocity = decay * (
                -zeta * omega * (offset * cosine + b * sine) +
                (-offset * dampedOmega * sine + b * dampedOmega * cosine)
            );
        }

        if (Math.abs(value - this.target) < REST_POSITION && Math.abs(velocity) < REST_VELOCITY) {
            this.value = this.target;
            this.velocity = 0;
            this.running = false;
            this.settled = true;
            this._rested = true;
            this._dirty = true;
            return true;
        }

        this.value = value;
        this.velocity = velocity;
        this._dirty = true;
        return false;
    };

    /** Paint once per frame, not once per substep. */
    Spring.prototype.flush = function () {
        if (this._dirty) {
            this.onUpdate(this.value, this.velocity, this.settled);
            this._dirty = false;
        }
        if (this._rested) {
            this._rested = false;
            this.onRest();
        }
    };

    function spring(options) {
        return new Spring(options);
    }

    // Apple's exponential momentum projection, useful for gesture landings.
    function project(velocity, deceleration) {
        var rate = number(deceleration, 0.998);
        return (velocity / 1000) * rate / (1 - rate);
    }

    function rubberband(overshoot, dimension, constant) {
        var c = number(constant, 0.55);
        return (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));
    }

    function isRiskySurface(node) {
        var style = global.getComputedStyle ? global.getComputedStyle(node) : null;
        if (!style) { return true; }
        if (style.position === "fixed" || style.position === "sticky") { return true; }
        if (style.backdropFilter && style.backdropFilter !== "none") { return true; }
        if (style.webkitBackdropFilter && style.webkitBackdropFilter !== "none") { return true; }
        if (style.contain === "paint" || style.contain === "strict" || style.contain === "content") { return true; }

        if (node.namespaceURI === "http://www.w3.org/2000/svg") {
            if (node.querySelectorAll("filter, mask, foreignObject").length) { return true; }
            if (node.querySelectorAll("*").length > 8) { return true; }
        }

        var overflowY = style.overflowY;
        var overflowX = style.overflowX;
        var verticalScroller = overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay";
        var horizontalScroller = overflowX === "auto" || overflowX === "scroll" || overflowX === "overlay";
        if (verticalScroller && node.scrollHeight > node.clientHeight + 1) { return true; }
        if (horizontalScroller && node.scrollWidth > node.clientWidth + 1) { return true; }

        return false;
    }

    /**
     * Safety gate. Decorative motion is refused on sticky/fixed chrome,
     * blurred cards, nested scrollers, complex SVGs and opted-out elements.
     * Ancestors are inspected too, so a control inside blurred sticky chrome
     * cannot opt in accidentally.
     * @param {Element|null|undefined} element
     */
    function canAnimate(element) {
        if (!element || !doc || !element.ownerDocument || element.ownerDocument !== doc) { return false; }
        if (reduced) { return false; }
        if (!element.classList) { return false; }

        for (var node = element; node && node.nodeType === 1 && node.ownerDocument === doc; node = node.parentElement) {
            if (node.classList && node.classList.contains("hd-motion-static")) { return false; }
            if (typeof node.hasAttribute === "function" && node.hasAttribute("data-motion-static")) { return false; }
            if (isRiskySurface(node)) { return false; }
        }

        return true;
    }

    /**
     * Spring-filtered scroll/resize source. Used by the landing lifecycle dial,
     * where the output is a compositor transform and a state class, never a
     * layout property.
     * @param {Object} options
     */
    function scrollValue(options) {
        options = options || {};
        var source = typeof options.source === "function" ? options.source : function () { return 0; };
        var state = spring({
            value: number(options.initial, source()),
            response: number(options.response, 0.58),
            damping: 1,
            onUpdate: function (value) {
                if (typeof options.onUpdate === "function") {
                    options.onUpdate(clamp(value, 0, 1));
                }
            }
        });
        var enabled = true;
        var passive = { passive: true };
        var observer = null;

        function read() {
            if (!enabled) { return; }
            state.to(clamp(source(), 0, 1));
        }

        global.addEventListener("scroll", read, passive);
        global.addEventListener("resize", read, passive);

        if (options.target && global.IntersectionObserver) {
            observer = new global.IntersectionObserver(function (entries) {
                enabled = !!entries[0] && entries[0].isIntersecting;
                if (enabled) { read(); }
            }, { rootMargin: options.rootMargin || "15% 0px" });
            observer.observe(options.target);
        }

        read();

        return {
            spring: state,
            read: read,
            destroy: function () {
                global.removeEventListener("scroll", read, passive);
                global.removeEventListener("resize", read, passive);
                if (observer) { observer.disconnect(); observer = null; }
                state.stop();
            }
        };
    }

    /**
     * Authored, replayable entrance. All parts share one critically damped
     * response; per-part response/delay/pose are configuration, not new easing.
     */
    function bindSpringScene(root, options) {
        options = options || {};
        if (!root || !canAnimate(root)) { return { play: noop, destroy: noop }; }

        var parts = toArray(root.querySelectorAll(options.selector || "[data-spring-part]"))
            .filter(canAnimate);
        if (!parts.length) { return { play: noop, destroy: noop }; }

        var entries = parts.map(function (element) {
            var configured = parseFloat(element.getAttribute("data-spring-response"));
            var fromX = parseFloat(element.getAttribute("data-spring-x"));
            var fromY = parseFloat(element.getAttribute("data-spring-y"));
            var fromScale = parseFloat(element.getAttribute("data-spring-scale"));

            if (isFinite(fromX)) { element.style.setProperty("--from-x", fromX + "px"); }
            if (isFinite(fromY)) { element.style.setProperty("--from-y", fromY + "px"); }
            if (isFinite(fromScale)) {
                element.style.setProperty("--from-scale", String(clamp(fromScale, 0.8, 1.2)));
            }

            var state = spring({
                value: 1,
                response: clamp(number(isFinite(configured) ? configured : options.response, 0.52), 0.18, 0.9),
                damping: 1,
                delay: clamp(number(parseFloat(element.getAttribute("data-spring-delay")), 0), 0, 1.2),
                onUpdate: function (value) { element.style.setProperty("--spring", round(value)); }
            });

            return { element: element, state: state };
        });

        root.classList.add("is-spring-ready");
        entries.forEach(function (entry) { entry.state.set(reduced ? 1 : 0, 0); });

        function play() {
            entries.forEach(function (entry) {
                entry.state.delay = clamp(number(parseFloat(entry.element.getAttribute("data-spring-delay")), 0), 0, 1.2);
                entry.state.set(reduced ? 1 : 0, 0);
                if (!reduced) { entry.state.to(1); }
            });
        }

        function destroy() {
            offReduced();
            entries.forEach(function (entry) {
                entry.state.stop();
                entry.element.style.removeProperty("--spring");
                entry.element.style.removeProperty("--from-x");
                entry.element.style.removeProperty("--from-y");
                entry.element.style.removeProperty("--from-scale");
            });
            root.classList.remove("is-spring-ready");
        }

        var offReduced = onReduced(function () {
            if (reduced) { play(); }
        });

        if (reduced) {
            play();
        } else if (global.IntersectionObserver) {
            var observer = new global.IntersectionObserver(function (entries) {
                if (!entries[0] || !entries[0].isIntersecting) { return; }
                observer.disconnect();
                play();
            }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
            observer.observe(root);
        } else {
            play();
        }

        return { play: play, destroy: destroy };
    }

    /** Bounded fine-pointer drift. Transform variables only, never layout. */
    function bindSpringDrift(root, options) {
        options = options || {};
        if (!root || !canAnimate(root) || reduced) { return noop; }

        var query = global.matchMedia ? global.matchMedia("(hover: hover) and (pointer: fine)") : null;
        if (query && !query.matches) { return noop; }

        var targets = toArray(root.querySelectorAll(options.selector || "[data-spring-drift]"))
            .filter(canAnimate);
        if (!targets.length) { return noop; }

        var strength = clamp(number(options.strength, 8), 0, 16);
        var visible = true;
        var passive = { passive: true };
        var x = spring({ value: 0, response: 0.62, damping: 1 });
        var y = spring({ value: 0, response: 0.62, damping: 1 });

        function paint() {
            targets.forEach(function (element) {
                var factor = parseFloat(element.getAttribute("data-spring-drift")) || 1;
                element.style.setProperty("--drift-x", round(x.value * factor * strength) + "px");
                element.style.setProperty("--drift-y", round(y.value * factor * strength) + "px");
            });
        }

        x.onUpdate = paint;
        y.onUpdate = paint;

        function move(event) {
            if (reduced || !visible || event.pointerType === "touch") { return; }
            var rect = root.getBoundingClientRect();
            if (!rect.width || !rect.height) { return; }
            x.to(clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1));
            y.to(clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1));
        }

        function leave() {
            x.to(0);
            y.to(0);
        }

        root.addEventListener("pointermove", move, passive);
        root.addEventListener("pointerleave", leave, passive);
        root.addEventListener("pointercancel", leave, passive);

        var observer = null;
        if (global.IntersectionObserver) {
            observer = new global.IntersectionObserver(function (entries) {
                visible = !!entries[0] && entries[0].isIntersecting;
                if (!visible) { leave(); }
            }, { rootMargin: "10% 0px" });
            observer.observe(root);
        }

        var offReduced = onReduced(function () {
            if (reduced) { leave(); }
        });

        return function () {
            offReduced();
            root.removeEventListener("pointermove", move);
            root.removeEventListener("pointerleave", leave);
            root.removeEventListener("pointercancel", leave);
            if (observer) { observer.disconnect(); }
            x.stop();
            y.stop();
            targets.forEach(function (element) {
                element.style.removeProperty("--drift-x");
                element.style.removeProperty("--drift-y");
            });
        };
    }

    /** Scroll reveal with spring-staggered transform/opacity only. */
    function reveal(elements, options) {
        options = options || {};
        var items = toArray(elements).filter(canAnimate);
        if (!items.length || reduced || !global.IntersectionObserver) { return noop; }

        items.forEach(function (element) {
            element.classList.add("is-motion-armed");
            element.style.setProperty("--reveal", "0");
        });

        var observer = new global.IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) { return; }
                observer.unobserve(entry.target);

                var index = items.indexOf(entry.target);
                var value = spring({
                    value: 0,
                    response: number(options.response, 0.68),
                    damping: 1,
                    delay: Math.min(Math.max(index, 0) * number(options.stagger, 0), 0.42),
                    onUpdate: function (progress) {
                        entry.target.style.setProperty("--reveal", round(progress));
                    },
                    onRest: function () {
                        entry.target.classList.remove("is-motion-armed");
                        entry.target.style.removeProperty("--reveal");
                    }
                });
                value.to(1);
            });
        }, {
            rootMargin: options.rootMargin || "0px 0px -8% 0px",
            threshold: options.threshold || 0.12
        });

        items.forEach(function (element) { observer.observe(element); });
        return function () { observer.disconnect(); };
    }

    /** One-shot status stamp, reused for rapid consecutive updates. */
    var popStates = typeof global.WeakMap === "function" ? new global.WeakMap() : null;
    var popFallback = [];

    function pop(elements, options) {
        options = options || {};
        var items = toArray(elements).filter(canAnimate);
        if (!items.length || reduced) { return { play: noop }; }

        items.forEach(function (element) {
            var state = popStates ? popStates.get(element) : null;
            if (!state) {
                state = spring({
                    value: 1,
                    response: number(options.response, 0.36),
                    damping: 1,
                    onUpdate: function (value) { element.style.setProperty("--pop", round(value)); },
                    onRest: function () { element.style.removeProperty("--pop"); }
                });
                if (popStates) { popStates.set(element, state); }
                else { popFallback.push({ element: element, state: state }); }
            }
            // A new flip during a stamp keeps the live velocity; only a settled
            // badge is re-armed at the start pose.
            if (state.settled) {
                state.set(0, 0);
            }
            state.to(1);
        });

        return { play: noop };
    }

    /** Pointer-down feedback for controls. Transform only. */
    function bindPress(elements) {
        if (reduced) { return noop; }
        var cleanups = [];

        toArray(elements).filter(canAnimate).forEach(function (element) {
            var scale = spring({
                value: 1,
                response: 0.26,
                damping: 1,
                onUpdate: function (value) { element.style.setProperty("--press", round(value)); },
                onRest: function () { element.style.removeProperty("--press"); }
            });

            function down(event) {
                if (event.button !== 0 && event.pointerType === "mouse") { return; }
                try { element.setPointerCapture(event.pointerId); } catch (error) { /* optional */ }
                scale.to(0.972);
            }

            function up() { scale.to(1); }

            element.addEventListener("pointerdown", down);
            element.addEventListener("pointerup", up);
            element.addEventListener("pointercancel", up);
            element.addEventListener("lostpointercapture", up);
            element.addEventListener("blur", up);
            cleanups.push(function () {
                element.removeEventListener("pointerdown", down);
                element.removeEventListener("pointerup", up);
                element.removeEventListener("pointercancel", up);
                element.removeEventListener("lostpointercapture", up);
                element.removeEventListener("blur", up);
            });
        });

        return function () {
            cleanups.forEach(function (cleanup) { cleanup(); });
        };
    }

    global.HDMotion = {
        spring: spring,
        scrollValue: scrollValue,
        bindSpringScene: bindSpringScene,
        bindSpringDrift: bindSpringDrift,
        reveal: reveal,
        pop: pop,
        bindPress: bindPress,
        project: project,
        rubberband: rubberband,
        clamp: clamp,
        canAnimate: canAnimate,
        reduced: function () { return reduced; },
        reducedTransparency: function () { return !!(transparencyQuery && transparencyQuery.matches); }
    };

    function watch(query, callback) {
        if (!query || !query.addEventListener) { return; }
        query.addEventListener("change", callback);
    }

    watch(reduceQuery, function (event) {
        reduced = event.matches;
        if (reduced) {
            active.slice().forEach(function (item) { item.to(item.target); });
        }
        reducedHandlers.slice().forEach(function (handler) { handler(reduced); });
    });
})(window);
