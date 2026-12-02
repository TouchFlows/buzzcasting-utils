/**
 * Turns an old-fashioned css hex color value into a rgb color value.
 *
 * If you specify an alpha value, you'll get a rgba() value instead.
 *
 * @param hex The hex value to convert. ('123456', '#123456', '123', '#123')
 * @param a An alpha value to apply. (optional) ('0.5', '0.25')
 * @returns An rgb or rgba value. ('rgb(11, 22, 33)', 'rgba(11, 22, 33, 0.5)')
 */
declare const hexToRgba: (hex: string, a?: string) => string;
export default hexToRgba;
