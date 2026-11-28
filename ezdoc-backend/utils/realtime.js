const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Live updates (Socket.io) carry a patient's name, symptoms and location,
 * so they must not go to everyone who opens a connection.
 *
 * We use Socket.io "rooms" (named groups of connections):
 *   - 'staff'             : logged-in doctors and admins, they see every SOS
 *   - 'request:<id>'      : the patient tracking that one SOS
 */

const STAFF_ROOM = 'staff';

/** The room name for one SOS request, e.g. "request:65f0c2...". */
function requestRoom(requestId) {
    return 'request:' + requestId;
}

/**
 * Runs once for every new connection and puts it in the right rooms.
 * The browser sends { token, requestId } when it connects (see src/hooks/useSocket.js).
 */
async function joinRooms(socket) {
    const auth = socket.handshake.auth || {};

    // Patient tracking page: it knows its own request id (the same id the
    // public GET /api/request/:id uses), so it may hear about that one SOS.
    if (auth.requestId) {
        socket.join(requestRoom(auth.requestId));
    }

    // Doctor or admin: check the login token, exactly like the protect middleware
    if (auth.token) {
        try {
            const decoded = jwt.verify(auth.token, process.env.JWT_SECRET || 'ezdoc_secret');
            const user = await User.findById(decoded.id);
            if (user && (user.role === 'doctor' || user.role === 'admin')) {
                socket.join(STAFF_ROOM);
            }
        } catch (err) {
            // Bad or expired token: the connection simply gets no staff updates
        }
    }
}

/**
 * Sends one SOS update to the people allowed to see it:
 * all staff, plus the patient tracking this request.
 * `event` is 'requestUpdate' or 'locationUpdate'.
 */
function sendRequestUpdate(event, request) {
    global.io.to(STAFF_ROOM).to(requestRoom(request._id)).emit(event, request);
}

module.exports = { joinRooms, sendRequestUpdate };
