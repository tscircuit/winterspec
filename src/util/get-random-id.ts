const alphabet = "zyxwvutsrqponmlkjihgfedcba"
export const getRandomId = (length: number): string => {
  if (!Number.isFinite(length) || length <= 0) {
    return ""
  }

  let str = ""
  let num = Math.floor(length)
  while (num-- > 0) str += alphabet[(Math.random() * alphabet.length) | 0]
  return str
}
