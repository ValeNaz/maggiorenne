import { describe, expect, it } from "vitest";
import {
  isActivatableTarget,
  isTypingTarget,
  type KeyEventLike,
  shouldInteractOnKey,
} from "../../src/game/logic/keys";

function el(tagName: string, extra: Record<string, unknown> = {}) {
  return { tagName, getAttribute: () => null, ...extra };
}

function key(key: string, overrides: Partial<KeyEventLike> = {}): KeyEventLike {
  return {
    key,
    repeat: false,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    defaultPrevented: false,
    target: el("BODY"),
    timeStamp: 1000,
    ...overrides,
  };
}

describe("target DOM", () => {
  it("riconosce campi di testo e pulsanti", () => {
    expect(isTypingTarget(el("INPUT"))).toBe(true);
    expect(isTypingTarget(el("DIV", { isContentEditable: true }))).toBe(true);
    expect(isTypingTarget(el("BUTTON"))).toBe(false);
    expect(isActivatableTarget(el("BUTTON"))).toBe(true);
    expect(isActivatableTarget(el("A"))).toBe(true);
    expect(isActivatableTarget({ tagName: "DIV", getAttribute: () => "button" })).toBe(true);
    expect(isActivatableTarget(el("CANVAS"))).toBe(false);
    expect(isActivatableTarget(null)).toBe(false);
  });
});

describe("shouldInteractOnKey", () => {
  it("accetta E, Spazio e Invio sul gioco", () => {
    for (const k of ["e", "E", " ", "Enter"]) expect(shouldInteractOnKey(key(k), 0)).toBe(true);
    expect(shouldInteractOnKey(key("x"), 0)).toBe(false);
  });

  it("ignora ripetizioni, modificatori ed eventi già gestiti dalla UI", () => {
    expect(shouldInteractOnKey(key("e", { repeat: true }), 0)).toBe(false);
    expect(shouldInteractOnKey(key("e", { ctrlKey: true }), 0)).toBe(false);
    expect(shouldInteractOnKey(key("Enter", { defaultPrevented: true }), 0)).toBe(false);
  });

  it("ignora i tasti premuti prima che il mondo tornasse attivo", () => {
    expect(shouldInteractOnKey(key("Enter", { timeStamp: 500 }), 800)).toBe(false);
    expect(shouldInteractOnKey(key("Enter", { timeStamp: 900 }), 800)).toBe(true);
  });

  it("non ruba Spazio/Invio ai pulsanti né E ai campi di testo", () => {
    expect(shouldInteractOnKey(key(" ", { target: el("BUTTON") }), 0)).toBe(false);
    expect(shouldInteractOnKey(key("Enter", { target: el("A") }), 0)).toBe(false);
    expect(shouldInteractOnKey(key("e", { target: el("BUTTON") }), 0)).toBe(true);
    expect(shouldInteractOnKey(key("e", { target: el("INPUT") }), 0)).toBe(false);
  });
});
