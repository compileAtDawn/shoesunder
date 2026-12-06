import { illustration } from './illustration.js';

export const categoryIcons = {
  all: illustration(`
    <path d="m5 12 20-4 10 4-21 5Z" fill="#6b4c36"/>
    <path d="m5 12 9 5v9l-9-5Z" fill="#d29356"/>
    <path d="m14 17 21-5v9l-21 5Z" fill="#efbd7e"/>
    <path d="m21 18 8-2v3l-8 2Z" fill="#fffaea" stroke-width="1"/>
    <g class="icon-motion box-lid">
      <path d="m3 10 22-5 12 4-23 6Z" fill="#fbd8a1"/>
      <path d="m3 10 11 5 23-6v3l-23 6-11-5Z" fill="#e2a566"/>
    </g>`),
  Sneakers: illustration(`
    <g class="icon-motion high-top">
      <path d="m6 7 9-2 3 8 8 4 7 1q3 1 3 5H4l1-9Z" fill="#e88167"/>
      <path d="m6 7 9-2 1 3-10 3Z" fill="#fff4d8"/>
      <circle cx="10" cy="15" r="2.6" fill="#fff4d8"/>
      <path d="m16 11 3-1m-1 4 3-1m0 4 3-1"/>
      <path d="M4 21q17 2 32-1v4q-16 3-32 0Z" fill="#fff4d8"/>
    </g>`),
  Running: illustration(`
    <path d="M2 12h5m-6 5h4" stroke="#538bc0"/>
    <g class="icon-motion racing-shoe">
      <path d="m8 12 5 2 5-6 5 6 8 2 3 2-3 4H6Z" fill="#80c9b6"/>
      <path d="m6 20 10-1q8 3 18-1-2 7-17 6L5 23Z" fill="#fff4d8"/>
      <path d="m13 17 7-4-2 4 6-2" stroke="#21656c"/>
    </g>`),
  Everyday: illustration(`
    <g class="icon-motion penny-loafer">
      <path d="m4 13 6 2 7-1 3-4 5 5 7 2q4 1 4 5H4Z" fill="#9d5b54"/>
      <path d="m15 14 6-3 3 4-6 3Z" fill="#cb8371"/>
      <path d="m18 15 3-1"/>
      <path d="M4 21q18 2 32-1v3q-7 3-22 1l-2-1-1 2H4Z" fill="#594237"/>
    </g>`),
  Slides: illustration(`
    <path d="M3 24h7m2 0h2" stroke="#ae9575"/>
    <g class="icon-motion pool-slide">
      <path d="M4 19q2-2 10-1l12-2 8 1q4 1 2 4-13 5-32 2Z" fill="#ffc359"/>
      <path d="M16 18q0-9 7-11 6 0 8 9l-7 2q-1-5-4-5l-1 5Z" fill="#68b4c0"/>
      <path d="M23 8q4 2 5 7" stroke="#fff3d4" stroke-width="2"/>
    </g>`),
  Outdoor: illustration(`
    <path d="m24 26 4-6 5-3 5 9Z" fill="#a0af9f"/>
    <g class="icon-motion trail-hiker">
      <path d="m4 10 8-2 2 4 5-3 5 6 5 1 2 4-8 2H3Z" fill="#9dba85"/>
      <path d="m4 10 8-2 1 3-9 3Z" fill="#596d50"/>
      <path d="m15 13 5-2m-3 5 5-2" stroke="#755335"/>
      <path d="M3 20h13l15-3v4l-5 2-2-1-3 2-2-1-4 2H4Z" fill="#675d4c"/>
    </g>`),
  Boots: illustration(`
    <g class="icon-motion work-boot">
      <path d="M6 4h13l-1 9 5 3 8 1q4 1 4 5H5Z" fill="#dfab5b"/>
      <path d="M6 4h13v4H6Z" fill="#76533a"/>
      <path d="M14 10h5m-5 3h5m-3 3h5"/>
      <path d="M5 21h30v3H21l-2-1-4 1-1-1h-2v2H5Z" fill="#4b413a"/>
    </g>`),
  Crocs: illustration(`
    <path d="M4 15q3 2 8 1l7-7q6-1 14 5 4 2 4 7-19 5-32 1Z" fill="#b4a4d8"/>
    <path d="M5 21q16 2 32-2v3q-18 5-32 2Z" fill="#e0d6ef"/>
    <g fill="#65517d" stroke="none">
      <ellipse cx="22" cy="13" rx="1.4" ry="1"/><ellipse cx="27" cy="14" rx="1.4" ry="1"/>
      <ellipse cx="20" cy="16" rx="1.4" ry="1"/><ellipse cx="25" cy="17" rx="1.4" ry="1"/>
    </g>
    <path class="icon-motion clog-strap" d="M16 15Q9 14 5 9l-1 2q4 7 12 7Z" fill="#8b77b3"/>
    <circle cx="16" cy="16" r="1.7" fill="#fff3d4"/>`)
};
