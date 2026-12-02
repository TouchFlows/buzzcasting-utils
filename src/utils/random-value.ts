/**
 * Get a random item from an array
 * @param array the array to pick from
 * @returns a random item from `array`
 */
export function randomValue(array: string | any[]): number {
	return array[Math.floor(Math.random() * array.length)]
}
