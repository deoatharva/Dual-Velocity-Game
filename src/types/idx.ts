/** Array type whose numeric index access is not widened to `| undefined`. */
export type Idx<T> = T[] & Record<number, T>;
