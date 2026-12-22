import http from 'node:http';
import { dengar, transaksi } from '../lib/gudang.js';
import { pasangSoket } from '../lib/soket.js';

const server = http.createServer((q, r) => { r.statusCode = 426; r.end('Butuh WebSocket'); });
pasangSoket(server, { transaksi, dengar });
export default server;
