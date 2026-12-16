document.querySelectorAll(".menu-toggle").forEach((toggle) => {
    const menu = document.getElementById(toggle.getAttribute("aria-controls"));
    const siteNav = toggle.closest(".site-nav");

    if (!menu || !siteNav) {
        return;
    }

    const closeMenu = (restoreFocus = false) => {
        if (toggle.getAttribute("aria-expanded") !== "true") {
            return;
        }

        toggle.setAttribute("aria-expanded", "false");
        menu.classList.remove("is-open");
        if (restoreFocus) {
            toggle.focus();
        }
    };

    toggle.addEventListener("click", () => {
        const isOpen = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!isOpen));
        menu.classList.toggle("is-open", !isOpen);
    });

    menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeMenu(true);
        }
    });

    document.addEventListener("click", (event) => {
        if (!siteNav.contains(event.target)) {
            closeMenu();
        }
    });
});

document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = new Date().getFullYear();
});

const imageDialog = document.querySelector(".image-dialog");

if (imageDialog) {
    document.querySelectorAll(".image-open").forEach((button) => {
        button.addEventListener("click", () => {
            const sourceImage = button.querySelector("img");
            const card = button.closest(".collection-card");
            const cardTitle = card?.querySelector("h3");
            const dialogImage = imageDialog.querySelector("img");
            const dialogTitle = imageDialog.querySelector("p strong");
            const dialogNote = imageDialog.querySelector("p span");
            const note = button.dataset.note
                || card?.dataset.note
                || card?.querySelector(".card-kicker")?.textContent.trim()
                || "Beta Mechanic Gallery";

            dialogImage.src = sourceImage.src;
            dialogImage.alt = sourceImage.alt;
            dialogTitle.textContent = cardTitle?.textContent.trim() || sourceImage.alt;
            if (dialogNote) {
                dialogNote.textContent = `— ${note}`;
            }
            imageDialog.showModal();
        });
    });

    imageDialog.querySelector(".dialog-close").addEventListener("click", () => {
        imageDialog.close();
    });

    imageDialog.addEventListener("click", (event) => {
        if (event.target === imageDialog) {
            imageDialog.close();
        }
    });
}

const contactForm = document.querySelector("#garage-contact");

if (contactForm) {
    const messageField = contactForm.elements.message;
    const messageCount = document.querySelector("#message-count");
    const feedback = document.querySelector("#form-feedback");
    const copyButton = document.querySelector("#copy-message");
    const emailFallback = document.querySelector("#email-fallback");
    const submitButton = contactForm.querySelector('[type="submit"]');
    const recipient = "edegbejayden@gmail.com";
    const endpoint = `https://formsubmit.co/ajax/${recipient}`;
    let preparedMessage = "";

    const showFeedback = (message, isError = false, includeMessage = false) => {
        feedback.dataset.error = String(isError);
        feedback.classList.toggle("is-success", !isError && message.startsWith("Message sent"));
        feedback.replaceChildren();

        const summary = document.createElement("p");
        summary.textContent = message;
        feedback.append(summary);

        if (includeMessage) {
            const preview = document.createElement("pre");
            preview.className = "prepared-message";
            preview.textContent = preparedMessage;
            feedback.append(preview);
        }

        feedback.hidden = false;
    };

    contactForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (!contactForm.reportValidity()) {
            return;
        }

        const formData = new FormData(contactForm);
        preparedMessage = [
            `Name: ${formData.get("name")}`,
            `Email: ${formData.get("email")}`,
            `Topic: ${formData.get("topic")}`,
            "",
            String(formData.get("message"))
        ].join("\n");
        const subject = `Beta Mechanic — ${formData.get("topic")}`;
        const mailto = new URLSearchParams({
            subject,
            body: preparedMessage
        });
        emailFallback.href = `mailto:${recipient}?${mailto.toString()}`;
        emailFallback.hidden = true;
        copyButton.hidden = true;
        feedback.hidden = true;

        const originalButtonContent = submitButton.innerHTML;
        submitButton.disabled = true;
        contactForm.setAttribute("aria-busy", "true");
        submitButton.textContent = "Sending…";
        showFeedback("Sending your message securely through the email relay.");

        try {
            if (formData.get("_honey")) {
                throw new Error("This submission did not pass the spam check.");
            }

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name: formData.get("name"),
                    email: formData.get("email"),
                    topic: formData.get("topic"),
                    message: formData.get("message"),
                    _honey: formData.get("_honey"),
                    _subject: subject,
                    _replyto: formData.get("email"),
                    _captcha: "false"
                })
            });
            const responseBody = await response.text();
            let result;

            try {
                result = JSON.parse(responseBody);
            } catch {
                throw new Error("The email relay returned an unreadable response.");
            }

            if (!response.ok) {
                throw new Error(result.message || `The email relay returned HTTP ${response.status}.`);
            }

            if (result.success !== true && String(result.success).toLowerCase() !== "true") {
                throw new Error(result.message || "The email relay did not confirm delivery.");
            }

            showFeedback(`Message sent to ${recipient}. Thanks for getting in touch.`);
        } catch (error) {
            const detail = error instanceof Error ? ` ${error.message}` : " An unexpected delivery error occurred.";
            showFeedback(`We couldn't deliver your message.${detail} Use either fallback below.`, true, true);
            emailFallback.hidden = false;
            copyButton.hidden = false;
        } finally {
            submitButton.disabled = false;
            contactForm.removeAttribute("aria-busy");
            submitButton.innerHTML = originalButtonContent;
        }
    });

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(preparedMessage);
            showFeedback("Message copied. Open your email app and paste it into a new message.");
        } catch (error) {
            const detail = error instanceof Error ? ` ${error.message}` : "";
            showFeedback(`Clipboard access failed.${detail} Select and copy the message below.`, true, true);
        }
    });

    const topic = contactForm.elements.topic;
    const topicButtons = contactForm.querySelectorAll("[data-topic-value]");
    topicButtons.forEach((button) => {
        button.addEventListener("click", () => {
            topic.value = button.dataset.topicValue;
            topic.dispatchEvent(new Event("change", { bubbles: true }));
            topicButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        });
    });
    topic.addEventListener("change", () => {
        topicButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.topicValue === topic.value)));
    });

    const messageProgress = document.querySelector("[data-message-progress]");
    const updateMessageCount = () => {
        const length = messageField.value.length;
        const maximum = Number(messageField.maxLength) || 600;
        messageCount.textContent = String(length);
        if (messageProgress) {
            messageProgress.setAttribute("aria-valuenow", String(length));
            messageProgress.querySelector("span").style.width = `${(length / maximum) * 100}%`;
        }
    };
    messageField.addEventListener("input", updateMessageCount);
    updateMessageCount();

    const mascot = document.querySelector(".garage-mascot");
    const mascotQuote = mascot?.querySelector("[data-mascot-quote]");
    if (mascot && mascotQuote) {
        const quotes = [
            "Always up for a car story.",
            "A good drive starts with a good story.",
            "Tell us what belongs in your garage."
        ];
        let quoteIndex = 0;
        const nextQuote = () => {
            quoteIndex = (quoteIndex + 1) % quotes.length;
            mascotQuote.textContent = quotes[quoteIndex];
            mascot.classList.remove("is-revving");
            requestAnimationFrame(() => mascot.classList.add("is-revving"));
        };
        mascot.addEventListener("click", nextQuote);
        mascot.addEventListener("pointerenter", (event) => {
            if (event.pointerType === "mouse") nextQuote();
        });
    }
}

const scrollProgress = document.createElement("div");
scrollProgress.className = "scroll-progress";
scrollProgress.setAttribute("role", "progressbar");
scrollProgress.setAttribute("aria-label", "Page scroll progress");
scrollProgress.setAttribute("aria-valuemin", "0");
scrollProgress.setAttribute("aria-valuemax", "100");
scrollProgress.setAttribute("aria-valuenow", "0");
scrollProgress.innerHTML = "<span></span>";
document.body.append(scrollProgress);

let scrollUpdatePending = false;
const updateScrollProgress = () => {
    if (scrollUpdatePending) return;
    scrollUpdatePending = true;
    requestAnimationFrame(() => {
        const scrollable = document.documentElement.scrollHeight - window.innerHeight;
        const progress = scrollable > 0 ? Math.round((window.scrollY / scrollable) * 100) : 0;
        scrollProgress.querySelector("span").style.width = `${progress}%`;
        scrollProgress.setAttribute("aria-valuenow", String(progress));
        scrollUpdatePending = false;
    });
};
window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress);
updateScrollProgress();

document.querySelectorAll(".site-footer nav").forEach((footerNav) => {
    if (footerNav.querySelector("[data-back-to-top]")) return;
    const button = document.createElement("button");
    button.className = "back-to-top";
    button.type = "button";
    button.dataset.backToTop = "";
    button.textContent = "Back to top ↑";
    button.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
        });
    });
    footerNav.append(button);
});

const modeKey = "beta-mechanic-ambience";
let ambience = "studio";
try {
    ambience = window.localStorage.getItem(modeKey) === "night" ? "night" : "studio";
} catch (error) {
    console.error("Could not read the saved visual mode.", error);
}
document.body.dataset.ambience = ambience;
document.querySelectorAll(".header-showcase .status-dot").forEach((dot) => {
    const toggle = document.createElement("button");
    toggle.className = "status-dot status-mode-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Switch to night track color mode");
    toggle.title = "Studio light";
    toggle.setAttribute("aria-pressed", String(ambience === "night"));
    toggle.addEventListener("click", () => {
        ambience = ambience === "studio" ? "night" : "studio";
        document.body.dataset.ambience = ambience;
        toggle.title = ambience === "night" ? "Night track" : "Studio light";
        toggle.setAttribute("aria-label", `Switch to ${ambience === "night" ? "studio light" : "night track"} color mode`);
        toggle.setAttribute("aria-pressed", String(ambience === "night"));
        try {
            window.localStorage.setItem(modeKey, ambience);
        } catch (error) {
            console.error("Could not save the visual mode.", error);
        }
    });
    dot.replaceWith(toggle);
});

document.querySelectorAll(".tune-console").forEach((consoleElement) => {
    const body = consoleElement.querySelector("[data-tune-body]");
    const status = consoleElement.querySelector("[data-tune-status]");
    const controls = consoleElement.querySelectorAll("[data-tune-control]");
    const fuelButtons = consoleElement.querySelectorAll("[data-fuel-mode]");
    const updateTune = () => {
        const values = {};
        controls.forEach((control) => {
            const value = Number(control.value);
            const unit = control.dataset.tuneControl === "aero" ? "°" : " mm";
            const output = consoleElement.querySelector(`[data-tune-output="${control.dataset.tuneControl}"]`);
            values[control.dataset.tuneControl] = value;
            output.textContent = `${value}${unit}`;
            control.setAttribute("aria-valuetext", `${value}${unit}`);
        });
        const selectedFuel = [...fuelButtons].find((button) => button.getAttribute("aria-pressed") === "true");
        const fuelMode = selectedFuel?.dataset.fuelMode || "pump";
        body.style.setProperty("--tune-ride", `${values.ride}px`);
        body.style.setProperty("--tune-ride-offset", `${((72 - values.ride) * 0.28).toFixed(1)}px`);
        body.style.setProperty("--tune-wing", `${values.aero}deg`);
        body.dataset.fuelMode = fuelMode;
        status.textContent = `${selectedFuel?.textContent || "Pump gas"} · Aero ${values.aero}°`;
    };
    controls.forEach((control) => control.addEventListener("input", updateTune));
    fuelButtons.forEach((button) => button.addEventListener("click", () => {
        fuelButtons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        updateTune();
    }));
    updateTune();
});

document.querySelectorAll("[data-copy-source]").forEach((button) => {
    button.addEventListener("click", async () => {
        const source = document.getElementById(button.dataset.copySource);
        if (!source) return;
        try {
            await navigator.clipboard.writeText(source.innerText);
            button.textContent = "Copied";
            button.dataset.copyError = "false";
        } catch (error) {
            button.textContent = "Copy unavailable";
            button.dataset.copyError = "true";
            console.error("Could not copy the architecture snippet.", error);
        }
        window.setTimeout(() => {
            button.textContent = "Copy file map";
        }, 1800);
    });
});

const revealTargets = document.querySelectorAll("main > section, main .content-wrap > section");
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.08 });
    revealTargets.forEach((section) => {
        section.classList.add("reveal-section");
        revealObserver.observe(section);
    });
}

if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const spotlight = document.createElement("div");
    spotlight.className = "cursor-spotlight";
    spotlight.setAttribute("aria-hidden", "true");
    document.body.append(spotlight);
    window.addEventListener("pointermove", (event) => {
        spotlight.style.transform = `translate3d(${event.clientX - 160}px, ${event.clientY - 160}px, 0)`;
        spotlight.classList.toggle("is-over-interactive", Boolean(event.target.closest("a, button, summary, input, select, textarea")));
    }, { passive: true });

    document.querySelectorAll(".site-header").forEach((header) => {
        header.addEventListener("pointermove", (event) => {
            const bounds = header.getBoundingClientRect();
            const x = ((event.clientX - bounds.left) / bounds.width - 0.5) * 14;
            const y = ((event.clientY - bounds.top) / bounds.height - 0.5) * 14;
            header.style.setProperty("--hero-shift-x", `${x.toFixed(1)}px`);
            header.style.setProperty("--hero-shift-y", `${y.toFixed(1)}px`);
        }, { passive: true });
        header.addEventListener("pointerleave", () => {
            header.style.removeProperty("--hero-shift-x");
            header.style.removeProperty("--hero-shift-y");
        });
    });
}

window.addEventListener("DOMContentLoaded", () => {
    const cars = Array.isArray(window.BETA_CARS) ? window.BETA_CARS : [];
    const photoCount = cars.filter((car) => car.image && car.imageCredit?.sourceUrl).length;
    const facts = [
        `${cars.length} catalog cars to explore`,
        `${photoCount} individually credited car photos`,
        `${window.BETA_RACING_MASTER_COUNT || 0} Racing Master roster records`
    ];
    document.querySelectorAll(".header-meta span").forEach((ticker) => {
        let factIndex = 0;
        ticker.dataset.originalCopy = ticker.textContent.trim();
        ticker.setAttribute("role", "button");
        ticker.setAttribute("tabindex", "0");
        ticker.setAttribute("aria-label", `Reveal garage fact: ${ticker.dataset.originalCopy}`);
        const revealFact = () => {
            ticker.textContent = facts[factIndex % facts.length];
            factIndex += 1;
        };
        ticker.addEventListener("click", revealFact);
        ticker.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            revealFact();
        });
    });
});
