/**
 * Costanti del mondo Phaser. Nessuna dipendenza da Phaser: importabile anche dai test.
 *
 * Unità: "px" = pixel del mondo. La grafica è disegnata su una griglia di 16 pixel "art"
 * e scalata ×2, quindi una casella (tile) misura 32 px di mondo e un pixel art 2 px di mondo.
 */

/** Lato di una casella in pixel di mondo. */
export const TILE = 32;
/** Pixel di mondo per pixel della grafica. */
export const ART_SCALE = 2;
/** Lato di una casella in pixel della grafica. */
export const ART_TILE = TILE / ART_SCALE;

/** Velocità del giocatore in px/s (normalizzata anche in diagonale). */
export const PLAYER_SPEED = 150;
/** Distanza massima (px) tra i piedi del giocatore e la zona di un bersaglio per interagire. */
export const INTERACT_RANGE = 40;
/** Il movimento al tocco si interrompe se il giocatore resta bloccato più di così (ms). */
export const BLOCKED_STOP_MS = 400;
/** Pausa minima tra due interazioni consecutive (ms). */
export const INTERACT_COOLDOWN_MS = 350;
/** Caselle visibili desiderate sul lato corto dello schermo (lo zoom si sceglie di conseguenza). */
export const TARGET_VISIBLE_TILES = 14;

/** Riquadro di collisione del giocatore (piedi), centrato in orizzontale sul punto dei piedi. */
export const PLAYER_BOX = { w: 18, h: 10 } as const;

/** Chiavi delle scene Phaser. */
export const SCENE_BOOT = "boot";
export const SCENE_CITY = "city";
export const SCENE_INTERIOR = "interior";
