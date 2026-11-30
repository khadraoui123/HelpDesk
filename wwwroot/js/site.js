// HelpDesk — working behaviour: status flips, accessible tables, notifications, dialogs and shared motion.
(function () {
    "use strict";

    function tr(text) {
        return window.HDI18n ? window.HDI18n.t(text) : text;
    }

    function swalCustomClass() {
        return {
            popup: "hd-swal",
            confirmButton: "hd-swal-confirm",
            denyButton: "hd-swal-deny",
            cancelButton: "hd-swal-cancel"
        };
    }

    // ---------- Status vocabulary ----------

    var STATUS_MAP = {
        pending: { css: "status-pending", label: "Pas encore traitée", icon: "ti-hourglass" },
        progress: { css: "status-progress", label: "En cours de traitement", icon: "ti-settings" },
        resolved: { css: "status-resolved", label: "Résolue", icon: "ti-circle-check" },
        closed: { css: "status-neutral", label: "Clôturée", icon: "ti-archive" },
        danger: { css: "status-danger", label: "Désapprouvée", icon: "ti-circle-x" }
    };

    var STATUS_BY_CLASS = {
        "status-pending": "pending",
        "status-progress": "progress",
        "status-resolved": "resolved",
        "status-neutral": "closed",
        "status-danger": "danger"
    };

    var STATUS_BY_LABEL = {
        "pas encore traitée": "pending",
        "à traiter": "pending",
        "en cours de traitement": "progress",
        "en cours": "progress",
        "résolue": "resolved",
        "approuvée": "resolved",
        "pas de solution": "closed",
        "clôturée": "closed",
        "désapprouvée": "danger",
        "rejetée": "danger"
    };

    var updatedMarkerCleanupBound = false;

    function statusKeyFromBadge(badge) {
        var explicit = badge.getAttribute("data-status");
        if (STATUS_MAP[explicit]) {
            return explicit;
        }

        for (var className in STATUS_BY_CLASS) {
            if (badge.classList.contains(className)) {
                return STATUS_BY_CLASS[className];
            }
        }

        var label = badge.textContent.replace(/\s+/g, " ").trim().toLocaleLowerCase("fr-FR");
        return STATUS_BY_LABEL[label] || "closed";
    }

    function normalizeStatusBadges() {
        document.querySelectorAll(".status-badge").forEach(function (badge) {
            var key = statusKeyFromBadge(badge);
            var meta = STATUS_MAP[key];

            badge.setAttribute("data-status", key);
            badge.textContent = "";

            var icon = document.createElement("i");
            icon.className = "ti-icon " + meta.icon;
            icon.setAttribute("aria-hidden", "true");

            var label = document.createElement("span");
            label.className = "hd-status-label";
            label.textContent = tr(meta.label);

            badge.appendChild(icon);
            badge.appendChild(label);

            var cell = badge.closest("td, th") || badge.parentElement;
            if (cell) {
                cell.classList.add("hd-status-cell");
            }
        });
    }

    function announceStatus(message) {
        var announcer = document.getElementById("hdStatusAnnouncer");
        if (!announcer || !message) {
            return;
        }

        announcer.textContent = "";
        window.setTimeout(function () {
            announcer.textContent = message;
        }, 30);
    }

    function clearUpdatedMarkers() {
        document.querySelectorAll(".hd-updated-marker").forEach(function (marker) {
            marker.remove();
        });
        document.querySelectorAll(".hd-status-cell.is-updated").forEach(function (cell) {
            cell.classList.remove("is-updated");
        });
    }

    function bindUpdatedMarkerCleanup() {
        if (updatedMarkerCleanupBound) {
            return;
        }

        updatedMarkerCleanupBound = true;
        document.addEventListener("pointerdown", clearUpdatedMarkers, { once: true });
        document.addEventListener("keydown", clearUpdatedMarkers, { once: true });
    }

    function markCellUpdated(badge) {
        var cell = badge.closest(".hd-status-cell") || badge.parentElement;
        if (!cell) {
            return null;
        }

        cell.classList.add("is-updated");

        var marker = cell.querySelector(".hd-updated-marker");
        if (!marker) {
            marker = document.createElement("span");
            marker.className = "hd-updated-marker";
            cell.appendChild(marker);
        }

        marker.textContent = tr("Mis à jour");
        if (window.HDMotion && window.HDMotion.pop) {
            window.HDMotion.pop(marker);
        }
        bindUpdatedMarkerCleanup();
        return cell;
    }

    function applyStatusFlip(badge, key, reference) {
        var meta = STATUS_MAP[key];
        if (!badge || !meta) {
            return;
        }

        var changed = badge.getAttribute("data-status") !== key;

        badge.setAttribute("data-status", key);
        badge.classList.remove(
            "status-pending", "status-progress", "status-resolved", "status-neutral", "status-danger"
        );
        badge.classList.add(meta.css);

        var icon = badge.querySelector("i");
        if (icon) {
            icon.className = "ti-icon " + meta.icon;
            icon.setAttribute("aria-hidden", "true");
        }

        var label = badge.querySelector(".hd-status-label");
        if (label) {
            swapText(label, tr(meta.label));
        }

        if (changed && window.HDMotion && window.HDMotion.pop) {
            window.HDMotion.pop(badge);
        }

        markCellUpdated(badge);
        announceStatus(
            tr("Réclamation") + " " + (reference || "") + " : " + tr(meta.label)
        );
    }

    function statusFromMessage(message) {
        var text = String(message || "").toLocaleLowerCase("fr-FR");

        if (/clôturée|cloturée|clôtur[eé]e/.test(text)) {
            return "closed";
        }
        if (/désapprouvée|desapprouvée|rejetée/.test(text)) {
            return "danger";
        }
        if (/résolue|resolue/.test(text)) {
            return "resolved";
        }
        if (/en cours de traitement|en cours/.test(text)) {
            return "progress";
        }
        if (/pas encore traitée|à traiter/.test(text)) {
            return "pending";
        }
        if (/pas de solution/.test(text)) {
            return "closed";
        }

        return null;
    }

    function extractCode(text) {
        var match = String(text || "").match(/\b[A-Z]{2}-\d{4}-\d+\b|\bREC-?\d+\b/i);
        return match ? match[0] : "";
    }

    function findBadgeForNotification(item, message) {
        var link = String((item && item.link) || "");
        var pathMatch = link.match(/\/Details\/(\d+)/);
        if (!pathMatch) {
            pathMatch = window.location.pathname.match(/\/Details\/(\d+)/);
        }

        if (pathMatch) {
            var id = pathMatch[1];
            var rows = document.querySelectorAll("tr");
            for (var index = 0; index < rows.length; index += 1) {
                var row = rows[index];
                if (row.querySelector('a[href*="/Details/' + id + '"]')) {
                    var rowBadge = row.querySelector(".status-badge");
                    if (rowBadge) {
                        return rowBadge;
                    }
                }
            }

            if (window.location.pathname.indexOf("/Details/" + id) !== -1) {
                return document.querySelector(".status-badge");
            }
        }

        var code = extractCode(message) || extractCode(link);
        if (code) {
            var rowsByCode = document.querySelectorAll("tr");
            for (var rowIndex = 0; rowIndex < rowsByCode.length; rowIndex += 1) {
                if (rowsByCode[rowIndex].textContent.indexOf(code) !== -1) {
                    var codeBadge = rowsByCode[rowIndex].querySelector(".status-badge");
                    if (codeBadge) {
                        return codeBadge;
                    }
                }
            }
        }

        return null;
    }

    function handleStatusNotification(item) {
        var message = String((item && item.message) || "");
        if (!message) {
            return;
        }

        var badge = findBadgeForNotification(item, message);
        if (!badge) {
            return;
        }

        var reference = extractCode(message) || extractCode(item && item.link) || "";
        var key = statusFromMessage(message);

        if (key) {
            applyStatusFlip(badge, key, reference);
            return;
        }

        if (/nouvelle réclamation|assignée|prise en charge/.test(message.toLocaleLowerCase("fr-FR"))) {
            markCellUpdated(badge);
            announceStatus(tr("Réclamation") + " " + reference + " " + tr("mise à jour."));
        }
    }

    // ---------- Adaptive tables ----------

    function initTables() {
        document.querySelectorAll(".table-responsive").forEach(function (wrapper) {
            var table = wrapper.querySelector("table");
            if (!table || wrapper.getAttribute("data-hd-table-ready") === "true") {
                return;
            }

            wrapper.setAttribute("data-hd-table-ready", "true");

            if (!wrapper.hasAttribute("tabindex")) {
                wrapper.setAttribute("tabindex", "0");
            }

            if (!wrapper.hasAttribute("role")) {
                wrapper.setAttribute("role", "region");
            }

            var heading = wrapper.closest(".hd-card")
                ? wrapper.closest(".hd-card").querySelector(".hd-card-header h2")
                : null;
            var label = heading ? heading.textContent.replace(/\s+/g, " ").trim() : tr("Tableau de données");

            if (!wrapper.hasAttribute("aria-label")) {
                wrapper.setAttribute("aria-label", label + " — tableau");
            }

            if (!table.querySelector("caption")) {
                var caption = document.createElement("caption");
                caption.className = "visually-hidden";
                caption.textContent = label;
                table.insertBefore(caption, table.firstChild);
            }

            var headers = Array.from(table.querySelectorAll("thead th")).map(function (header) {
                header.setAttribute("scope", "col");
                return header.textContent.replace(/\s+/g, " ").trim();
            });

            Array.from(table.querySelectorAll("tbody tr")).forEach(function (row) {
                var firstCell = row.children.length > 1 ? row.querySelector("td") : null;

                if (firstCell && !firstCell.hasAttribute("colspan")) {
                    var rowHeader = document.createElement("th");
                    rowHeader.innerHTML = firstCell.innerHTML;
                    Array.from(firstCell.attributes).forEach(function (attribute) {
                        rowHeader.setAttribute(attribute.name, attribute.value);
                    });
                    rowHeader.setAttribute("scope", "row");
                    firstCell.parentNode.replaceChild(rowHeader, firstCell);
                }

                Array.from(row.children).forEach(function (cell, index) {
                    if (cell.tagName !== "TD" && cell.tagName !== "TH") {
                        return;
                    }

                    var header = headers[index] || label;

                    if (cell.tagName === "TH") {
                        cell.setAttribute("scope", "row");
                        return;
                    }

                    cell.setAttribute("data-label", header);

                    if (!cell.querySelector("a, button, input, select, textarea")) {
                        cell.setAttribute(
                            "aria-label",
                            header + " : " + cell.textContent.replace(/\s+/g, " ").trim()
                        );
                    }
                });
            });
        });
    }

    function initIconLabels() {
        document.querySelectorAll("a[title], button[title]").forEach(function (control) {
            var title = control.getAttribute("title");
            if (!title || control.hasAttribute("aria-label") || control.textContent.trim()) {
                return;
            }

            control.setAttribute("aria-label", title);
        });
    }

    function initValidationStates() {
        document.querySelectorAll(".validation-summary-errors").forEach(function (summary) {
            if (!summary.textContent.trim() || summary.hasAttribute("tabindex")) {
                return;
            }

            summary.setAttribute("tabindex", "-1");
            summary.focus({ preventScroll: true });
            settleText([summary]);
        });

        document.querySelectorAll("form").forEach(function (form) {
            Array.from(form.querySelectorAll("input, select, textarea")).forEach(function (control) {
                if (control.type === "hidden" || control.type === "submit" || control.type === "button") {
                    return;
                }

                function message() {
                    return form.querySelector('[data-valmsg-for="' + control.name + '"]')
                        || document.getElementById(control.id + "-error");
                }

                if (control.classList.contains("input-validation-error")) {
                    control.setAttribute("aria-invalid", "true");
                    settleText([message()]);
                }

                control.addEventListener("invalid", function () {
                    control.setAttribute("aria-invalid", "true");
                    settleText([message()]);
                });

                control.addEventListener("input", function () {
                    if (!control.classList.contains("input-validation-error") && control.checkValidity()) {
                        control.removeAttribute("aria-invalid");
                        settleText([message()]);
                    }
                });

                control.addEventListener("blur", function () {
                    if (control.value && !control.classList.contains("input-validation-error") && control.checkValidity()) {
                        control.removeAttribute("aria-invalid");
                        settleText([message()]);
                    }
                });
            });
        });
    }

    // ---------- Collapsible sidebar ----------

    function initSidebar() {
        var toggle = document.getElementById("sidebarToggle");

        if (toggle) {
            var stored = null;

            try {
                stored = window.localStorage.getItem("hdSidebarCollapsed");
            } catch (error) {
                stored = null;
            }

            // Collapse is an instant state change. The grid width is layout,
            // so it is never animated; only HDMotion-owned transforms move.
            var collapsed = stored === "true";

            document.body.classList.toggle("sidebar-collapsed", collapsed);
            toggle.classList.toggle("is-collapsed", collapsed);
            toggle.setAttribute("aria-pressed", String(collapsed));

            toggle.addEventListener("click", function () {
                var next = !document.body.classList.contains("sidebar-collapsed");
                document.body.classList.toggle("sidebar-collapsed", next);
                toggle.classList.toggle("is-collapsed", next);
                toggle.setAttribute("aria-pressed", String(next));

                try {
                    window.localStorage.setItem("hdSidebarCollapsed", String(next));
                } catch (error) {
                    // Storage can be disabled; the visual toggle still works.
                }
            });
        }

        // Server-rendered active states are authoritative; this is a fallback only.
        if (document.querySelector(".sidebar-nav .sidebar-link.active")) {
            return;
        }

        var path = window.location.pathname.replace(/\/$/, "") || "/";
        document.querySelectorAll(".sidebar-nav .sidebar-link[href]").forEach(function (link) {
            var href = (link.getAttribute("href") || "").split("?")[0].replace(/\/$/, "");
            if (href && href !== "/" && (path === href || path.indexOf(href + "/") === 0)) {
                link.classList.add("active");
                link.setAttribute("aria-current", "page");
            }
        });
    }

    // ---------- SweetAlert2 flash messages and confirmations ----------

    function initFlashMessages() {
        var flashes = document.querySelectorAll("[data-hd-flash]");
        if (!flashes.length) {
            return;
        }

        flashes.forEach(function (element) {
            var message = element.getAttribute("data-hd-message") || "";
            var type = element.getAttribute("data-hd-flash") === "success" ? "success" : "error";

            if (!window.Swal || !message) {
                return;
            }

            element.style.display = "none";

            window.Swal.fire({
                toast: true,
                position: "top-end",
                icon: type,
                title: message,
                showConfirmButton: false,
                timer: 4200,
                timerProgressBar: true,
                customClass: swalCustomClass()
            });
        });
    }

    // Request-created confirmation. A rare, first-time feedback moment: the
    // whole card, check badge and copy settle on HDMotion springs. HDMotion
    // refuses reduced motion, so those users get the final state immediately.
    function initSuccessCard() {
        var card = document.querySelector("[data-hd-success]");
        if (!card) {
            return;
        }

        var message = card.querySelector("[data-hd-success-message]");
        var french = message ? (message.getAttribute("data-fr") || message.textContent) : "";
        var english = message ? (message.getAttribute("data-en") || french) : "";

        function localize() {
            if (!message) { return; }
            var useEnglish = window.HDI18n && typeof window.HDI18n.lang === "function"
                && window.HDI18n.lang() === "en";
            var value = useEnglish ? english : french;
            if (message.textContent !== value) {
                message.textContent = value;
            }
        }

        localize();
        document.addEventListener("hd:languagechange", localize);

        var icon = card.querySelector("[data-hd-success-icon]");
        var body = card.querySelector(".hd-success-card__body");
        var dismiss = card.querySelector("[data-hd-success-dismiss]");
        var motion = window.HDMotion;

        function clearPose(element) {
            if (!element) { return; }
            element.style.removeProperty("opacity");
            element.style.removeProperty("transform");
        }

        function setPose(element, progress, fromY, fromScale) {
            var value = Math.min(1, Math.max(0, progress));
            element.style.opacity = value.toFixed(3);
            element.style.transform = "translate3d(0, "
                + (fromY * (1 - value)).toFixed(2) + "px, 0) scale("
                + (fromScale + (1 - fromScale) * value).toFixed(4) + ")";
        }

        function instant() {
            [card, icon, body].forEach(clearPose);
            card.setAttribute("data-hd-success-ready", "");
            if (dismiss) {
                dismiss.addEventListener("click", function () { card.hidden = true; });
            }
        }

        if (!motion || typeof motion.spring !== "function" || !motion.canAnimate(card)) {
            instant();
            return;
        }

        var springs = [];

        function part(element, fromY, fromScale, response, delay) {
            if (!element) { return null; }
            setPose(element, 0, fromY, fromScale);
            var state = motion.spring({
                value: 0,
                response: response,
                damping: 1,
                delay: delay,
                onUpdate: function (value) { setPose(element, value, fromY, fromScale); },
                onRest: function () { clearPose(element); }
            });
            springs.push(state);
            return state;
        }

        var cardSpring = part(card, 12, 0.97, 0.34, 0);
        var iconSpring = part(icon, 0, 0.72, 0.26, 0.05);
        var bodySpring = part(body, 8, 0.985, 0.32, 0.08);
        card.setAttribute("data-hd-success-ready", "");

        if (cardSpring) { cardSpring.to(1); }
        if (iconSpring) { iconSpring.to(1); }
        if (bodySpring) { bodySpring.to(1); }

        if (dismiss && cardSpring) {
            dismiss.addEventListener("click", function () {
                if (card.hidden) { return; }
                cardSpring.onRest = function () {
                    card.hidden = true;
                    springs.forEach(function (state) { state.stop(); });
                    [card, icon, body].forEach(clearPose);
                };
                cardSpring.to(0);
                if (iconSpring) { iconSpring.to(0); }
                if (bodySpring) { bodySpring.to(0); }
            });
        }
    }

    // Optional screenshot: keep a local thumbnail and filename in sync with
    // the native file input. No layout is animated and object URLs are freed.
    function initFilePreviews() {
        Array.prototype.forEach.call(document.querySelectorAll("[data-hd-file-preview]"), function (preview) {
            var wrapper = preview.parentElement;
            var input = wrapper ? wrapper.querySelector('input[type="file"]') : null;
            var image = preview.querySelector("img");
            var name = preview.querySelector("[data-hd-file-preview-name]");
            var clear = preview.querySelector("[data-hd-file-clear]");
            if (!input || !image || !name || !window.URL || !window.URL.createObjectURL) {
                return;
            }

            var objectUrl = null;

            function release() {
                if (objectUrl) {
                    window.URL.revokeObjectURL(objectUrl);
                    objectUrl = null;
                }
            }

            function render() {
                release();
                var file = input.files && input.files[0];
                if (!file) {
                    preview.hidden = true;
                    image.removeAttribute("src");
                    name.textContent = "";
                    return;
                }

                name.textContent = file.name;
                if (file.type.indexOf("image/") === 0) {
                    objectUrl = window.URL.createObjectURL(file);
                    image.src = objectUrl;
                    image.hidden = false;
                } else {
                    image.hidden = true;
                    image.removeAttribute("src");
                }
                preview.hidden = false;
            }

            input.addEventListener("change", render);
            if (clear) {
                clear.addEventListener("click", function () {
                    input.value = "";
                    release();
                    image.removeAttribute("src");
                    name.textContent = "";
                    preview.hidden = true;
                    input.focus();
                });
            }
            window.addEventListener("pagehide", release);
        });
    }

    function initConfirmations() {
        document.querySelectorAll("form[data-confirm]").forEach(function (form) {
            if (form.getAttribute("data-hd-confirm-bound") === "true") {
                return;
            }
            form.setAttribute("data-hd-confirm-bound", "true");

            form.addEventListener("submit", function (event) {
                if (form.getAttribute("data-hd-confirmed") === "true") {
                    return;
                }

                event.preventDefault();
                event.stopImmediatePropagation();

                var message = form.getAttribute("data-confirm") || tr("Êtes-vous sûr ?");

                function proceed() {
                    form.setAttribute("data-hd-confirmed", "true");
                    if (typeof form.requestSubmit === "function") {
                        form.requestSubmit();
                    } else {
                        var submit = form.querySelector('[type="submit"]');
                        if (submit) {
                            submit.click();
                        }
                    }
                }

                if (!window.Swal) {
                    if (window.confirm(message)) {
                        proceed();
                    }
                    return;
                }

                window.Swal.fire({
                    title: tr("Confirmer l'action"),
                    text: message,
                    icon: "warning",
                    showCancelButton: true,
                    confirmButtonText: tr("Oui, continuer"),
                    cancelButtonText: tr("Annuler"),
                    reverseButtons: true,
                    focusCancel: true,
                    customClass: swalCustomClass()
                }).then(function (result) {
                    if (result.isConfirmed) {
                        proceed();
                    }
                });
            });
        });
    }

    function initSubmitFeedback() {
        document.addEventListener("submit", function (event) {
            var form = event.target;

            if (!(form instanceof HTMLFormElement)
                || event.defaultPrevented
                || form.hasAttribute("data-no-loader")
                || form.id === "notificationAntiforgery"
                || (form.method || "get").toLowerCase() !== "post") {
                return;
            }

            if (typeof form.checkValidity === "function" && !form.checkValidity()) {
                return;
            }

            var submit = form.querySelector('[type="submit"]:not([disabled])')
                || form.querySelector('[type="submit"]');

            if (submit && submit.disabled) {
                return;
            }

            form.classList.add("is-submitting");
            if (submit) {
                submit.disabled = true;
            }

            // Never leave the UI blocked if navigation is interrupted.
            window.setTimeout(function () {
                form.classList.remove("is-submitting");
                if (submit) {
                    submit.disabled = false;
                }
            }, 12000);
        });

        window.addEventListener("pageshow", function (event) {
            if (!event.persisted) {
                return;
            }

            document.querySelectorAll("form.is-submitting").forEach(function (form) {
                form.classList.remove("is-submitting");
                var submit = form.querySelector('[type="submit"]');
                if (submit) {
                    submit.disabled = false;
                }
            });
        });
    }

    // ---------- Password reveal toggle ----------

    function initPasswordToggles() {
        var motion = window.HDMotion;

        document.querySelectorAll("[data-password-toggle]").forEach(function (button) {
            var icon = button.querySelector("i");
            var lid = null;
            var swapTimer = 0;

            if (icon && motion && typeof motion.spring === "function") {
                lid = motion.spring({
                    value: 1,
                    response: 0.16,
                    damping: 1,
                    onUpdate: function (value) {
                        var t = Math.min(1, Math.max(0, value));
                        icon.style.transform = "scaleY(" + (0.14 + 0.86 * t).toFixed(3) + ")";
                        icon.style.opacity = (0.45 + 0.55 * t).toFixed(3);
                    },
                    onRest: function () {
                        if (lid.value > 0.98) {
                            icon.style.removeProperty("transform");
                            icon.style.removeProperty("opacity");
                        }
                    }
                });
            }

            button.addEventListener("click", function () {
                var input = document.getElementById(button.getAttribute("data-password-toggle"));
                if (!input) {
                    return;
                }

                var shouldShow = input.type === "password";
                input.type = shouldShow ? "text" : "password";
                button.classList.toggle("is-visible", shouldShow);

                var label = shouldShow ? tr("Masquer le mot de passe") : tr("Afficher le mot de passe");
                button.setAttribute("aria-label", label);
                button.setAttribute("title", label);

                function paintIcon() {
                    if (!icon) { return; }
                    icon.className = shouldShow ? "ti-icon ti-eye-closed" : "ti-icon ti-eye";
                }

                if (!lid || motion.reduced()) {
                    paintIcon();
                    return;
                }

                window.clearTimeout(swapTimer);
                lid.to(0);
                swapTimer = window.setTimeout(function () {
                    paintIcon();
                    lid.to(1);
                }, 130);
            });
        });
    }

    // ---------- Real-time notifications ----------

    var notificationState = {
        badge: null,
        list: null,
        unreadCount: 0,
        connection: null
    };

    function getAntiForgeryToken() {
        var input = document.querySelector(
            '#notificationAntiforgery input[name="__RequestVerificationToken"]'
        );
        return input ? input.value : "";
    }

    function setUnreadBadge(count) {
        notificationState.unreadCount = count;

        if (!notificationState.badge) {
            return;
        }

        if (count > 0) {
            notificationState.badge.textContent = count > 99 ? "99+" : String(count);
            notificationState.badge.classList.remove("d-none");
        } else {
            notificationState.badge.textContent = "0";
            notificationState.badge.classList.add("d-none");
        }
    }

    function formatNotificationDate(value) {
        if (!value) {
            return "";
        }

        var date = new Date(value);
        if (isNaN(date.getTime())) {
            return "";
        }

        return date.toLocaleString("fr-FR", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function isInternalLink(link) {
        return typeof link === "string" && link.charAt(0) === "/" && link.charAt(1) !== "/";
    }

    function buildNotificationItem(item) {
        var wrapper = document.createElement("div");
        wrapper.className = "notification-item" + (item.isRead ? "" : " unread");
        wrapper.setAttribute("data-notification-id", String(item.id || ""));

        var link = document.createElement("a");
        link.className = "notification-link";
        link.href = isInternalLink(item.link) ? item.link : "#";
        link.addEventListener("click", function (event) {
            event.preventDefault();
            if (!isInternalLink(item.link)) {
                return;
            }
            markNotificationRead(item.id).then(function () {
                window.location.assign(item.link);
            });
        });

        var icon = document.createElement("span");
        icon.className = "notification-icon";
        var iconGlyph = document.createElement("i");
        iconGlyph.className = "ti-icon " + (item.isRead ? "ti-mail-opened" : "ti-mail-filled");
        iconGlyph.setAttribute("aria-hidden", "true");
        icon.appendChild(iconGlyph);

        var content = document.createElement("span");
        content.className = "notification-content";

        var message = document.createElement("span");
        message.className = "notification-message";
        message.textContent = item.message || "";

        var time = document.createElement("small");
        time.className = "notification-time";
        time.textContent = formatNotificationDate(item.createdAt);

        content.appendChild(message);
        content.appendChild(time);
        link.appendChild(icon);
        link.appendChild(content);
        wrapper.appendChild(link);

        if (!item.isRead) {
            var dot = document.createElement("span");
            dot.className = "notification-dot";
            dot.setAttribute("aria-hidden", "true");
            wrapper.appendChild(dot);
        }

        return wrapper;
    }

    function renderNotifications(items) {
        if (!notificationState.list) {
            return;
        }

        notificationState.list.textContent = "";

        if (!items || !items.length) {
            var empty = document.createElement("p");
            empty.className = "notification-empty mb-0";
            empty.textContent = tr("Aucune notification.");
            notificationState.list.appendChild(empty);
            return;
        }

        items.forEach(function (item) {
            notificationState.list.appendChild(buildNotificationItem(item));
        });
    }

    function prependNotification(item) {
        if (!notificationState.list) {
            return;
        }

        var empty = notificationState.list.querySelector(".notification-empty");
        if (empty) {
            notificationState.list.textContent = "";
        }

        notificationState.list.insertBefore(
            buildNotificationItem(item),
            notificationState.list.firstChild
        );

        while (notificationState.list.children.length > 8) {
            notificationState.list.removeChild(notificationState.list.lastChild);
        }
    }

    function showNotificationToast(item) {
        var container = document.getElementById("notificationToasts");
        if (!container || typeof window.bootstrap === "undefined") {
            return;
        }

        var toastElement = document.createElement("div");
        toastElement.className = "toast align-items-center text-bg-dark border-0";
        toastElement.setAttribute("role", "status");
        toastElement.setAttribute("aria-live", "polite");
        toastElement.setAttribute("aria-atomic", "true");

        var flex = document.createElement("div");
        flex.className = "d-flex";

        var body = document.createElement("div");
        body.className = "toast-body";

        var title = document.createElement("div");
        title.className = "fw-semibold small";
        title.textContent = "Notification";

        var message = document.createElement("div");
        message.className = "small mt-1";
        message.textContent = item.message || "";

        body.appendChild(title);
        body.appendChild(message);

        if (isInternalLink(item.link)) {
            var open = document.createElement("a");
            open.className = "btn btn-sm btn-light mt-2";
            open.href = item.link;
            open.textContent = "Ouvrir";
            open.addEventListener("click", function (event) {
                event.preventDefault();
                markNotificationRead(item.id).then(function () {
                    window.location.assign(item.link);
                });
            });
            body.appendChild(open);
        }

        var close = document.createElement("button");
        close.type = "button";
        close.className = "btn-close btn-close-white me-2 m-auto";
        close.setAttribute("data-bs-dismiss", "toast");
        close.setAttribute("aria-label", "Fermer");

        flex.appendChild(body);
        flex.appendChild(close);
        toastElement.appendChild(flex);
        container.appendChild(toastElement);

        var toast = new window.bootstrap.Toast(toastElement, { delay: 7000 });
        toastElement.addEventListener("hidden.bs.toast", function () {
            toastElement.remove();
        });
        toast.show();
    }

    function postNotificationAction(url) {
        return fetch(url, {
            method: "POST",
            headers: {
                "RequestVerificationToken": getAntiForgeryToken(),
                "X-Requested-With": "XMLHttpRequest"
            }
        }).then(function (response) {
            if (!response.ok) {
                throw new Error("Notification request failed.");
            }
            return response.json();
        });
    }

    function markNotificationRead(id) {
        if (!id) {
            return Promise.resolve();
        }

        return postNotificationAction("/Notifications/MarkRead/" + encodeURIComponent(id))
            .then(function () {
                var element = notificationState.list
                    ? notificationState.list.querySelector('[data-notification-id="' + id + '"]')
                    : null;

                if (element) {
                    element.classList.remove("unread");
                    var dot = element.querySelector(".notification-dot");
                    if (dot) {
                        dot.remove();
                    }
                    var icon = element.querySelector(".ti-icon");
                    if (icon) {
                        icon.className = "ti-icon ti-mail-opened";
                    }
                }

                if (notificationState.unreadCount > 0) {
                    setUnreadBadge(notificationState.unreadCount - 1);
                }
            })
            .catch(function () {
                // Keep navigation working even if the read-state update fails.
            });
    }

    function loadRecentNotifications() {
        if (!window.fetch) {
            return Promise.resolve();
        }

        return fetch("/Notifications/Recent", {
            headers: { "X-Requested-With": "XMLHttpRequest" }
        })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("Could not load notifications.");
                }
                return response.json();
            })
            .then(function (payload) {
                setUnreadBadge(payload.unreadCount || 0);
                renderNotifications(payload.notifications || []);
            })
            .catch(function () {
                if (notificationState.list) {
                    notificationState.list.textContent = "";
                    var error = document.createElement("p");
                    error.className = "notification-empty mb-0";
                    error.textContent = tr("Notifications indisponibles.");
                    notificationState.list.appendChild(error);
                }
            });
    }

    function initNotifications() {
        var bell = document.getElementById("notificationBell");
        var badge = document.getElementById("notificationBadge");
        var list = document.getElementById("notificationList");
        var markAll = document.getElementById("markAllRead");

        if (!bell || !badge || !list) {
            return;
        }

        notificationState.badge = badge;
        notificationState.list = list;

        bell.addEventListener("show.bs.dropdown", loadRecentNotifications);

        if (markAll) {
            markAll.addEventListener("click", function () {
                postNotificationAction("/Notifications/MarkAllRead")
                    .then(function () {
                        setUnreadBadge(0);
                        return loadRecentNotifications();
                    })
                    .catch(function () {
                        // Badge/list stay unchanged if the server rejects the request.
                    });
            });
        }

        if (window.signalR && window.signalR.HubConnectionBuilder) {
            var connection = new window.signalR.HubConnectionBuilder()
                .withUrl("/notificationHub")
                .withAutomaticReconnect()
                .build();

            connection.on("ReceiveNotification", function (item) {
                if (!item) {
                    return;
                }

                if (!item.isRead) {
                    setUnreadBadge(notificationState.unreadCount + 1);
                }

                handleStatusNotification(item);
                prependNotification(item);
                showNotificationToast(item);
            });

            connection.start().catch(function () {
                // Recent notifications are still available through the GET endpoint.
            });

            notificationState.connection = connection;
        }

        loadRecentNotifications();
    }

    // ---------- Shared motion engine ----------

    function canAnimeTarget(element) {
        if (!element || !window.HDMotion || !window.HDMotion.canAnimate(element)) { return false; }
        if (element.classList.contains("hd-anime-static") || element.hasAttribute("data-anime-static")) {
            return false;
        }
        // Canvas and table surfaces can glitch under a transform; leave them static.
        if (element.querySelector("canvas, svg, .table-responsive, .chart-canvas-wrap")) { return false; }
        return true;
    }

    function initAnimeEntrance() {
        var anime = window.anime;
        if (!anime || typeof anime.set !== "function" || !window.HDMotion || window.HDMotion.reduced()) {
            return;
        }

        var targets = Array.prototype.slice.call(document.querySelectorAll("[data-anime-enter]"))
            .filter(canAnimeTarget);
        if (!targets.length) { return; }

        function clear() {
            targets.forEach(function (element) {
                element.style.removeProperty("opacity");
                element.style.removeProperty("transform");
            });
        }

        anime.set(targets, { opacity: 0, translateY: 12, scale: 0.992 });
        anime({
            targets: targets,
            opacity: [0, 1],
            translateY: [12, 0],
            scale: [0.992, 1],
            duration: 520,
            delay: anime.stagger ? anime.stagger(55, { start: 40 }) : 40,
            easing: "easeOutCubic",
            complete: clear
        });

        var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
        function stopForReduced() {
            if (!reduceQuery || !reduceQuery.matches) { return; }
            if (typeof anime.remove === "function") { anime.remove(targets); }
            clear();
        }

        if (reduceQuery) {
            if (typeof reduceQuery.addEventListener === "function") {
                reduceQuery.addEventListener("change", stopForReduced);
            } else if (typeof reduceQuery.addListener === "function") {
                reduceQuery.addListener(stopForReduced);
            }
        }
    }

    // Text changes settle instead of snapping. The new copy is written first,
    // then only opacity and translateY move; character data is never retyped.
    var textSprings = typeof window.WeakMap === "function" ? new window.WeakMap() : null;

    function settleText(elements) {
        var motion = window.HDMotion;
        if (!motion || typeof motion.spring !== "function" || motion.reduced()) { return; }

        Array.prototype.forEach.call(elements, function (element) {
            if (!element || !motion.canAnimate(element)) { return; }

            var spring = textSprings ? textSprings.get(element) : null;
            if (!spring) {
                spring = motion.spring({
                    value: 1,
                    response: 0.32,
                    damping: 1,
                    onUpdate: function (value) {
                        var t = Math.min(1, Math.max(0, value));
                        element.style.opacity = (0.52 + 0.48 * t).toFixed(3);
                        element.style.transform = "translateY(" + ((1 - t) * 3).toFixed(2) + "px)";
                    },
                    onRest: function () {
                        element.style.removeProperty("opacity");
                        element.style.removeProperty("transform");
                    }
                });
                if (textSprings) { textSprings.set(element, spring); }
            }

            spring.set(0, 0);
            spring.to(1);
        });
    }

    function swapText(element, value) {
        if (!element || element.textContent === value) { return; }
        element.textContent = value;
        settleText([element]);
    }

    // Focus and typing feedback for every editable field. Two springs drive
    // opacity/transform only: focus opens a soft ring, each keystroke taps a
    // short underline. The input's text, caret and layout are never animated.
    function initFieldMotion() {
        var motion = window.HDMotion;
        if (!motion || typeof motion.spring !== "function"
            || typeof window.Map !== "function" || typeof window.WeakSet !== "function") {
            return;
        }

        var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
        var selector = [
            'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([disabled]):not([readonly])',
            "textarea:not([disabled]):not([readonly])",
            "select:not([disabled])"
        ].join(",");
        var shells = new window.Map();
        var bound = new window.WeakSet();
        var fields = [];

        function clamp01(value) {
            return Math.min(1, Math.max(0, value));
        }

        function isReduced() {
            return !!(reduceQuery && reduceQuery.matches) || !!motion.reduced();
        }

        function shellFor(control) {
            var shell = typeof control.closest === "function"
                ? control.closest(".input-group, .auth-field, .mb-3, .mb-4, .form-field")
                : null;

            if (!shell || shell === document.body || shell.tagName === "FORM") {
                shell = control.parentElement;
            }
            if (!shell || shell === document.body || shell.tagName === "FORM") {
                return null;
            }
            return shell;
        }

        function stopAll() {
            fields.forEach(function (state) {
                state.focus.stop();
                state.type.stop();
                state.shell.style.removeProperty("--hd-field-focus");
                state.shell.style.removeProperty("--hd-field-type");
                if (state.block) {
                    state.block.style.removeProperty("--hd-field-focus");
                    state.block.style.removeProperty("--hd-field-type");
                }
            });
        }

        function bindShell(shell, controls) {
            if (bound.has(shell)) { return; }
            bound.add(shell);

            var block = typeof shell.closest === "function"
                ? shell.closest(".auth-field, .mb-3, .mb-4, .form-field")
                : null;
            if (!block || !block.querySelector(".form-label")) {
                block = null;
            }

            shell.setAttribute("data-hd-field", "");
            if (block) {
                block.setAttribute("data-hd-field-block", "");
            }

            var state = { shell: shell, block: block, focus: null, type: null };

            function paint() {
                var focus = Math.round(clamp01(state.focus.value) * 1000) / 1000;
                var type = Math.round(clamp01(state.type.value) * 1000) / 1000;
                shell.style.setProperty("--hd-field-focus", String(focus));
                shell.style.setProperty("--hd-field-type", String(type));
                if (block) {
                    block.style.setProperty("--hd-field-focus", String(focus));
                    block.style.setProperty("--hd-field-type", String(type));
                }
            }

            state.focus = motion.spring({
                value: 0,
                response: 0.34,
                damping: 1,
                onUpdate: paint
            });
            state.type = motion.spring({
                value: 0,
                response: 0.22,
                damping: 0.9,
                onUpdate: paint
            });
            fields.push(state);

            function hasFocus() {
                var active = document.activeElement;
                return !!active && (active === controls[0] || shell.contains(active));
            }

            function sync() {
                var target = hasFocus() ? 1 : 0;
                if (isReduced() || target === 0) {
                    state.focus.set(target);
                } else {
                    // Smooth focus-in, immediate focus-out, no caret movement.
                    state.focus.to(target);
                }
            }

            function pulse() {
                if (isReduced()) { return; }
                state.type.set(Math.max(state.type.value, 0.34), Math.max(state.type.velocity, 0));
                // HDMotion snaps .to() in reduced mode. Reduced users get no pulse,
                // regular users get a short eased tap back to rest.
                state.type.to(0);
            }

            controls.forEach(function (control) {
                control.addEventListener("focus", sync);
                control.addEventListener("blur", function () {
                    window.requestAnimationFrame(sync);
                });
                control.addEventListener("pointerdown", pulse, { passive: true });
                control.addEventListener("input", pulse);
                control.addEventListener("change", pulse);
            });

            shell.addEventListener("focusin", sync);
            shell.addEventListener("focusout", function () {
                window.requestAnimationFrame(sync);
            });
        }

        Array.prototype.forEach.call(document.querySelectorAll(selector), function (control) {
            if (control.classList.contains("hd-field-static") || control.hasAttribute("data-field-static")) {
                return;
            }

            var shell = shellFor(control);
            if (!shell) { return; }

            var controls = shells.get(shell);
            if (!controls) {
                controls = [];
                shells.set(shell, controls);
            }
            controls.push(control);
        });

        shells.forEach(function (controls, shell) {
            bindShell(shell, controls);
        });

        if (reduceQuery && typeof reduceQuery.addEventListener === "function") {
            reduceQuery.addEventListener("change", function () {
                if (reduceQuery.matches) { stopAll(); }
            });
        }
    }

    // Checkboxes use one fill spring and one press spring. The native input
    // stays semantic; only appearance, opacity and compositor transforms move.
    function initCheckboxMotion() {
        var motion = window.HDMotion;
        if (!motion || typeof motion.spring !== "function") { return; }

        Array.prototype.forEach.call(
            document.querySelectorAll('input[type="checkbox"]:not(:disabled)'),
            function (input) {
                var wrapper = typeof input.closest === "function" ? input.closest(".form-check") : null;
                var label = wrapper ? wrapper.querySelector(".form-check-label") : null;
                var state = {
                    check: null,
                    press: null
                };

                function paint() {
                    var checked = state.check ? Math.min(1, Math.max(0, state.check.value)) : (input.checked ? 1 : 0);
                    var press = state.press ? Math.min(1, Math.max(0.85, state.press.value)) : 1;
                    input.style.setProperty("--hd-check", checked.toFixed(3));
                    input.style.setProperty("--hd-check-press", press.toFixed(3));
                    if (label) { label.style.setProperty("--hd-check", checked.toFixed(3)); }
                }

                state.check = motion.spring({
                    value: input.checked ? 1 : 0,
                    response: 0.34,
                    damping: 0.78,
                    onUpdate: paint
                });
                state.press = motion.spring({
                    value: 1,
                    response: 0.22,
                    damping: 1,
                    onUpdate: paint
                });

                input.setAttribute("data-hd-check", "ready");
                if (label) { label.setAttribute("data-hd-check-label", ""); }
                state.check.set(input.checked ? 1 : 0, 0);
                state.press.set(1, 0);
                paint();

                input.addEventListener("change", function () {
                    state.check.to(input.checked ? 1 : 0);
                    if (motion.reduced()) { return; }
                    state.press.set(0.9, 0);
                    state.press.to(1);
                });

                input.addEventListener("pointerdown", function () {
                    if (!motion.reduced()) { state.press.to(0.9); }
                });
                input.addEventListener("pointerup", function () { state.press.to(1); });
                input.addEventListener("pointercancel", function () { state.press.to(1); });
                input.addEventListener("blur", function () { state.press.to(1); });
            }
        );
    }

    function initMotion() {
        var motion = window.HDMotion;
        if (!motion) {
            return;
        }

        // Sticky chrome and blurred surfaces stay static: the safety gate in
        // HDMotion refuses them, so no scroll/blur/layout animation is attempted.
        // Pointer-down feedback on every working control.
        motion.bindPress(document.querySelectorAll(
            ".btn:not(:disabled), .app-icon-btn, .hd-pref-btn, .sidebar-link, .user-menu"
        ));
        initFieldMotion();
        initCheckboxMotion();

        // Dashboard banner and KPI tiles use Anime.js for a transform/opacity-only
        // entrance. The canvas, table and rail surfaces stay out of that pass.
        initAnimeEntrance();

        // Working content settles into place in reading order. Auth forms stay immediate.
        if (document.body.classList.contains("app-page")) {
            var work = Array.prototype.slice.call(
                document.querySelectorAll(".page-heading:not([data-anime-enter]), .hd-card:not([data-anime-enter])")
            );

            if (work.length) {
                work.forEach(function (element) {
                    element.setAttribute("data-motion-reveal", "");
                });
                motion.reveal(work, {
                    stagger: 0.045,
                    response: 0.68,
                    rootMargin: "0px 0px -6% 0px",
                    threshold: 0.08
                });
            }

            // Phone tables are card stacks, so rows can settle in reading order.
            var narrow = window.matchMedia && window.matchMedia("(max-width: 767.98px)").matches;
            if (narrow) {
                var rows = Array.prototype.slice.call(document.querySelectorAll(".hd-table tbody tr"));
                if (rows.length) {
                    rows.forEach(function (row) {
                        row.setAttribute("data-motion-reveal", "");
                    });
                    motion.reveal(rows, {
                        stagger: 0.02,
                        response: 0.72,
                        rootMargin: "0px 0px -4% 0px",
                        threshold: 0.02
                    });
                }
            }
        }
    }

    // ---------- Bootstrap ----------

    function init() {
        document.addEventListener("hd:languagechange", function () {
            settleText(document.querySelectorAll(
                ".auth-card-header h1, .auth-card-header p, .auth-card-eyebrow, " +
                ".form-label, .form-check-label, .auth-switch, .auth-trust span, " +
                ".btn, .page-heading h1, .page-heading p"
            ));
        });

        normalizeStatusBadges();
        initTables();
        initIconLabels();
        initValidationStates();
        initSidebar();
        initMotion();
        initFlashMessages();
        initSuccessCard();
        initFilePreviews();
        initConfirmations();
        initSubmitFeedback();
        initPasswordToggles();
        initNotifications();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
