/* setTimeout's handle differs per host (number in browsers, Timeout in node),
   so it is derived from the function rather than hard-coding a NodeJS type that
   this browser-side package does not otherwise depend on. */
type Timer = ReturnType<typeof setTimeout>

export const debounce = <A extends any[]>(
  func: (...args: A) => void,
  timeout: number = 300,
) => {
  let timer: Timer | undefined
  return (...args: A) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      func(...args)
    }, timeout)
  }
}

export const stall = <A extends any[]>(
  func: (...args: A) => void,
  timeout: number = 300,
) => {
  let timer: Timer | undefined
  return (...args: A) => {
    if (!timer) {
      func(...args)
    }
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
    }, timeout)
  }
}
