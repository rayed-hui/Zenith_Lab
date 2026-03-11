// Init Lenis
const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    direction: 'vertical',
    gestureDirection: 'vertical',
    smooth: true,
    mouseMultiplier: 1,
    smoothTouch: false,
    touchMultiplier: 2,
    infinite: false,
})

function raf(time) {
    lenis.raf(time)
    requestAnimationFrame(raf)
}

requestAnimationFrame(raf)

// Sync ScrollTrigger with Lenis
if (typeof ScrollTrigger !== 'undefined' && typeof gsap !== 'undefined') {
    gsap.ticker.add((time) => {
        lenis.raf(time * 1000)
    })
    gsap.ticker.lagSmoothing(0)

    // Refresh ScrollTrigger after Lenis sync
    lenis.on('scroll', ScrollTrigger.update)
    requestAnimationFrame(() => ScrollTrigger.refresh())
}

// Navbar Scroll Effect, mobile menu, etc.
document.addEventListener("DOMContentLoaded", () => {
    const navbar = document.getElementById('navbar');
    if (navbar) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                navbar.classList.add('navbar-scrolled');
                navbar.classList.remove('bg-transparent', 'py-6');
                navbar.classList.add('py-4');
            } else {
                navbar.classList.remove('navbar-scrolled', 'py-4');
                navbar.classList.add('bg-transparent', 'py-6');
            }
        });
    }

    // Mobile menu toggle
    const hamburger = document.getElementById('btn-mobile-menu');
    const mobileMenu = document.getElementById('mobile-menu-overlay');
    const mobileCloseBtn = document.getElementById('btn-close-mobile');

    if (hamburger && mobileMenu && mobileCloseBtn) {
        const toggleMenu = () => {
            mobileMenu.classList.toggle('hidden');
            if (!mobileMenu.classList.contains('hidden')) {
                gsap.fromTo("#mobile-menu-overlay a", { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.5, ease: "power2.out" });
            }
        };
        hamburger.addEventListener('click', toggleMenu);
        mobileCloseBtn.addEventListener('click', toggleMenu);
        document.querySelectorAll('#mobile-menu-overlay a').forEach(a => {
            a.addEventListener('click', toggleMenu);
        });
    }
});
