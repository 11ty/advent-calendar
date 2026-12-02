// Card styles for content loaded after JavaScript; layout needed before it lives in advent-window.css.
const css = `
advent-window>advent-door{--advent-door-back:light-dark(#eadcc6,#6b5843)}
advent-window>advent-door{--advent-window-accent:#146ebe;--advent-window-link:light-dark(var(--advent-window-accent),#7fb6ff)}
advent-window>advent-door::part(contents){padding:1em 2.6em 1em 1.4em;background:var(--advent-window-card,light-dark(#fff,#1c2027));color:var(--advent-window-ink,light-dark(#16181d,#eceff3))}
advent-window>advent-door:has(.cta)::part(contents){padding-block-end:4.4em}
advent-window>advent-door h2{font-family:var(--advent-door-font,inherit);font-size:1.25em;line-height:1.2;font-weight:700;letter-spacing:normal;margin:.2em 0 .4em;padding:0;border:0}
advent-window>advent-door p{margin:0 0 .6em;font-size:.95em}
advent-window>advent-door small{color:var(--advent-window-muted,light-dark(#555c66,#a9b0ba));font-weight:600;font-size:.75em;text-transform:uppercase;letter-spacing:.08em}
advent-window>advent-door .cta{position:absolute;inset-block-end:1em;inset-inline:1.4em 1em;display:flex;align-items:center;gap:1em}
advent-window>advent-door .cta a{display:flex;align-items:center;gap:.35em;font-family:var(--advent-door-font,inherit);font-weight:700;font-size:.85em;color:var(--advent-window-link)}
advent-window>advent-door .cta a:last-child{margin-inline-start:auto;gap:.4em;padding:.5em 1em;border-radius:.4em;font-size:1em;background:var(--advent-window-accent);color:#fff;text-decoration:none}
advent-window>advent-door .cta a:last-child::after{content:"→"}
advent-window>advent-door .cta a:last-child:hover{background:color-mix(in srgb,var(--advent-window-accent) 80%,#000)}
advent-window>advent-door .cta a:focus-visible{outline:3px solid var(--advent-door-focus,#ffc94a);outline-offset:2px}
/* Button color follows the brand in the card's subhead, darkened for 4.5:1 contrast with white text; links use the brand color itself on dark cards. */
advent-window>advent-door:has(> small wa-icon[name=build-awesome]){--advent-window-accent:#00805a;--advent-window-link:light-dark(#00805a,#00a776)}
advent-window>advent-door:has(> small wa-icon[name=font-awesome]){--advent-window-accent:#2f6fc4;--advent-window-link:light-dark(#2f6fc4,#548cd8)}
advent-window>advent-door:has(> small wa-icon[name=web-awesome]){--advent-window-accent:#c9471f;--advent-window-link:light-dark(#c9471f,#f36945)}
advent-window .brand{white-space:nowrap}
advent-window wa-icon[family=brands][name=build-awesome]{color:#00a776}
advent-window wa-icon[family=brands][name=font-awesome]{color:#548cd8}
advent-window wa-icon[family=brands][name=web-awesome]{color:#f36945}
`;

// Wraps <advent-door> elements: fills unlocked doors from a JSON `src`, keeps confetti for today's door and scrolls it into view.
export class AdventWindow extends HTMLElement {
	static tagName = "advent-window";

	static define(tag = this.tagName) {
		if(!customElements.get(tag)) {
			customElements.define(tag, this);
			// Light DOM content, so the sheet goes on the document.
			let sheet = new CSSStyleSheet();
			sheet.replaceSync(css);
			document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
		}
	}

	#timer;

	get doors() {
		return [...this.querySelectorAll(":scope > advent-door")];
	}

	// The latest unlocked door.
	get today() {
		return this.doors.findLast(door => !door.locked);
	}

	async connectedCallback() {
		await customElements.whenDefined("advent-door");
		this.#reveal();
		await this.load();
	}

	disconnectedCallback() {
		clearTimeout(this.#timer);
	}

	async load() {
		clearTimeout(this.#timer);
		let src = this.getAttribute("src");
		if(src) {
			let url = new URL(src, document.baseURI);
			let res = await fetch(url, { cache: "no-store" });
			if(!res.ok) {
				throw new Error(`Advent content failed to load (${res.status}): ${url}`);
			}
			let { doors = [] } = await res.json();
			for(let entry of doors) {
				this.#fill(entry, url);
			}
		}
		this.#confetti();
		// Fetch again when the next door unlocks.
		let next = this.doors.find(door => door.locked);
		if(next) {
			this.#timer = setTimeout(() => this.load(), Math.min(next.unlockDate - Date.now() + 1000, 2 ** 31 - 1));
		}
	}

	// Locked doors are skipped so their content never reaches the DOM.
	#fill(entry, base) {
		let door = this.querySelector(`:scope > advent-door[day="${entry.day}"]`);
		if(!door || door.locked || door.hasAttribute("data-loaded")) {
			return;
		}
		for(let [name, value] of Object.entries(entry.attributes || {})) {
			door.setAttribute(name, value);
		}
		// Image paths resolve against the JSON's URL so they can be hosted alongside it.
		if(entry.image) {
			door.style.setProperty("--advent-door-image", `url("${new URL(entry.image, base)}")`);
		}
		if(entry.imagePosition) {
			door.style.setProperty("--advent-door-image-position", entry.imagePosition);
		}
		door.append(document.createRange().createContextualFragment(entry.html || ""));
		if(entry.confetti) {
			door.insertAdjacentHTML("beforeend", `<div slot="confetti">${entry.confetti}</div>`);
		}
		door.setAttribute("data-loaded", "");
	}

	#confetti() {
		let today = this.today;
		for(let door of this.doors) {
			if(door !== today) {
				door.removeAttribute("confetti");
			} else if(!door.hasAttribute("confetti")) {
				door.setAttribute("confetti", "");
			}
		}
	}

	// Only scroll when today's door is cut off, so the row doesn't jump after load.
	#reveal() {
		let door = this.today;
		if(!door) {
			return;
		}
		let view = this.getBoundingClientRect();
		let rect = door.getBoundingClientRect();
		if(rect.left < view.left || rect.right > view.right) {
			this.scrollLeft += rect.left + rect.width / 2 - (view.left + view.width / 2);
		}
	}
}

AdventWindow.define();
