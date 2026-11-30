/* HelpDesk — GitHub cube button motion. HDMotion replaces the CSS transition
   that site.css disables globally; hover/focus and leave/blur retarget one
   spring, and reduced motion snaps straight to either face. */
(function () {
    "use strict";

    var motion = window.HDMotion;

    Array.prototype.forEach.call(document.querySelectorAll("[data-hd-gh-button]"), function (button) {
        var cube = button.querySelector("[data-hd-gh-cube]");
        if (!cube) { return; }

        var spring = null;
        if (motion && typeof motion.spring === "function") {
            spring = motion.spring({
                value: 0,
                response: 0.4,
                damping: 1,
                onUpdate: function (value) {
                    cube.style.setProperty("--hd-gh-cube", value.toFixed(2));
                },
                onRest: function () {
                    var rest = spring && spring.value > 45 ? 90 : 0;
                    cube.style.setProperty("--hd-gh-cube", String(rest));
                }
            });
        }

        function angle(value) {
            if (!spring) {
                cube.style.setProperty("--hd-gh-cube", String(value));
                return;
            }
            // HDMotion.to() snaps to the target under reduced motion.
            spring.to(value);
        }

        function sync() {
            angle(button.matches(":hover") || button.matches(":focus-visible") ? 90 : 0);
        }

        button.addEventListener("mouseenter", sync);
        button.addEventListener("mouseleave", sync);
        button.addEventListener("focusin", sync);
        button.addEventListener("focusout", sync);
    });
})();
