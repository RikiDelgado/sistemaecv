import {randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
export const validPassword=p=>typeof p==='string'&&p.length>=12&&p.length<=128&&p.trim().length>=12;
export function hashPassword(p){const salt=randomBytes(16).toString('hex');return salt+':'+scryptSync(p,salt,64).toString('hex')}
export function verifyPassword(p,stored){if(typeof p!=='string'||p.length>512||typeof stored!=='string'||! /^[a-f0-9]{32}:[a-f0-9]{128}$/.test(stored))return false;const [salt,hash]=stored.split(':');return timingSafeEqual(scryptSync(p,salt,64),Buffer.from(hash,'hex'))}
