/**
 * Konstanta gerak bersama.
 *
 * Kurva bezier HARUS berupa tuple 4-angka, bukan number[] — Framer Motion
 * menolak array biasa di level tipe. Menaruhnya di satu tempat sekaligus
 * menjaga semua animasi memakai kurva yang sama.
 */
export const EASE_RITUAL: [number, number, number, number] = [0.16, 1, 0.3, 1]
export const EASE_SNAP: [number, number, number, number] = [0.65, 0, 0.35, 1]
