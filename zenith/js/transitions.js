document.addEventListener("DOMContentLoaded", () => {
    // Create page transition overlay
    const overlay = document.createElement("div");
    overlay.id = "page-transition-overlay";
    overlay.style.cssText = "position:fixed;inset:0;z-index:100000;pointer-events:none;background:linear-gradient(135deg,#6C3BFF,#00C2FF);transform:translateY(-100%);";
    document.body.appendChild(overlay);

    if (typeof gsap !== 'undefined') {
        // Initial load — slide overlay out
        gsap.fromTo(overlay,
            { y: 0 },
            { y: "-100%", duration: 0.6, ease: "power4.inOut" }
        );

        // Intercept internal links
        document.querySelectorAll('a').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                // Skip external, blank target, hash-only, mailto, tel links
                if (this.hostname !== window.location.hostname ||
                    this.getAttribute('target') === '_blank' ||
                    this.href.startsWith('mailto:') ||
                    this.href.startsWith('tel:') ||
                    this.href.startsWith('javascript:')) {
                    return;
                }

                // Skip same-page anchor links
                const currentPath = window.location.pathname;
                const targetPath = new URL(this.href).pathname;
                if (currentPath === targetPath && this.hash) return;

                // Skip hash-only links
                if (this.getAttribute('href')?.startsWith('#')) return;

                e.preventDefault();
                const targetUrl = this.href;

                gsap.fromTo(overlay,
                    { y: "100%" },
                    {
                        y: 0,
                        duration: 0.35,
                        ease: "power4.inOut",
                        onComplete: () => {
                            window.location.href = targetUrl;
                        }
                    }
                );
            });
        });
    }
});
