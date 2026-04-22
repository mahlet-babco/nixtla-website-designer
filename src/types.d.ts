declare module "react-syntax-highlighter" {
  import { FC, CSSProperties, HTMLAttributes } from "react";

  interface SyntaxHighlighterProps {
    children: string;
    language?: string;
    style?: Record<string, CSSProperties>;
    customStyle?: CSSProperties;
    codeTagProps?: HTMLAttributes<HTMLElement>;
    wrapLines?: boolean;
    wrapLongLines?: boolean;
    [key: string]: any;
  }

  export const Prism: FC<SyntaxHighlighterProps>;
  export default FC<SyntaxHighlighterProps>;
}

declare module "react-syntax-highlighter/dist/esm/styles/prism" {
  import { CSSProperties } from "react";

  export const oneDark: Record<string, CSSProperties>;
  export const oneLight: Record<string, CSSProperties>;
  export const docco: Record<string, CSSProperties>;
  export const monokaiSublime: Record<string, CSSProperties>;
  export const monokai: Record<string, CSSProperties>;
  export const solarizedDark: Record<string, CSSProperties>;
  export const solarizedLight: Record<string, CSSProperties>;
  export const tomorrow: Record<string, CSSProperties>;
  export const tomorrowNight: Record<string, CSSProperties>;
  export const tomorrowNightBright: Record<string, CSSProperties>;
  export const tomorrowNightBlue: Record<string, CSSProperties>;
  export const tomorrowNightEighties: Record<string, CSSProperties>;
}
