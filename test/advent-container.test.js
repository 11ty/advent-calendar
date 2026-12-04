import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AdventDoor } from "../advent-door.js";
import "../advent-container.js";

const now = AdventDoor.now;
const content = {
	doors: [
		{ day: 1, brand: "build-awesome", html: "<h2>One</h2>", confetti: "<span>*</span>" },
		{ day: 2, html: "<h2>Two</h2>" },
		{ day: 3, brand: "web-awesome", html: "<h2>Three</h2>" },
	],
};

beforeEach(() => {
	AdventDoor.now = () => new Date("2026-12-02T12:00-06:00");
	vi.stubGlobal("fetch", vi.fn(async () => Response.json(content)));
});

afterEach(() => {
	AdventDoor.now = now;
	vi.unstubAllGlobals();
	document.body.innerHTML = "";
});

async function mount(extra = "") {
	let doors = [1, 2, 3].map(d => `<advent-door day="${d}" unlock="2026-12-0${d}T00:00-06:00" persist="off"></advent-door>`).join("");
	document.body.innerHTML = `<advent-container src="/content.json">${extra}<div data-heading><p>Title</p><button type="button" data-today>Open Today</button></div>${doors}</advent-container>`;
	let scroll = document.querySelector("advent-container");
	await vi.waitFor(() => expect(scroll.querySelector(`advent-door[day="2"]`).hasAttribute("data-loaded")).toBe(true));
	return scroll;
}

const door = (scroll, day) => scroll.querySelector(`advent-door[day="${day}"]`);

test("fills unlocked doors only", async () => {
	let scroll = await mount();
	expect(door(scroll, 1).querySelector("h2").textContent).toBe("One");
	expect(door(scroll, 2).querySelector("h2").textContent).toBe("Two");
	expect(door(scroll, 3).querySelector("h2")).toBeNull();
	expect(door(scroll, 3).hasAttribute("data-loaded")).toBe(false);
});

test("shows the brand on locked doors", async () => {
	let scroll = await mount();
	let brand = door(scroll, 3).querySelector(":scope > [data-brand]");
	expect(brand.slot).toBe("front");
	expect(brand.getAttribute("name")).toBe("web-awesome");
});

test("doors with confetti content throw confetti", async () => {
	let scroll = await mount();
	expect(door(scroll, 1).hasAttribute("confetti")).toBe(true);
	expect(door(scroll, 1).querySelector(":scope > [slot=confetti]").innerHTML).toBe("<span>*</span>");
	expect(door(scroll, 2).hasAttribute("confetti")).toBe(false);
});

test("moves the heading before today's door", async () => {
	let scroll = await mount();
	expect(scroll.querySelector("[data-heading]").nextElementSibling).toBe(door(scroll, 2));
});

test("a slotted icon replaces the matching <wa-icon>", async () => {
	let scroll = await mount(`<svg slot="build-awesome" viewBox="0 0 1 1"><path d="M0 0h1v1z"/></svg>`);
	let brand = door(scroll, 1).querySelector(":scope > [data-brand]");
	expect(brand.localName).toBe("svg");
	expect(brand.getAttribute("data-icon")).toBe("build-awesome");
	expect(brand.getAttribute("aria-hidden")).toBe("true");
});

test("Open Today opens today's door", async () => {
	let scroll = await mount();
	scroll.querySelector("[data-today]").click();
	await vi.waitFor(() => expect(door(scroll, 2).open).toBe(true), { timeout: 3000 });
	expect(door(scroll, 1).open).toBe(false);
});

test("builds doors from the API when entries carry a date", async () => {
	vi.stubGlobal("fetch", vi.fn(async () => Response.json({
		doors: [
			{ day: 1, unlock: "2026-12-01T00:00-06:00", html: "<h2>One</h2>" },
			{ day: 2, unlock: "2026-12-02T00:00-06:00", html: "<h2>Two</h2>" },
			{ day: 3, unlock: "2026-12-03T00:00-06:00", html: "<h2>Three</h2>" },
		],
	})));
	document.body.innerHTML = `<advent-container src="/content.json"><div data-heading><p>Title</p></div></advent-container>`;
	let scroll = document.querySelector("advent-container");
	await vi.waitFor(() => expect(scroll.querySelectorAll("advent-door").length).toBe(3));
	// Day 3 is in the future (now is the 2nd): locked, dated, and its content is withheld.
	expect(door(scroll, 3).getAttribute("unlock")).toBe("2026-12-03T00:00-06:00");
	expect(door(scroll, 3).locked).toBe(true);
	expect(door(scroll, 3).querySelector("h2")).toBeNull();
	// Today is the last unlocked door, never the newest entry.
	expect(scroll.today).toBe(door(scroll, 2));
	expect(door(scroll, 2).querySelector("h2").textContent).toBe("Two");
});
