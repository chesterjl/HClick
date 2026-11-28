// client/src/utils/cn.ts

// Tiny class-name joiner (avoids adding clsx for one function)
export const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');
