/**
 * FORMATO DELLE MAPPE DEL MONDO (dati puri, nessuna dipendenza da Phaser)
 * ==========================================================================
 *
 * Coordinate: sempre in CASELLE (1 casella = 32 px di mondo = 16 px di grafica), origine in alto a
 * sinistra, x verso destra e y verso il basso. Gli oggetti si posizionano con la casella in alto a
 * sinistra del loro ingombro (`x`, `y`).
 *
 * CITTÀ — src/game/maps/city.ts (`CityMap`)
 *   rows       una stringa per riga, un carattere per casella (tutte lunghe `width`):
 *                "." prato   "=" marciapiede   "#" strada   "z" strisce pedonali
 *                "o" piazza (sampietrini)        ":" vialetto di ghiaia
 *              Il terreno è tutto calpestabile: a bloccare sono edifici e oggetti.
 *   buildings  edifici (ingombro solido w×h). Con `placeId` hanno una porta in cui si entra: la porta
 *              è nell'ultima riga dell'edificio, alla colonna `x + door`, e la casella sotto deve
 *              essere libera. Senza `placeId` sono decorativi.
 *   props      alberi, panchine, lampioni, fontana…: tipi e ingombri in ./props.ts.
 *   spawn      dove compare il giocatore se la partita riprende in città.
 *
 * INTERNI — un file per luogo in src/game/maps/interiors/<placeId>.ts (`InteriorMap`, export default)
 *   rows       "T" sommità del muro (nero, solido)   "W" parete di fondo (solida, decorabile)
 *              "." pavimento   "D" porta d'uscita (una sola, nel muro in basso)
 *   furniture  arredi decorativi (tipi, ingombri e collisioni in ./furniture.ts). `w` allunga gli
 *              arredi a lunghezza variabile (banconi, cordoni, file di sedie, tappeti).
 *   interactables  UNA voce per ogni interagibile del luogo in places.json, con lo stesso `id` e lo
 *              stesso `kind`: "npc" (personaggio, aspetto in `look`) oppure "object" (un arredo).
 *              `reach` è la casella da cui il giocatore interagisce (default: quella sotto);
 *              per un impiegato dietro un bancone è la casella davanti al bancone.
 *
 * AGGIUNGERE UN LUOGO: aggiungerlo in src/content/places.json, creare
 * src/game/maps/interiors/<placeId>.ts (registrato automaticamente) e aggiungere il suo edificio con
 * `placeId` in city.ts. All'avvio `validateWorld` controlla la coerenza e fallisce con un errore
 * chiaro se manca qualcosa.
 */

export interface TilePoint {
  x: number;
  y: number;
}

/* -------------------------------------------------------------------------------------------- */
/* Personaggi                                                                                   */
/* -------------------------------------------------------------------------------------------- */

export type HairStyle = "short" | "messy" | "side" | "long" | "bun" | "ponytail" | "curly" | "bald";

export type Accessory =
  | "glasses"
  | "tie"
  | "beard"
  | "moustache"
  | "apron"
  | "badge"
  | "headset"
  | "cap"
  | "headphones"
  | "handbag"
  | "labcoat"
  | "hoodie"
  | "cardigan"
  | "blazer"
  | "coat";

/** Aspetto di un personaggio. Colori in esadecimale "#rrggbb". */
export interface CharacterLook {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  /** Maglia / giacca. */
  top: string;
  /** Pantaloni o gonna. */
  bottom: string;
  shoes?: string;
  /** Colore secondario (camicia sotto giacca/grembiule, cravatta, cuffie, berretto…). */
  accent?: string;
  accessories?: Accessory[];
}

/* -------------------------------------------------------------------------------------------- */
/* Città                                                                                        */
/* -------------------------------------------------------------------------------------------- */

export type CityGround = "." | "=" | "#" | "z" | "o" | ":";

export type BuildingFeature =
  /** Torretta con orologio al centro del tetto e bandiera italiana. */
  | "clockTower"
  /** Balcone con balaustra sopra la porta. */
  | "balcony"
  /** Lesene in pietra ai lati della porta. */
  | "columns"
  /** Tenda da sole a strisce sopra la vetrina (colori in `awning`). */
  | "awning"
  /** Insegna "T" dei tabacchi, a bandiera accanto alla porta. */
  | "tabacchi"
  /** Croce sanitaria sulla facciata. */
  | "cross"
  /** Vasi di gerani ai davanzali. */
  | "flowers"
  /** Saracinesca da magazzino a destra della porta. */
  | "loadingBay"
  /** Rivestimento in lamiera ondulata. */
  | "cladding"
  /** Manifesti nella vetrina. */
  | "posters"
  /** Panni stesi tra le finestre. */
  | "laundry"
  /** Vetrina al piano terra. */
  | "shopWindow";

export interface BuildingLook {
  /** Colore dell'intonaco. */
  wall: string;
  roof: "tiles" | "flat";
  windows: "shutters" | "plain" | "ribbon";
  door: "wood" | "glass" | "arch";
  doorColor?: string;
  shutterColor?: string;
  /** Colori dell'insegna. */
  signBg?: string;
  signFg?: string;
  awning?: [string, string];
  features?: BuildingFeature[];
}

export interface CityBuilding {
  /** Luogo (id di places.json) in cui si entra dalla porta; assente = edificio decorativo. */
  placeId?: string;
  /** Testo breve dell'insegna sopra la porta. */
  sign?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Colonna della porta relativa a `x` (la porta è nell'ultima riga dell'edificio). */
  door: number;
  look: BuildingLook;
}

export type PropType =
  | "tree"
  | "cypress"
  | "pine"
  | "bench"
  | "lamp"
  | "fountain"
  | "planter"
  | "pottedTree"
  | "car"
  | "scooter"
  | "cafeTable"
  | "bin"
  | "hedge";

export interface CityProp {
  type: PropType;
  x: number;
  y: number;
  /** Variante di colore (auto, vespa…), se il tipo la prevede. */
  variant?: number;
}

export interface CityMap {
  width: number;
  height: number;
  rows: string[];
  buildings: CityBuilding[];
  props: CityProp[];
  spawn: TilePoint;
}

/* -------------------------------------------------------------------------------------------- */
/* Interni                                                                                      */
/* -------------------------------------------------------------------------------------------- */

export type FloorStyle = "marble" | "linoleum" | "wood" | "terracotta" | "carpet" | "parquet";
export type WallStyle = "institutional" | "clinic" | "office" | "shop" | "corporate" | "home";

export type FurnitureType =
  | "counter"
  | "glassCounter"
  | "shopCounter"
  | "desk"
  | "deskComputer"
  | "officeChair"
  | "waitingChairs"
  | "rope"
  | "ticketMachine"
  | "cabinet"
  | "bookcase"
  | "plant"
  | "cooler"
  | "flags"
  | "bed"
  | "table"
  | "sofa"
  | "tv"
  | "rug"
  | "kitchen"
  | "fridge"
  | "photoBooth"
  | "tobaccoShelf"
  | "magazineRack"
  | "boxes"
  | "printer"
  | "coatRack"
  | "window"
  | "noticeBoard"
  | "clock"
  | "poster"
  | "queueDisplay"
  | "whiteboard"
  | "portrait";

export interface Furniture {
  type: FurnitureType;
  x: number;
  y: number;
  /** Larghezza in caselle per gli arredi a lunghezza variabile. */
  w?: number;
  /** Variante grafica (colore, testo del poster…), se il tipo la prevede. */
  variant?: string;
}

interface InteractableBase {
  /** Stesso id dell'interagibile in places.json. */
  id: string;
  x: number;
  y: number;
  /** Casella da cui si interagisce; default: quella subito sotto l'oggetto. */
  reach?: TilePoint;
}

export interface NpcPlacement extends InteractableBase {
  kind: "npc";
  look: CharacterLook;
}

export interface ObjectPlacement extends InteractableBase {
  kind: "object";
  furniture: FurnitureType;
  w?: number;
  variant?: string;
}

export type InteractablePlacement = NpcPlacement | ObjectPlacement;

export interface InteriorMap {
  placeId: string;
  floor: FloorStyle;
  wall: WallStyle;
  rows: string[];
  furniture: Furniture[];
  interactables: InteractablePlacement[];
}
