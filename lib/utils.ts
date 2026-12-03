import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function toTitleCase(str: string): string {
  return str
    .replace(/\s*\+\s*/g, ' + ')
    .replace(/(\S)\(/g, '$1 (')
    .toLocaleLowerCase('tr-TR')
    .replace(/(^|[\s(])(\p{L})/gu, (_, prefix: string, letter: string) => prefix + letter.toLocaleUpperCase('tr-TR'))
}
