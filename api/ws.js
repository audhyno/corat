import http from 'node:http';
import { waitUntil } from '@vercel/functions';
import { dengar, MENGANGGUR, transaksi } from '../lib/gudang.js';
import { pasangSoket } from '../lib/soket.js';

const server = http.createServer((q, r) => { r.statusCode = 426; r.end('Butuh WebSocket'); });
pasangSoket(server, { transaksi, dengar, tahan: waitUntil, jeda: MENGANGGUR + 1000 });
export default server;
