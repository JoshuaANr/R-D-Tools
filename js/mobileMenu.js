/* ============================================
   R&D TOOLS LIBRARY
   UNIVERSAL MOBILE MENU
============================================ */

document.addEventListener("DOMContentLoaded", () => {

    const toggle = document.getElementById("mobileMenuToggle");

    const navigation = document.getElementById("mobileNavigation");

    const overlay = document.getElementById("mobileMenuOverlay");

    if (!toggle || !navigation || !overlay) return;

    const submenuButtons = navigation.querySelectorAll(
        ".mobile-submenu-toggle"
    );

    const mobileLinks = navigation.querySelectorAll("a");

    let lastFocusedElement = null;

    /* ========================================
       OPEN MENU
    ======================================== */

    function openMenu() {

        lastFocusedElement = document.activeElement;

        toggle.classList.add("active");
        navigation.classList.add("active");
        overlay.classList.add("active");

        document.body.classList.add("mobile-menu-open");

        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Close navigation menu");

        navigation.removeAttribute("inert");
        navigation.setAttribute("aria-hidden", "false");

        const firstButton = navigation.querySelector(
            ".mobile-submenu-toggle"
        );

        if (firstButton) firstButton.focus();

    }

    /* ========================================
       CLOSE MENU
    ======================================== */

    function closeMenu() {

        toggle.classList.remove("active");
        navigation.classList.remove("active");
        overlay.classList.remove("active");

        document.body.classList.remove("mobile-menu-open");

        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open navigation menu");

        if (
            lastFocusedElement &&
            typeof lastFocusedElement.focus === "function"
        ) {
            lastFocusedElement.focus();
        }

        navigation.setAttribute("aria-hidden", "true");
        navigation.setAttribute("inert", "");

    }

    /* ========================================
       TOGGLE MENU
    ======================================== */

    toggle.addEventListener("click", () => {

        const isOpen = navigation.classList.contains("active");

        if (isOpen) {
            closeMenu();
        } else {
            openMenu();
        }

    });

    /* ========================================
       CLOSE ON OVERLAY
    ======================================== */

    overlay.addEventListener("click", closeMenu);

    /* ========================================
       SUBMENUS
    ======================================== */

    submenuButtons.forEach(button => {

        button.addEventListener("click", () => {

            const submenu = button.nextElementSibling;

            const isOpen = submenu.classList.contains("active");

            submenu.classList.toggle("active", !isOpen);

            button.classList.toggle("active", !isOpen);

            button.setAttribute(
                "aria-expanded",
                String(!isOpen)
            );

        });

    });

    /* ========================================
       CLOSE WHEN NAVIGATING
    ======================================== */

    mobileLinks.forEach(link => {

        link.addEventListener("click", () => {
            closeMenu();
        });

    });

    /* ========================================
       ESCAPE KEY
    ======================================== */

    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            navigation.classList.contains("active")
        ) {
            closeMenu();
        }

        if (
            event.key !== "Tab" ||
            !navigation.classList.contains("active")
        ) {
            return;
        }

        const focusable = [
            toggle,
            ...navigation.querySelectorAll(
                'a:not([hidden]), button:not([disabled])'
            )
        ].filter(element => element.getClientRects().length > 0);

        if (!focusable.length) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }

    });

    /* ========================================
       CLOSE ON DESKTOP RESIZE
    ======================================== */

    const desktopQuery = window.matchMedia("(min-width: 769px)");

    function handleDesktopChange(event) {

        if (event.matches && navigation.classList.contains("active")) {
            closeMenu();
        }

    }

    desktopQuery.addEventListener(
        "change",
        handleDesktopChange
    );

});