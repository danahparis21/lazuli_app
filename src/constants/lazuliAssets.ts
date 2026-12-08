import { Image, ImageSourcePropType } from 'react-native';

/**
 * One place for every image path, so if a file lives somewhere else
 * you only have to fix it here.
 *
 * NOTE: you told me the logo is at assets/images/images/orbyte-logo.png
 * (two "images" folders). Your old code used assets/images/orbyte-logo.png.
 * I used the path you gave me; change it here if your folder is different.
 */
export const ORBYTE_LOGO: ImageSourcePropType = require('@/assets/images/images/orbyte-logo.png');
export const LAZULI_FULL: ImageSourcePropType = require('@/assets/images/LAZULI.png');

/* ------------------------------------------------------------------ */
/* Tumbler parts (same pieces as the website's exploded view)          */
/* ------------------------------------------------------------------ */
export type PartDef = {
    key: string;
    source: ImageSourcePropType;
    /** part width as a fraction of the tumbler width */
    relW: number;
    /** how much it overlaps the part above it (fraction of its own height) */
    overlap: number;
    /** label shown beside the part in the exploded view */
    label?: string;
    /**
     * Hidden internals (plug, PCB, mechanism). They are invisible when the
     * tumbler is assembled and sit inside the anchor part.
     */
    anchor?: string;
};

// Top -> bottom, same order as the website's exploded list.
export const TUMBLER_PARTS: PartDef[] = [
    { key: 'cap', source: require('@/assets/images/components/part-cap.png'), relW: 1, overlap: 0, label: 'Handle & lid' },
    { key: 'plug', source: require('@/assets/images/components/part-plug.png'), relW: 0.86, overlap: 0, anchor: 'seal' },
    { key: 'seal', source: require('@/assets/images/components/part-seal.png'), relW: 0.96, overlap: 0, label: 'Sealing ring' },
    { key: 'body', source: require('@/assets/images/components/part-body.png'), relW: 1, overlap: 0, label: 'Insulated body' },
    { key: 'display', source: require('@/assets/images/components/part-display.png'), relW: 1, overlap: 0, label: 'Smart display' },
    { key: 'pcb', source: require('@/assets/images/components/part-pcb.png'), relW: 0.84, overlap: 0, label: 'Sensors', anchor: 'display' },
    { key: 'mech', source: require('@/assets/images/components/part-mech.png'), relW: 0.84, overlap: 0, anchor: 'display' },
    { key: 'base', source: require('@/assets/images/components/part-base.png'), relW: 1, overlap: 0, label: 'Base layer' },
    { key: 'disc', source: require('@/assets/images/components/part-disc.png'), relW: 0.96, overlap: 0 },
];

const aspectCache = new Map<string, number>();
/** height / width of a local image (falls back to a slender guess). */
export function aspectOf(source: ImageSourcePropType, key: string) {
    const hit = aspectCache.get(key);
    if (hit) return hit;
    const meta = Image.resolveAssetSource(source as number);
    const a = meta && meta.width && meta.height ? meta.height / meta.width : 0.4;
    aspectCache.set(key, a);
    return a;
}