import { test, expect } from '@playwright/test';
import { io } from 'socket.io-client';

// Live updates carry the patient's name, symptoms and location,
// so only staff and the patient who sent the SOS may receive them.
const SERVER = 'http://localhost:5055';
const API = `${SERVER}/api`;
const MUMBAI = { lat: 19.076, lng: 72.8777 };

/** Opens a live connection and collects the names of patients in every 'requestUpdate' it gets. */
async function listen(auth) {
    const socket = io(SERVER, { auth: auth, transports: ['websocket'] });
    const names = [];
    socket.on('requestUpdate', (request) => {
        names.push(request.patientName);
    });
    // Wait until connected, and a moment more so the server has put us in our rooms
    await new Promise((resolve) => socket.on('connect', resolve));
    await new Promise((resolve) => setTimeout(resolve, 500));
    return { socket, names };
}

test('live SOS updates go only to staff and to the patient who sent the SOS', async ({ request }) => {
    // A logged-in doctor
    const stamp = Date.now();
    const account = { name: 'Socket Doctor', email: `socket-doctor-${stamp}@e2e.test`, password: 'secret123', role: 'doctor' };
    const register = await request.post(`${API}/auth/register`, { data: account });
    const doctorToken = (await register.json()).token;

    // The patient first sends an SOS, then opens the tracking page for it
    const sos = await request.post(`${API}/sos`, { data: { patientName: 'Socket Patient', location: MUMBAI, type: 'Accident' } });
    const requestId = (await sos.json())._id;

    const staff = await listen({ token: doctorToken });
    const patient = await listen({ requestId: requestId });
    const stranger = await listen({});

    // Something happens to the SOS: everybody allowed should hear about it
    await request.put(`${API}/request/${requestId}/status`, { headers: { Authorization: `Bearer ${doctorToken}` }, data: { status: 'completed' } });
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(staff.names).toContain('Socket Patient');
    expect(patient.names).toContain('Socket Patient');
    expect(stranger.names).toEqual([]); // a random visitor gets nothing

    staff.socket.disconnect();
    patient.socket.disconnect();
    stranger.socket.disconnect();
});
