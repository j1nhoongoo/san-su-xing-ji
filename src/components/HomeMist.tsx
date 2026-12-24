import { useId } from 'react';

// Shape each wisp independently. Even the broken wisps taper before the viewBox edge.
const silhouettes = {
  ridge: {
    blur: 2.6,
    path: 'M9 41 C57 36 72 28 119 30 C168 33 205 22 245 20 C280 18 310 21 348 14 C311 27 283 24 248 28 C194 35 158 42 118 38 C82 35 47 44 9 41Z',
  },
  curl: {
    blur: 2.9,
    path: 'M24 53 C51 49 78 50 101 39 C126 26 131 10 159 12 C186 14 198 31 227 31 C247 31 261 28 277 20 C266 39 231 47 203 41 C177 35 164 27 145 40 C109 64 66 57 24 53Z',
  },
  slope: {
    blur: 2.7,
    path: 'M9 46 C42 39 60 24 94 23 C125 22 136 35 167 28 C198 21 218 20 247 24 C274 28 302 20 349 12 C306 30 280 40 246 39 C213 36 199 42 170 47 C138 53 126 45 95 45 C64 44 40 52 9 46Z',
  },
  broken: {
    blur: 2.3,
    path: 'M12 46 C37 37 67 22 100 29 C122 33 145 28 166 22 C145 37 124 44 100 38 C69 32 43 45 12 46Z M165 45 C196 42 212 28 235 26 C263 23 278 29 303 18 C285 37 267 33 242 36 C217 38 193 52 165 45Z M291 12 C313 8 330 14 350 7 C330 20 310 15 291 12Z',
  },
  title: {
    blur: 1.7,
    path: 'M10 47 C38 50 66 39 93 36 C128 31 144 38 176 33 C209 27 229 16 260 19 C293 23 319 21 348 12 C318 30 294 30 260 27 C230 25 210 36 181 41 C148 47 128 38 96 43 C70 47 39 54 10 47Z',
  },
} as const;

interface Props {
  className: string;
  shape: keyof typeof silhouettes;
}

export default function HomeMist({ className, shape }: Props) {
  const { blur, path } = silhouettes[shape];
  const id = useId();
  const fade = `${id}-mist-fade`;
  const feather = `${id}-mist-feather`;

  return (
    <span className={`home__mist-wisp ${className}`} aria-hidden="true">
      <svg viewBox="0 0 360 64" focusable="false">
        <defs>
          <linearGradient id={fade}>
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset="20%" stopColor="currentColor" stopOpacity=".79" />
            <stop offset="43%" stopColor="currentColor" stopOpacity=".94" />
            <stop offset="70%" stopColor="currentColor" stopOpacity=".64" />
            <stop offset="89%" stopColor="currentColor" stopOpacity=".34" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
          <filter id={feather} filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="64">
            <feGaussianBlur stdDeviation={blur} />
          </filter>
        </defs>
        <path d={path} fill={`url(#${fade})`} filter={`url(#${feather})`} />
      </svg>
    </span>
  );
}
