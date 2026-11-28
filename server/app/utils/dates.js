// server/app/utils/dates.js

const OFFSET = 8 * 60 * 60 * 1000; // Asia/Manila = UTC+8, no DST
const DAY = 24 * 60 * 60 * 1000;
const TIMEZONE = 'Asia/Manila';

const startOfDay = (d = new Date()) => {
  const local = new Date(d.getTime() + OFFSET);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - OFFSET);
};

const startOfMonth = (d = new Date()) => {
  const local = new Date(d.getTime() + OFFSET);
  local.setUTCDate(1);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - OFFSET);
};

module.exports = { DAY, TIMEZONE, startOfDay, startOfMonth };
