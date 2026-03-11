document.addEventListener("DOMContentLoaded", () => {
    const introOverlay = document.getElementById("intro-overlay");
    if (!introOverlay) return;

    /* ── Storage crash protection ── */
    let _introMem = null;
    function safeRead(key) {
        try { return sessionStorage.getItem(key); }
        catch { return _introMem; }
    }
    function safeWrite(key, value) {
        try { sessionStorage.setItem(key, value); }
        catch { _introMem = value; }
    }

    // Check session storage
    if (safeRead("zenithVisited")) {
        introOverlay.style.display = "none";
        if (window.initHeroAnimations) window.initHeroAnimations();
        return;
    }

    safeWrite("zenithVisited", "true");

    // Disable scroll during intro
    document.body.style.overflow = "hidden";

    if (typeof gsap === 'undefined') {
        introOverlay.style.display = 'none';
        document.body.style.overflow = "";
        return;
    }

    const tl = gsap.timeline({
        onComplete: () => {
            introOverlay.style.display = "none";
            document.body.style.overflow = "";
            if (window.initHeroAnimations) window.initHeroAnimations();
        }
    });

    // Animation sequence
    tl.to("#intro-z-icon path", { strokeDashoffset: 0, duration: 1, ease: "power2.inOut" })
        .to("#intro-z-icon", { fill: "currentColor", duration: 0.5 }, "-=0.2")
        .fromTo("#intro-text span", { opacity: 0, y: 30, rotationX: -90 }, { opacity: 1, y: 0, rotationX: 0, stagger: 0.05, duration: 0.6, ease: "back.out(1.7)" }, "+=0.2")
        .fromTo("#intro-tagline", { opacity: 0, letterSpacing: "15px" }, { opacity: 1, letterSpacing: "normal", duration: 0.8, ease: "power2.out" }, "-=0.4")
        .to(introOverlay, { opacity: 0, scale: 1.05, duration: 0.6, ease: "power2.inOut", delay: 0.6 });
});
