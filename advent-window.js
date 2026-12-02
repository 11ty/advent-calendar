// Wraps <advent-door> elements: fills unlocked doors from a JSON `src`, keeps confetti for today's door and scrolls it into view.
export class AdventWindow extends HTMLElement {
	static tagName = "advent-window";

	static define(tag = this.tagName) {
		if(!customElements.get(tag)) {
			customElements.define(tag, this);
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
			door.style.setProperty("--card-image", `url("${new URL(entry.image, base)}")`);
		}
		if(entry.imagePosition) {
			door.style.setProperty("--card-image-position", entry.imagePosition);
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
