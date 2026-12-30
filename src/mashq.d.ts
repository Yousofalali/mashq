export type Rule = 'seen' | 'heh' | 'tall' | 'bowl' | 'end' | 'article' | 'any';
export interface Joint { at: number; rank: number; rule: Rule }
export interface Handle { update(): void; undo(): void }
export type Target = string | Element | Iterable<Element>;
/** Every place in a word where it may be stretched, the best one first. */
export function joints(word: string): Joint[];
/** The best place to stretch a word, or -1. */
export function joint(word: string): number;
/** A text without any stretching and without invisible joiners. */
export function clean(text: string): string;
/** One line filled with tatweels to a width, for a canvas, a terminal, a label printer. */
export function fill(line: string, width: number, measure?: (text: string) => number): string;
/** Sets paragraphs to the full measure with strokes and spaces together. */
export function justify(target: Target, options?: { share?: number; longest?: number; most?: number }): Handle;
/** Sets headlines as large as their column allows; every line reaches both edges. */
export function fit(target: Target, options?: { lines?: number | ((width: number) => number); max?: number; min?: number; gap?: number; full?: boolean }): Handle;
/** Everything on the page that asks for it: data-kashida and data-kashida="fit". */
export function auto(root?: ParentNode): void;
