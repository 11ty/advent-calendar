import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AdventDoor } from "../advent-door.js";

const now = AdventDoor.now;

beforeEach(() => {
	AdventDoor.now = () => new Date("2026-12-02T12:00-06:00");
	localStorage.clear();
});

afterEach(() => {
	AdventDoor.now = now;
	document.body.innerHTML = "";
});

function mount(attrs) {
	document.body.insertAdjacentHTML("beforeend", `<advent-door ${attrs}></advent-door>`);
	return document.body.lastElementChild;
}

test("renders the day number", () => {
	let door = mount(`day="2" unlock="2026-12-02T00:00-06:00"`);
	expect(door.shadowRoot.querySelector("[part=number]").textContent).toBe("2");
});

test("a future door is locked and won't open", async () => {
	let door = mount(`day="3" unlock="2026-12-03T00:00-06:00"`);
	let onLocked = vi.fn();
	door.addEventListener("advent-door-locked", onLocked);
	expect(door.locked).toBe(true);
	expect(door.hasAttribute("data-locked")).toBe(true);
	expect(await door.toggle(true)).toBe(false);
	expect(door.open).toBe(false);
	expect(onLocked).toHaveBeenCalledOnce();
});

test("an unlocked door opens and remembers it", async () => {
	let door = mount(`day="2" unlock="2026-12-02T00:00-06:00"`);
	expect(await door.toggle(true)).toBe(true);
	expect(door.open).toBe(true);
	expect(localStorage.getItem("advent-door:2026-12-02T00:00-06:00")).toBe("1");
});

test("a remembered door starts open", () => {
	localStorage.setItem("advent-door:2026-12-01T00:00-06:00", "1");
	let door = mount(`day="1" unlock="2026-12-01T00:00-06:00"`);
	expect(door.open).toBe(true);
});

test(`persist="off" doesn't save`, async () => {
	let door = mount(`day="2" unlock="2026-12-02T00:00-06:00" persist="off"`);
	await door.toggle(true);
	expect(localStorage.length).toBe(0);
});

test(`container persist="off" opts every door out`, async () => {
	document.body.insertAdjacentHTML("beforeend", `<advent-container persist="off"><advent-door day="2" unlock="2026-12-02T00:00-06:00"></advent-door></advent-container>`);
	let door = document.body.querySelector("advent-door");
	await door.toggle(true);
	expect(localStorage.length).toBe(0);
});

test(`a door's own persist overrides the container`, async () => {
	document.body.insertAdjacentHTML("beforeend", `<advent-container persist="off"><advent-door day="2" unlock="2026-12-02T00:00-06:00" persist="mine"></advent-door></advent-container>`);
	let door = document.body.querySelector("advent-door");
	await door.toggle(true);
	expect(localStorage.getItem("advent-door:mine")).toBe("1");
});
