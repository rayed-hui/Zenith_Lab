document.addEventListener("DOMContentLoaded", () => {
    // Check if we are on a desktop to enable custom cursor
    if (window.innerWidth <= 768) return;

    const cursorDot = document.createElement("div");
    cursorDot.classList.add("custom-cursor-dot");
    cursorDot.style.opacity = "0";
    cursorDot.style.pointerEvents = "none";
    document.body.appendChild(cursorDot);

    const cursorRing = document.createElement("div");
    cursorRing.classList.add("custom-cursor-ring");
    cursorRing.style.opacity = "0";
    cursorRing.style.pointerEvents = "none";
    document.body.appendChild(cursorRing);

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;

    let ringX = mouseX;
    let ringY = mouseY;

    let cursorVisible = false;

    window.addEventListener("mousemove", (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;

        // Only show cursor after first mousemove
        if (!cursorVisible) {
            cursorVisible = true;
            cursorDot.style.opacity = "1";
            cursorRing.style.opacity = "1";
            ringX = mouseX;
            ringY = mouseY;
        }

        // Instant dot positioning
        cursorDot.style.left = mouseX + "px";
        cursorDot.style.top = mouseY + "px";
    });

    // Lerp for ring
    const render = () => {
        ringX += (mouseX - ringX) * 0.12;
        ringY += (mouseY - ringY) * 0.12;

        cursorRing.style.left = ringX + "px";
        cursorRing.style.top = ringY + "px";

        requestAnimationFrame(render);
    };
    render();

    // Hover interactions
    const addHoverEffect = (selector, action) => {
        document.querySelectorAll(selector).forEach(el => {
            el.addEventListener("mouseenter", action.enter);
            el.addEventListener("mouseleave", action.leave);
        });
    }

    // Links & Buttons — keep ring small, no oversized circle
    addHoverEffect("a, button", {
        enter: () => {
            cursorRing.style.width = "50px";
            cursorRing.style.height = "50px";
            cursorRing.style.backgroundColor = "rgba(108, 59, 255, 0.08)";
        },
        leave: () => {
            cursorRing.style.width = "40px";
            cursorRing.style.height = "40px";
            cursorRing.style.backgroundColor = "transparent";
            cursorRing.innerHTML = "";
        }
    });

    // Portfolio items
    addHoverEffect(".portfolio-card, [data-cursor-open]", {
        enter: () => {
            cursorRing.style.width = "80px";
            cursorRing.style.height = "80px";
            cursorRing.style.backgroundColor = "rgba(108, 59, 255, 0.8)";
            cursorRing.style.mixBlendMode = "normal";
            cursorRing.style.border = "none";
            cursorRing.innerHTML = "Open";
            cursorDot.style.opacity = "0";
        },
        leave: () => {
            cursorRing.style.width = "40px";
            cursorRing.style.height = "40px";
            cursorRing.style.backgroundColor = "transparent";
            cursorRing.style.border = "2px solid var(--color-primary)";
            cursorRing.innerHTML = "";
            if (cursorVisible) cursorDot.style.opacity = "1";
        }
    });
});
