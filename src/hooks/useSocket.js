import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL;

/**
 * useSocket
 * Connects to the Socket.io server and registers event listeners.
 * Automatically disconnects on component unmount.
 *
 * @param {Object} handlers - { eventName: callbackFn }
 * @param {Object} auth - who we are, so the server sends only updates we may see:
 *                        { token } for doctors/admins (every SOS),
 *                        { requestId } for a patient (only their own SOS)
 * @example
 *   useSocket({
 *     requestUpdate: (data) => setRequests(...),
 *     locationUpdate: (data) => setLocation(...),
 *   }, { token });
 */
const useSocket = (handlers = {}, auth = {}) => {
    const socketRef = useRef(null);

    useEffect(() => {
        // `auth` is sent to the server once, when the connection opens
        socketRef.current = io(SOCKET_URL, { auth: auth });

        Object.entries(handlers).forEach(([event, handler]) => {
            socketRef.current.on(event, handler);
        });

        // React runs this when the page closes: drop the live connection
        return () => {
            if (socketRef.current) {
                socketRef.current.disconnect();
            }
        };
        // Connect again if the login changes (e.g. a different doctor logs in)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [auth.token, auth.requestId]);

    return socketRef;
};

export default useSocket;
