import { illustration } from './illustration.js';

export const audienceIcons = {
  Everyone: illustration(`
    <g class="icon-motion crowd-person">
      <path d="M1.5 23a7 7 0 0 1 14 0Z" fill="#71b6aa"/>
      <circle cx="8.5" cy="11" r="4.3" fill="#d59669"/>
    </g>
    <g class="icon-motion crowd-person crowd-right">
      <path d="M24.5 23a7 7 0 0 1 14 0Z" fill="#ee846f"/>
      <circle cx="31.5" cy="11" r="4.3" fill="#f4c4a1"/>
    </g>
    <g class="icon-motion crowd-person crowd-center">
      <path d="M11.5 26a8.5 8.5 0 0 1 17 0Z" fill="#ffbe57"/>
      <circle cx="20" cy="13" r="5" fill="#ad7354"/>
    </g>`),
  Men: illustration(`
    <g class="icon-motion moustache">
      <path d="M20 12c-3-5-7-3-10 1-3 4-6 3-8 0 1 8 11 12 18 3 7 9 17 5 18-3-2 3-5 4-8 0-3-4-7-6-10-1Z" fill="#594237"/>
      <path d="M7 18c4 1 6-2 8-4m10 0c2 2 4 5 8 4" stroke="#b99578" stroke-width="1.2"/>
    </g>`),
  Women: illustration(`
    <g class="icon-motion ponytail">
      <path d="M24 8c3-5 9-4 9 3 0 4-1 7 3 9-8 2-10-4-10-9Z" fill="#774a35"/>
      <path d="M29 10q0 6 2 8" stroke="#bf8865" stroke-width="1.2"/>
    </g>
    <path d="M11 26c1-5 7-7 10-6 4 0 7 3 8 6Z" fill="#69b7ac"/>
    <path d="M17 18v4q2 3 5 0v-5" fill="#e7ae83"/>
    <path d="M10 11q0-7 8-7t7 8c0 5-3 9-8 9-4 0-7-4-7-10Z" fill="#f1bf99"/>
    <path d="M10 13C7 5 13 1 19 2c6 0 9 5 7 11l-3 1-2-6c-3 3-7 4-11 5Z" fill="#774a35"/>
    <path d="m25 7 2-1" stroke="#e97863" stroke-width="3"/>
    <path d="M13 14h.1m4-.5h.1" stroke-width="1.8"/>
    <path d="M14 17q1.5 1 3-.3" stroke-width="1"/>`),
  Kids: illustration(`
    <path d="m20 14-6.5 10h13Z" fill="#538bc0"/>
    <path d="M12 24h16l1.5 2h-19Z" fill="#59616b"/>
    <g class="icon-motion seesaw-plank">
      <rect x="2" y="11" width="36" height="3.5" rx=".7" fill="#ffc359"/>
      <path d="M5 11V9h5v2m20 0V9h5v2" fill="#f06f5a"/>
      <path d="M12 10.7V7.5m16 3.2V7.5"/>
    </g>
    <circle cx="20" cy="14" r="2.5" fill="#538bc0"/>
    <circle cx="20" cy="14" r="1" fill="white" stroke="none"/>`),
  Unisex: illustration(`
    <g class="icon-motion back-sneaker">
      <path d="M15 6q3 3 6 2l3-4 4 6 7 2q3 1 2 4H14Z" fill="#c6ff00"/>
      <path d="M14 14q13 1 23-1v4H14Z" fill="#eee3ff"/>
      <path d="m23 9 3-2m-1 5 3-2"/>
    </g>
    <g class="icon-motion front-sneaker">
      <path d="M4 15q3 3 6 2l3-4 4 6 7 2q3 1 2 4H3Z" fill="#a020ff"/>
      <path d="M3 23q13 1 23-1v4H3Z" fill="#eee3ff"/>
      <path d="m12 18 3-2m-1 5 3-2" stroke="#fff5ff"/>
    </g>`)
};
