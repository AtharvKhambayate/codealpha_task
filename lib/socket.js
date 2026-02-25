// Singleton socket.io client  – only connect once in the browser
import { io } from 'socket.io-client';

let socket;

if (typeof window !== 'undefined') {
    socket = io({
        autoConnect: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
    });
} else {
    // SSR stub
    socket = { emit: () => { }, on: () => { }, off: () => { } };
}

export default socket;
