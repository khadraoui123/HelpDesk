/* HelpDesk — public landing orchestration.
   The page is complete without JavaScript: this only advances the example
   lifecycle as the visitor scrolls, and plays the spring-driven workflow board.
   Every animated value comes from the one HDMotion engine. */
(function () {
    "use strict";

    var nav = document.querySelector("[data-lp-nav]");
    var hero = document.querySelector(".hero");
    var pipeline = document.querySelector("[data-lp-pipeline]");
    var path = document.querySelector("[data-lp-path]");
    var motion = window.HDMotion;
    var reduceQuery = window.matchMedia
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    if (!hero || !pipeline) { return; }

    var steps = Array.prototype.slice.call(pipeline.querySelectorAll(".lp-pipeline-step"));
    var pathSteps = path ? Array.prototype.slice.call(path.querySelectorAll(".lp-path-step")) : [];

    function clamp(value) {
        return Math.min(1, Math.max(0, value));
    }

    function reduced() {
        return motion ? motion.reduced() : !!(reduceQuery && reduceQuery.matches);
    }

    function paint(progress) {
        // Keep the ledger on "Awaiting approval": five steps means the active
        // index stays at 3 while the ratio stays below 0.8, on every viewport.
        var ratio = reduced() ? 0.75 : clamp(progress);
        pipeline.style.setProperty("--lp-progress", ratio.toFixed(3));
        if (path) { path.style.setProperty("--lp-progress", ratio.toFixed(3)); }

        var active = Math.min(steps.length - 1, Math.floor(ratio * steps.length));
        steps.forEach(function (step, index) {
            step.classList.toggle("is-done", index < active);
            step.classList.toggle("is-active", index === active);
            if (index === active) {
                step.setAttribute("aria-current", "step");
            } else {
                step.removeAttribute("aria-current");
            }
        });

        if (pathSteps.length) {
            var card = Math.min(pathSteps.length - 1, Math.floor(ratio * pathSteps.length));
            pathSteps.forEach(function (step, index) {
                step.classList.toggle("is-active", index === card);
            });
        }
    }

    function navState() {
        if (nav) { nav.classList.toggle("is-scrolled", window.scrollY > 12); }
    }

    function progressTarget() {
        var span = Math.max(hero.offsetHeight, 1);
        return 0.75 + clamp(window.scrollY / span) * 0.04;
    }

    navState();

    if (motion) {
        // The spring snaps to each target in reduced mode, so this stays a
        // single code path across preference changes.
        motion.scrollValue({
            target: hero,
            response: 0.58,
            source: progressTarget,
            onUpdate: paint
        });
    } else {
        // No engine: keep the example readable even without enhancement.
        var fallback = function () {
            paint(progressTarget());
            navState();
        };
        window.addEventListener("scroll", fallback, { passive: true });
        window.addEventListener("resize", fallback);
        fallback();
    }

    window.addEventListener("scroll", navState, { passive: true });
    window.addEventListener("resize", navState);
    if (reduceQuery && reduceQuery.addEventListener) {
        reduceQuery.addEventListener("change", function () {
            paint(progressTarget());
            navState();
        });
    }

    // The disclosure chevron turns with the same spring as the rest of the page.
    document.querySelectorAll(".lp-faq-item").forEach(function (details) {
        var chevron = details.querySelector(".lp-faq-chevron");
        if (!chevron) { return; }

        var initial = details.open ? 1 : 0;
        chevron.style.setProperty("--faq-chevron", String(initial));

        var eligible = !!(motion && motion.canAnimate && motion.canAnimate(chevron));
        var state = eligible ? motion.spring({
            value: initial,
            response: 0.46,
            damping: 1,
            onUpdate: function (value) {
                chevron.style.setProperty("--faq-chevron", value.toFixed(3));
            }
        }) : null;

        // The toggle event fires after open changes, so the spring always
        // retargets from the real state instead of a guessed click state.
        details.addEventListener("toggle", function () {
            var next = details.open ? 1 : 0;
            if (state) {
                state.to(next);
            } else {
                chevron.style.setProperty("--faq-chevron", String(next));
            }
        });
    });

    // Free MotionSites card entrances. Only opacity and transform are touched;
    // the global motion kill switch stays authoritative, so no CSS keyframes.
    function initLandingEntrance() {
        var anime = window.anime;
        var cards = Array.prototype.slice.call(document.querySelectorAll("[data-lp-enter]"));
        if (!cards.length) { return; }

        function clear(card) {
            card.style.removeProperty("opacity");
            card.style.removeProperty("transform");
        }

        if (!anime || typeof anime.set !== "function" || !motion || motion.reduced() || !window.IntersectionObserver) {
            cards.forEach(clear);
            return;
        }

        var eligible = cards.filter(function (card) { return motion.canAnimate(card); });
        if (!eligible.length) { return; }

        anime.set(eligible, { opacity: 0, translateY: 14 });

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) { return; }
                observer.unobserve(entry.target);
                var card = entry.target;
                var index = eligible.indexOf(card);
                anime({
                    targets: card,
                    opacity: [0, 1],
                    translateY: [14, 0],
                    duration: 560,
                    delay: 40 * (index % 4),
                    easing: "easeOutCubic",
                    complete: function () { clear(card); }
                });
            });
        }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

        eligible.forEach(function (card) { observer.observe(card); });

        function stop() {
            if (typeof anime.remove === "function") { anime.remove(eligible); }
            eligible.forEach(clear);
        }

        if (reduceQuery && reduceQuery.addEventListener) {
            reduceQuery.addEventListener("change", function () {
                if (reduceQuery.matches) { stop(); }
            });
        }
    }

    initLandingEntrance();

    // Workflow board: one authored entrance for the public surface, replayable
    // on demand, with bounded fine-pointer drift and a clean reduced-motion path.
    var board = document.querySelector("[data-spring-scene]");
    var scene = motion && motion.bindSpringScene ? motion.bindSpringScene(board) : null;
    if (scene && motion.bindSpringDrift) {
        motion.bindSpringDrift(board, { strength: 7 });
    }

    var replay = document.querySelector("[data-spring-replay]");
    if (replay && scene) {
        replay.addEventListener("click", function () { scene.play(); });
    }

    if (motion) {
        motion.bindPress(document.querySelectorAll(".lp-button, .lp-board-replay"));
    }
})();
