// Shows the /favoritos/ list one sentence at a time, in random order.
// The list itself is hidden; without JS the page shows it instead.
const INTERVAL_MS = 4000;

const slideshow = document.getElementById("favoritos");
const items = [...document.querySelectorAll("#favoritos-lista li")];

if (slideshow && items.length > 0) {
    const sentence = slideshow.querySelector(".favoritos-frase");
    const button = (action) =>
        slideshow.querySelector(`[data-accion="${action}"]`);
    const playButton = button("pausa");

    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }

    let index = 0;
    let timer = null;

    const show = (step) => {
        index = (index + step + items.length) % items.length;
        sentence.innerHTML = items[index].innerHTML;
    };

    const setPlaying = (playing) => {
        clearInterval(timer);
        timer = playing ? setInterval(() => show(1), INTERVAL_MS) : null;
        // Screen readers announce each sentence only when it's changed by hand.
        sentence.setAttribute("aria-live", playing ? "off" : "polite");
        playButton.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
        playButton.innerHTML = `<i class="fa-solid fa-${playing ? "pause" : "play"}" aria-hidden="true"></i>`;
    };

    // Moving by hand pauses, so the sentence doesn't change while reading it.
    const move = (step) => {
        setPlaying(false);
        show(step);
    };

    button("anterior").addEventListener("click", () => move(-1));
    button("siguiente").addEventListener("click", () => move(1));
    playButton.addEventListener("click", () => setPlaying(timer === null));

    show(0);
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    slideshow.hidden = false;
}
